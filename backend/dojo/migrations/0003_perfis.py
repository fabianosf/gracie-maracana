from django.db import migrations


def criar(apps, schema_editor):
    Perfil = apps.get_model('dojo', 'Perfil')
    for nome, regras, protegido in [
        ('Administradores', list(range(7)), True),
        ('Professores', [0, 3, 4], False),
        ('Recepção', [0, 1, 4], False),
    ]:
        Perfil.objects.create(nome=nome, regras=regras, protegido=protegido)


class Migration(migrations.Migration):
    dependencies = [('dojo', '0002_perfil_vinculo')]
    operations = [migrations.RunPython(criar, migrations.RunPython.noop)]
