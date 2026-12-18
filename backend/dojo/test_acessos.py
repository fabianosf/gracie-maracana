from django.test import TestCase, Client
from django.contrib.auth import get_user_model
from django.utils.timezone import localdate
from .models import Perfil, Vinculo, Grupo, Aluno, Aula

User = get_user_model()
URL = '/api/administracao/'


class Acessos(TestCase):
    def setUp(self):
        self.root = User.objects.create_superuser('dono')
        self.client.force_login(self.root)
        self.turma = Grupo.objects.create(nome='JJ')
        self.aluno = Aluno.objects.create(nome='Ana', desde=localdate())
        self.aluno.turmas.add(self.turma)
        self.data = dict(tipo='usuario', nome='Pessoa Teste', login='pessoa',
                         perfil=Perfil.objects.get(nome='Recepção').id, ativo=True,
                         senha='Demonstra-2876!')
        self.aula = dict(turma=self.turma.pk, dia=str(localdate()),
                         hora='18:00', ids=[self.aluno.pk], rev=0)

    def post(self, **kw):
        return self.client.post(URL, kw, content_type='application/json')

    def conta(self):
        resposta = self.post(**self.data)
        self.assertEqual(resposta.status_code, 200)
        self.assertNotIn('senha', resposta.json()['usuarios'][0])
        return User.objects.get(username='pessoa')

    def test_recepcao(self):
        c = Client()
        self.conta()
        self.assertEqual(c.post('/api/entrar/', {'username':'pessoa','password':self.data['senha']}).status_code,200)
        self.assertEqual(c.get(URL).status_code,403)
        self.assertEqual(c.post(URL, self.data, content_type='application/json').status_code,403)
        self.assertEqual(c.post('/api/', self.aula, content_type='application/json').status_code,403)
        self.assertEqual(c.post('/api/cadastro/turmas/', {'nome':'X'}).status_code,403)
        self.assertEqual(c.post('/api/cadastro/alunos/',dict(nome='João',desde=localdate(),graus=0,faixa='Azul',turmas=[self.turma.id])).status_code,200)

    def test_revogacao(self):
        user = self.conta()
        c = Client()
        c.force_login(user)
        self.assertEqual(c.get('/api/').status_code,200)
        for ativo in [False,True]:
            self.assertEqual(self.post(**(self.data|dict(id=user.id,ativo=ativo,senha=''))).status_code,200)
        self.assertEqual(c.get('/api/').status_code,401)
        self.assertTrue(User.objects.get(pk=user.pk).check_password(self.data['senha']))

    def test_regras_e_historico(self):
        user = self.conta()
        self.client.post('/api/', self.aula, content_type='application/json')
        c = Client()
        c.force_login(user)
        self.assertEqual(len(c.get('/api/').json()['aulas']),1)
        self.assertEqual(self.post(tipo='grupo',id=self.data['perfil'],nome='Consulta',regras=[0]).status_code,200)
        self.assertEqual(c.get('/api/').json()['aulas'],[])
        self.assertIsNone(c.get('/api/').json()['alunos'][0]['total'])
        self.assertEqual(self.post(tipo='grupo',nome='Teste',regras=[0,6]).status_code,400)
        self.assertEqual(self.post(tipo='grupo',nome='Teste',regras=[0,3,4,5]).status_code,200)
        self.assertEqual(self.post(**(self.data|dict(id=user.id,senha='',perfil=Perfil.objects.get(nome='Teste').id))).status_code,200)
        self.assertEqual(c.post('/api/',self.aula|dict(rev=1,ids=[]),content_type='application/json').status_code,200)

    def test_protecoes(self):
        self.assertEqual(self.post(**(self.data|dict(id=self.root.id))).status_code,403)
        self.assertEqual(self.post(tipo='grupo',id=Perfil.objects.get(protegido=True).id,nome='Trocar',regras=[0]).status_code,403)
        self.assertEqual(self.post(**(self.data|dict(senha='123'))).status_code,400)
        self.conta()
        self.assertEqual(self.post(**(self.data|dict(login='PESSOA'))).status_code,400)

    def test_senha_e_delegacao(self):
        user = self.conta()
        c = Client()
        c.force_login(user)
        self.post(**(self.data|dict(id=user.id,perfil=Perfil.objects.get(protegido=True).id,senha='')))
        self.assertEqual(c.get(URL).status_code,200)
        self.assertFalse(User.objects.get(pk=user.pk).is_staff)
        self.assertEqual(c.get('/admin/').status_code,302)
        self.post(**(self.data|dict(id=user.id,senha='Outra-7842-teste!')))
        self.assertEqual(c.get(URL).status_code,403)
        self.assertTrue(User.objects.get(pk=user.pk).check_password('Outra-7842-teste!'))
