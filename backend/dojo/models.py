from django.db import models
from django.conf import settings

class Grupo(models.Model):
    nome = models.CharField(max_length=90, unique=True)
    def __str__(self):
        return self.nome

class Aluno(models.Model):
    meta = models.PositiveIntegerField(null=True, blank=True)
    foto = models.BinaryField(blank=True,default=bytes)
    nome = models.CharField(max_length=100)
    turmas = models.ManyToManyField(Grupo)
    faixa = models.CharField(max_length=30, default='Branca')
    graus = models.PositiveSmallIntegerField(default=0)
    desde = models.DateField('Início da graduação atual')
    ativo = models.BooleanField(default=True)
    def __str__(self):
        return self.nome

class Aula(models.Model):
    turma = models.ForeignKey(Grupo, on_delete=models.PROTECT)
    dia = models.DateField()
    hora = models.TimeField()
    professor = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT)
    presentes = models.ManyToManyField(Aluno, blank=True)
    revisao = models.PositiveIntegerField(default=1)
    class Meta:
        constraints = [models.UniqueConstraint(fields=['turma','dia','hora'],name='horario_unico')]
    def __str__(self):
        return f'{self.turma} • {self.dia} {self.hora:%H:%M}'


class FotoAula(models.Model):
    aula = models.ForeignKey(Aula, related_name='fotos', on_delete=models.CASCADE)
    foto = models.BinaryField()
    criada_em = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['id']


class Perfil(models.Model):
    nome = models.CharField(max_length=55, unique=True)
    regras = models.JSONField(default=list)
    protegido = models.BooleanField(default=False)

    def __str__(self):
        return self.nome


class Vinculo(models.Model):
    usuario = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    perfil = models.ForeignKey(Perfil, on_delete=models.PROTECT)


class Retrato(models.Model):
    usuario = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    foto = models.BinaryField()


class Graduacao(models.Model):
    aluno = models.ForeignKey(Aluno, related_name='graduacoes', on_delete=models.CASCADE)
    faixa = models.CharField(max_length=30)
    graus = models.PositiveSmallIntegerField()
    desde = models.DateField()

    class Meta:
        ordering = ['-desde', '-pk']


class Agenda(models.Model):
    turma = models.ForeignKey(Grupo,on_delete=models.PROTECT)
    dia = models.DateField()
    hora = models.TimeField()

    class Meta:
        constraints = [models.UniqueConstraint(fields=['turma','dia','hora'],name='agenda_unica')]


from django.db.models.signals import post_save
from django.dispatch import receiver


@receiver(post_save, sender=Aluno)
def guardar_graduacao(sender, instance, raw=False, **kwargs):
    if raw:
        return
    ultima = instance.graduacoes.order_by('-pk').first()
    if not ultima or (ultima.faixa,ultima.graus)!=(instance.faixa,instance.graus):
        instance.graduacoes.create(faixa=instance.faixa,graus=instance.graus,desde=instance.desde)
    elif ultima.desde != instance.desde:
        ultima.desde = instance.desde
        ultima.save(update_fields=['desde'])
