from django.contrib.auth import get_user_model
from django.test import TestCase
from django.utils.timezone import localdate
from .models import Aula, Grupo, Aluno

class Chamada(TestCase):
    def setUp(self):
        self.user=get_user_model().objects.create_superuser('prof')
        turma=Grupo.objects.create(nome='JJ')
        aluno=Aluno.objects.create(nome='Ana',desde=localdate())
        aluno.turmas.add(turma)
        self.data=dict(turma=turma.id,dia=str(localdate()),hora='19:00',rev=0,ids=[aluno.id])

    def salvar(self,**campos):
        return self.client.post('/api/',self.data|campos,content_type='application/json')

    def test_acesso(self):
        self.assertEqual(self.salvar().status_code,401)
        self.client.force_login(get_user_model().objects.create_user('aluno'))
        self.assertEqual(self.salvar().status_code,403)

    def test_matricula(self):
        self.client.force_login(self.user)
        self.assertEqual(self.salvar(ids=[999]).status_code,400)
        self.assertFalse(Aula.objects.exists())

    def test_correcao(self):
        self.client.force_login(self.user)
        self.assertEqual(self.salvar().json()['alunos'][0]['total'],1)
        self.assertEqual(self.salvar().status_code,409)
        self.assertEqual(self.salvar(rev=1,ids=[]).json()['alunos'][0]['total'],0)
        self.assertEqual(Aula.objects.count(),1)

    def test_cadastros(self):
        url = '/api/cadastro/turmas/'
        self.client.force_login(get_user_model().objects.create_user('comum'))
        self.assertEqual(self.client.post(url, {'nome':'Nova'}).status_code, 403)
        self.client.force_login(self.user)
        turma = self.client.post(url, {'nome':'Nova'}).json()['id']
        self.assertEqual(self.client.post(url, {'nome':'Nova'}).status_code, 400)
        dados = dict(nome='Teste', turmas=[turma], desde=localdate(), ativo='on', faixa='Branca', graus=0)
        url = '/api/cadastro/alunos/'
        aluno = self.client.post(url, dados).json()['id']
        self.client.post(url, dict(dados, id=aluno, faixa='Azul'))
        self.assertEqual(Aluno.objects.get(pk=aluno).faixa, 'Azul')

    def test_professor_nao_corrige_chamada_alheia(self):
        from django.contrib.auth.models import Permission
        self.client.force_login(self.user)
        self.assertEqual(self.salvar().status_code, 200)
        outro = get_user_model().objects.create_user('outro')
        outro.user_permissions.add(Permission.objects.get(codename='add_aula'))
        self.client.force_login(outro)
        self.assertEqual(self.salvar(rev=1, ids=[]).status_code, 403)
        self.assertEqual(Aula.objects.get().presentes.count(), 1)

    def test_data_futura(self):
        from datetime import timedelta
        self.client.force_login(self.user)
        self.assertEqual(self.salvar(dia=str(localdate()+timedelta(days=1))).status_code, 400)

    def test_login_csrf_e_logout(self):
        from django.test import Client
        c = Client(enforce_csrf_checks=True)
        self.user.set_password('senha-teste')
        self.user.save()
        cred = {'username':'prof','password':'senha-teste'}
        self.assertEqual(c.post('/api/entrar/',cred).status_code,403)
        c.get('/api/')
        self.assertEqual(c.post('/api/entrar/',cred,HTTP_X_CSRFTOKEN=c.cookies['csrftoken'].value).status_code,200)
        self.assertContains(c.get('/admin/'), 'dojo/logo.webp')
        self.assertEqual(c.post('/api/sair/',HTTP_X_CSRFTOKEN=c.cookies['csrftoken'].value).status_code,200)
        self.assertEqual(c.get('/api/').status_code,401)
