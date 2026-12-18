from io import BytesIO
from datetime import timedelta
from PIL import Image
from openpyxl import load_workbook
from django.test import TestCase,Client
from django.utils.timezone import localdate
from django.core.files.uploadedfile import SimpleUploadedFile
from django.contrib.auth import get_user_model
from .models import Aluno, Grupo, Aula, Agenda, Perfil, Vinculo

def imagem():
    buf=BytesIO()
    Image.new('RGB',(200,150),'blue').save(buf,'PNG')
    return SimpleUploadedFile('aluno.png',buf.getvalue(),content_type='image/png')

class Recursos(TestCase):
    def setUp(self):
        self.root=get_user_model().objects.create_superuser('gestor')
        self.client.force_login(self.root)
        self.g=Grupo.objects.create(nome='Fundamentos')
        self.d=localdate()
        self.a=Aluno.objects.create(nome='=Teste',desde=self.d-timedelta(days=5))
        self.a.turmas.add(self.g)
        self.reg=dict(id=self.a.pk,nome=self.a.nome,turmas=[self.g.id],faixa='Azul',graus=1,desde=self.d,meta=25,ativo='on')
        self.evento=dict(dia=self.d,hora='18:00',turma=self.g.pk)
        self.periodo=dict(inicio=self.d,fim=self.d)
        self.prof=get_user_model().objects.create_user('mestre')
        Vinculo.objects.create(usuario=self.prof,perfil=Perfil.objects.get(nome='Professores'))

    def test_historico_e_meta(self):
        a=Aula.objects.create(turma=self.g,dia=self.d-timedelta(days=1),hora='16:00',professor=self.root)
        a.presentes.add(self.a)
        for _ in range(2):
            self.assertEqual(self.client.post('/api/cadastro/alunos/',self.reg).status_code,200)
        item=self.client.get('/api/').json()['alunos'][0]
        self.assertEqual([r['faixa'] for r in item['historico']],['Azul','Branca'])
        self.assertEqual(item['meta'],25)
        self.assertEqual(item['total'],0)
        self.assertEqual(self.client.post('/api/cadastro/alunos/',self.reg|dict(graus=2,desde=self.d-timedelta(days=1))).status_code,400)

    def test_foto(self):
        r=self.client.post('/api/cadastro/alunos/',self.reg|dict(foto=imagem()))
        self.assertEqual(r.status_code,200)
        url=f'/api/foto/aluno/{self.a.pk}/'
        self.assertEqual(Image.open(BytesIO(self.client.get(url).content)).size,(320,320))
        self.assertEqual(Client().get(url).status_code,403)
        self.assertEqual(self.client.post('/api/cadastro/alunos/',self.reg|dict(foto=SimpleUploadedFile('f.jpg',b'bad'))).status_code,400)
        self.client.post('/api/cadastro/alunos/',self.reg|dict(remover='on'))
        self.assertEqual(self.client.get(url).status_code,404)

    def test_retrato_professor(self):
        self.client.force_login(self.prof)
        self.assertEqual(self.client.post(f'/api/retrato/{self.prof.pk}/',dict(foto=imagem())).status_code,200)
        self.assertEqual(self.client.post(f'/api/retrato/{self.root.pk}/',dict(foto=imagem())).status_code,403)
        self.assertEqual(self.client.get('/api/').json()['foto'],True)

    def test_fotos_da_aula(self):
        chave=dict(turma=self.g.pk,dia=self.d,hora='18:00')
        self.assertEqual(self.client.post('/api/aula-foto/',chave|dict(foto=imagem())).status_code,404)
        self.client.force_login(self.prof)
        self.client.post('/api/',content_type='application/json',data=dict(chave,rev=0,ids=[self.a.pk]))
        aula=Aula.objects.get()
        self.assertEqual(self.client.post('/api/aula-foto/',chave|dict(foto=SimpleUploadedFile('f.jpg',b'x'))).status_code,400)
        self.assertEqual(self.client.post('/api/aula-foto/',chave).status_code,400)
        self.assertEqual(self.client.post('/api/aula-foto/',chave|dict(foto=[imagem(),imagem()])).status_code,200)
        self.assertEqual(self.client.post('/api/aula-foto/',chave|dict(foto=imagem())).status_code,200)
        ids=self.client.get('/api/').json()['aulas'][0]['fotos']
        self.assertEqual(len(ids),3)
        url=f'/api/aula-foto/{ids[0]}/'
        self.assertEqual(Image.open(BytesIO(self.client.get(url).content)).size,(200,150))
        self.client.post('/api/',content_type='application/json',data=dict(chave,rev=1,ids=[]))
        self.assertEqual(len(Aula.objects.get().fotos.all()),3)
        outro=get_user_model().objects.create_user('outro')
        Vinculo.objects.create(usuario=outro,perfil=Perfil.objects.get(nome='Professores'))
        self.client.force_login(outro)
        self.assertEqual(self.client.get(url).status_code,200)
        self.assertEqual(self.client.post('/api/aula-foto/',chave|dict(remover=ids[0])).status_code,403)
        self.client.force_login(self.root)
        self.assertEqual(self.client.post('/api/aula-foto/',chave|dict(foto=[imagem() for _ in range(8)])).status_code,400)
        self.assertEqual(self.client.post('/api/aula-foto/',chave|dict(remover=ids[0])).status_code,200)
        self.assertEqual(self.client.get(url).status_code,404)
        self.assertEqual(self.client.get('/api/').json()['aulas'][0]['fotos'],ids[1:])
        self.assertEqual(Client().get(url).status_code,403)

    def test_agenda(self):
        self.assertEqual(self.client.post('/api/agenda/',self.evento).status_code,200)
        self.assertEqual(self.client.post('/api/agenda/',self.evento).status_code,409)
        self.client.post('/api/agenda/',self.evento|dict(cancelar=1))
        self.assertFalse(Agenda.objects.exists())
        self.client.force_login(self.prof)
        self.assertEqual(self.client.post('/api/agenda/',self.evento).status_code,403)

    def test_exportacao(self):
        a=Aula.objects.create(turma=self.g,dia=self.d,hora='18:00',professor=self.root)
        a.presentes.add(self.a)
        pdf=self.client.get('/api/relatorio/pdf/',self.periodo)
        self.assertTrue(pdf.content.startswith(b'%PDF'))
        wb=load_workbook(BytesIO(self.client.get('/api/relatorio/xlsx/',self.periodo).content))
        self.assertEqual(wb['Aulas']['E2'].value,1)
        self.assertEqual(wb['Presenças']['E2'].data_type,'s')
        self.assertEqual(wb['Presenças']['E2'].value,self.a.nome)
        self.assertEqual(self.client.get('/api/relatorio/pdf/',dict(inicio=self.d,fim=self.d-timedelta(days=1))).status_code,400)
        self.assertEqual(Client().get('/api/relatorio/pdf/',self.periodo).status_code,403)
        self.assertEqual(self.client.get('/api/relatorio/pdf/',self.periodo|dict(turma=999)).status_code,200)
