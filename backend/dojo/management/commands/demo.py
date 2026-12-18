from datetime import timedelta
from django.core.management.base import BaseCommand
from django.contrib.auth import get_user_model
from django.utils.timezone import localdate
from django.db import transaction
from dojo.models import Grupo,Aluno,Aula,Agenda

class Command(BaseCommand):
    @transaction.atomic
    def handle(self, **options):
        if Grupo.objects.exists() or Aluno.objects.exists():
            return
        user = get_user_model().objects.filter(is_superuser=True).first()
        if not user:
            raise RuntimeError("Crie o administrador primeiro")
        hoje = localdate()
        grupos = [Grupo.objects.create(nome='Jiu-jítsu • '+nome) for nome in ['Fundamentos','Avançado']]
        for i,n in enumerate(['Ana Carvalho','Bruno Campos','Camila Rocha','Daniel Silva','Elisa Melo','Felipe Cruz','Gabriel Lima','Helena Reis','Igor Almeida','Júlia Costa','Lucas Santos','Marina Alves']):
            a = Aluno.objects.create(nome=n, faixa='Branca', graus=0, meta=12+i, desde=hoje-timedelta(days=180+i))
            a.faixa = ['Azul','Branca','Roxa'][i%3]
            a.graus = 1+i%3
            a.desde = hoje-timedelta(days=60+i)
            a.save()
            a.turmas.add(grupos[0])
            if i%3:
                a.turmas.add(grupos[1])
        for j in range(4):
            Agenda.objects.create(turma=grupos[j%2],dia=hoje+timedelta(days=j),hora='19:00')
        for j in range(1,10):
            g = grupos[j%2]
            aula=Aula.objects.create(turma=g,dia=hoje-timedelta(days=j),hora='19:00',professor=user)
            aula.presentes.set([a for a in g.aluno_set.all() if (a.id+j)%4 and a.nome != "Marina Alves"])
