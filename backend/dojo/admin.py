from django.contrib import admin
from .models import Aluno, Grupo, Aula
admin.site.site_header = 'Maracanã | Gestão'
admin.site.register(Grupo)
@admin.register(Aluno)
class Cadastro(admin.ModelAdmin):
    list_display = ['nome','faixa','graus','desde','ativo']
    search_fields = ['nome']
    list_filter = ['turmas','ativo']
    filter_horizontal = ['turmas']

@admin.register(Aula)
class Registro(admin.ModelAdmin):
    list_display = ['dia','hora','turma','professor']
    list_filter = ['turma','dia']
    def has_change_permission(self, request, obj=None):
        return False
    has_add_permission = has_change_permission
    has_delete_permission = has_change_permission
