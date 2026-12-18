from dojo import recursos
from django.contrib import admin
from django.contrib.auth import login, logout
from django.contrib.auth.forms import AuthenticationForm
from django.http import JsonResponse
from django.urls import path
from django.views.decorators.csrf import ensure_csrf_cookie
from django.views.decorators.http import require_POST
from django.views.generic import RedirectView
from dojo.acessos import acesso, administracao
from dojo.views import dados, erro, cadastro


@require_POST
def entrar(request):
    form = AuthenticationForm(request, data=request.POST)
    if not form.is_valid():
        return erro('Usuário ou senha inválidos. Use o nome de usuário cadastrado.', 401)
    user = form.get_user()
    if not acesso(user)[0]:
        return erro('Solicite um grupo de acesso ao administrador.', 403)
    login(request, user)
    return JsonResponse({'ok': True})


@require_POST
def sair(request):
    logout(request)
    return JsonResponse({'ok': True})


urlpatterns = [
    path('api/foto/<str:tipo>/<int:pk>/', recursos.foto),
    path('api/retrato/<int:pk>/', recursos.retrato),
    path('api/aula-foto/', recursos.enviar_foto_aula),
    path('api/aula-foto/<int:pk>/', recursos.foto_aula),
    path('api/agenda/', recursos.agenda),
    path('api/relatorio/<str:formato>/', recursos.relatorio),
    path("api/administracao/", administracao),
    path("api/cadastro/<str:tipo>/", cadastro),
    path('admin/', admin.site.urls),
    path('api/entrar/', entrar),
    path('api/sair/', sair),
    path('api/', ensure_csrf_cookie(dados)),
    path('', RedirectView.as_view(url='http://127.0.0.1:5173/')),
]
