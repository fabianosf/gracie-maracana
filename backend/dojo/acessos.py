import json
from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.db import IntegrityError, transaction
from django.http import JsonResponse
from django.utils.timezone import localtime
from django.views.decorators.http import require_http_methods
from .models import Perfil, Vinculo, Retrato

User = get_user_model()
LEITURA, ALUNOS, TURMAS, CHAMADA, HISTORICO, CORRIGIR, ADMIN = range(7)
TODAS = list(range(7))


def acesso(user):
    if not user.is_authenticated or not user.is_active:
        return [], ''
    if user.is_superuser:
        return TODAS, 'Administradores'
    if hasattr(user, 'vinculo'):
        perfil = user.vinculo.perfil
        return perfil.regras, perfil.nome
    if user.has_perm('dojo.add_aula'):
        return [LEITURA, CHAMADA, HISTORICO], 'Professor (V4)'
    return [], ''


def falha(msg, status=400):
    return JsonResponse({'erro': msg}, status=status)


def listar(actor):
    perfis = list(Perfil.objects.order_by('id').values('id','nome','regras','protegido'))
    root = next(p['id'] for p in perfis if p['protegido'])
    contas = []
    fotos=set(Retrato.objects.values_list("usuario_id",flat=True))
    for u in User.objects.select_related('vinculo').order_by('first_name','username'):
        perfil = root if u.is_superuser else getattr(getattr(u,'vinculo',None),'perfil_id',None)
        contas.append(dict(id=u.id,foto=u.id in fotos, nome=u.get_full_name() or u.username,
            login=u.username, perfil=perfil, ativo=u.is_active, eu=u.pk==actor.pk,
            legado='Professor (V4)' if not perfil and u.has_perm('dojo.add_aula') else 'Sem grupo',
            protegido=u.is_superuser or u.is_staff or u.pk==actor.pk,
            ultimo=localtime(u.last_login).strftime('%d/%m/%y %H:%M') if u.last_login else 'Nunca'))
    return JsonResponse(dict(grupos=perfis, usuarios=contas))


def gravar_grupo(actor, d, pk, nome):
    obj = Perfil.objects.select_for_update().get(pk=pk) if pk else Perfil()
    if obj.protegido or (pk and Vinculo.objects.filter(usuario=actor,perfil=obj).exists()):
        return falha('Este grupo é protegido ou é seu próprio grupo.',403)
    rules = d.get('regras')
    if not isinstance(rules,list) or any(type(x)!=int or x not in TODAS for x in rules):
        return falha('Permissões inválidas.')
    if LEITURA not in rules or (CORRIGIR in rules and CHAMADA not in rules):
        return falha('Confira as permissões de consulta e chamada.')
    if ADMIN in rules and set(rules)!=set(TODAS):
        return falha('A administração de acessos exige todas as permissões.')
    if Perfil.objects.filter(nome__iexact=nome).exclude(pk=pk).exists():
        return falha('Já existe um grupo com esse nome.')
    obj.nome = nome
    obj.regras = sorted(set(rules))
    obj.full_clean()
    obj.save()


def gravar_usuario(actor,d,pk,nome):
    u = User.objects.select_for_update().get(pk=pk) if pk else User()
    if u.is_superuser or u.is_staff or u.pk==actor.pk:
        return falha('Conta protegida. Não é possível alterar este acesso.',403)
    if type(d.get('ativo'))!=bool or type(d.get('perfil'))!=int:
        return falha('Selecione um grupo e o status.')
    perfil = Perfil.objects.get(pk=d['perfil'])
    u.first_name, _, u.last_name = nome.partition(' ')
    u.username = User.normalize_username(d['login'].strip())
    u.is_active = d['ativo']
    if User.objects.filter(username__iexact=u.username).exclude(pk=pk).exists():
        return falha('Esse nome de usuário já está em uso.')
    senha = d.get('senha','')
    if not pk or senha:
        if not isinstance(senha,str) or not senha or len(senha)>256:
            return falha('Informe uma senha válida.')
        validate_password(senha, user=u)
        u.set_password(senha)
    elif not u.is_active:
        # Invalida sessões existentes inclusive após reativação.
        from django.contrib.sessions.models import Session
        from django.utils.timezone import now
        for s in Session.objects.filter(expire_date__gt=now()).iterator():
            if s.get_decoded().get('_auth_user_id')==str(pk):
                s.delete()
    u.full_clean()
    u.save()
    Vinculo.objects.update_or_create(usuario=u, defaults={'perfil':perfil})


@require_http_methods(['GET','POST'])
def administracao(request):
    if ADMIN not in acesso(request.user)[0]:
        return falha('Acesso restrito à administração.',403)
    if request.method=='POST':
        try:
            d=json.loads(request.body)
            if not isinstance(d,dict):
                raise ValueError
            pk=d.get('id')
            if pk is not None and (type(pk)!=int or pk<=0):
                raise ValueError
            nome=d['nome'].strip()
            if not nome:
                return falha('Informe o nome.')
            with transaction.atomic():
                handler={'grupo':gravar_grupo,'usuario':gravar_usuario}[d['tipo']]
                error=handler(request.user,d,pk,nome)
                if error is not None:
                    return error
        except ValidationError as exc:
            return falha(' '.join(exc.messages))
        except IntegrityError:
            return falha('Registro duplicado.',409)
        except (User.DoesNotExist,Perfil.DoesNotExist,KeyError,ValueError,TypeError,OverflowError,AttributeError):
            return falha('Confira os dados e atualize a lista.')
    return listar(request.user)
