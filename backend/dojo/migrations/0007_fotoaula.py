import django.db.models.deletion
from django.db import migrations, models


def copiar_fotos(apps, schema_editor):
    Aula = apps.get_model('dojo', 'Aula')
    FotoAula = apps.get_model('dojo', 'FotoAula')
    for aula in Aula.objects.exclude(foto_em=None).only('id', 'foto', 'foto_em'):
        if aula.foto:
            FotoAula.objects.create(aula_id=aula.id, foto=aula.foto, criada_em=aula.foto_em)


class Migration(migrations.Migration):

    dependencies = [
        ('dojo', '0006_aula_foto'),
    ]

    operations = [
        migrations.CreateModel(
            name='FotoAula',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('foto', models.BinaryField()),
                ('criada_em', models.DateTimeField(auto_now_add=True)),
                ('aula', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='fotos', to='dojo.aula')),
            ],
            options={'ordering': ['id']},
        ),
        migrations.RunPython(copiar_fotos, migrations.RunPython.noop),
        migrations.RemoveField(model_name='aula', name='foto'),
        migrations.RemoveField(model_name='aula', name='foto_em'),
    ]
