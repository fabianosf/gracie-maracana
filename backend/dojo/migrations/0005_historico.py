from django.db import migrations

def importar(apps, schema_editor):
    G = apps.get_model('dojo','Graduacao')
    for a in apps.get_model('dojo','Aluno').objects.iterator():
        G.objects.get_or_create(aluno=a,faixa=a.faixa,graus=a.graus,desde=a.desde)

class Migration(migrations.Migration):
    dependencies=[('dojo','0004_aluno_foto_aluno_meta_graduacao_retrato_agenda')]
    operations=[migrations.RunPython(importar,migrations.RunPython.noop)]
