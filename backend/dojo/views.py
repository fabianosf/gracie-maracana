from .recursos import miniatura
from .models import Agenda, Retrato, FotoAula
from django.core.exceptions import ValidationError
from .acessos import acesso, ALUNOS, TURMAS, CHAMADA, HISTORICO, CORRIGIR, ADMIN
import json
from datetime import date, time
from django.db import transaction, IntegrityError
from django.db.models import Count, Q, F, Prefetch
from django.http import JsonResponse
from django.utils.timezone import localdate
from django.views.decorators.http import require_http_methods
from .models import Grupo, Aula, Aluno

def erro(msg, status=400):
    return JsonResponse({'erro':msg},status=status)

@require_http_methods(['GET','POST'])
def dados(request):
    if not request.user.is_authenticated:
        return erro('Entre novamente.',401)
    regras, perfil = acesso(request.user)
    if not regras:
        return erro('Solicite acesso de professor.',403)
    if request.method == 'POST':
        if CHAMADA not in regras:
            return erro('Sem permissão para chamada.',403)
        try:
            d = json.loads(request.body)
            grupo = Grupo.objects.get(pk=int(d['turma']))
            dia = date.fromisoformat(d['dia'])
            hora = time.fromisoformat(d['hora'])
            ids = d['ids']
            if (dia > localdate() or hora.tzinfo or hora.second or hora.microsecond
                or not isinstance(ids,list) or any(type(i)!=int for i in ids)
                or len(set(ids))!=len(ids)):
                raise ValueError
            with transaction.atomic():
                chave = dict(turma=grupo,dia=dia,hora=hora)
                aula = Aula.objects.select_for_update().filter(**chave).first()
                if (aula.revisao if aula else 0) != d['rev']:
                    return erro('Chamada alterada. Recarregue a página.',409)
                permitidos = set(grupo.aluno_set.filter(ativo=True).values_list('id',flat=True))
                if aula:
                    permitidos.update(aula.presentes.values_list('id',flat=True))
                if not set(ids)<=permitidos:
                    return erro('Confira as matrículas da turma.')
                if aula:
                    if aula.professor_id != request.user.id and CORRIGIR not in regras:
                        return erro('Só o responsável ou administrador pode corrigir.',403)
                    aula.revisao += 1
                else:
                    aula = Aula(**chave,professor=request.user)
                aula.save()
                aula.presentes.set(ids)
        except (KeyError,TypeError,ValueError,Grupo.DoesNotExist,OverflowError):
            return erro('Confira turma, data e horário. Use uma data até hoje.')
        except IntegrityError:
            return erro('Conflito de horário. Atualize a página.',409)
    alunos = Aluno.objects.prefetch_related('turmas','graduacoes').annotate(
        total=Count('aula',filter=Q(aula__dia__gte=F('desde')))).order_by('nome')
    aulas = Aula.objects.select_related('professor').prefetch_related('presentes',Prefetch('fotos',queryset=FotoAula.objects.only('id','aula_id'))).order_by('-dia','-hora')
    if HISTORICO not in regras:
        aulas = aulas.filter(professor=request.user) if CHAMADA in regras else aulas.none()
    return JsonResponse(dict(
        uid=request.user.id,foto=Retrato.objects.filter(usuario=request.user).exists(),
        agenda=[dict(turma=a.turma_id,dia=a.dia,hora=a.hora.strftime('%H:%M')) for a in Agenda.objects.all()],
        hoje=localdate(), usuario=request.user.get_short_name() or request.user.username,
        admin=ADMIN in regras, regras=regras, perfil=perfil, login=request.user.username,
        turmas=list(Grupo.objects.order_by('id').values('id','nome')),
        alunos=[dict(id=a.id,nome=a.nome,foto=bool(a.foto),meta=a.meta,
                     historico=[dict(faixa=h.faixa,graus=h.graus,desde=h.desde) for h in a.graduacoes.all()],
                     ativo=a.ativo,faixa=a.faixa,graus=a.graus,
                     desde=a.desde,total=a.total if HISTORICO in regras else None,turmas=[g.id for g in a.turmas.all()]) for a in alunos],
        aulas=[dict(id=a.id,fotos=[f.id for f in a.fotos.all()],
                    turma=a.turma_id,dia=a.dia,hora=a.hora.strftime('%H:%M'),
                    professor=a.professor.username,rev=a.revisao,
                    ids=[p.id for p in a.presentes.all()]) for a in aulas]))


@require_http_methods(['POST'])
def cadastro(request, tipo):
    from django.forms import modelform_factory

    if {'alunos': ALUNOS, 'turmas': TURMAS}.get(tipo) not in acesso(request.user)[0]:
        return erro('Sem permissão para este cadastro.', 403)
    modelos = {
        'turmas': (Grupo, ['nome']),
        'alunos': (Aluno, ['nome', 'turmas', 'faixa', 'graus', 'desde', 'ativo','meta']),
    }
    if tipo not in modelos:
        return erro('Cadastro desconhecido.', 404)
    model, campos = modelos[tipo]
    pk = request.POST.get('id')
    if pk and (not pk.isdecimal() or len(pk) > 18):
        return erro('Código inválido.')
    obj = model.objects.filter(pk=pk).first() if pk else None
    if pk and not obj:
        return erro('Registro não encontrado.', 404)
    if tipo == "alunos":
        try:
            if date.fromisoformat(request.POST.get("desde", "")) > localdate():
                return erro("O início da graduação não pode ser futuro.")
        except ValueError:
            return erro("Informe uma data válida.")
        if obj:
            anterior=obj.graduacoes.order_by('-pk')[1:2].first()
            mudou=(request.POST.get('faixa','').strip(),request.POST.get('graus'))!=(obj.faixa,str(obj.graus))
            limite=obj.desde if mudou else (anterior.desde if anterior else None)
            if limite and date.fromisoformat(request.POST['desde'])<limite:
                return erro('A data não pode ser anterior à graduação precedente.')
    form = modelform_factory(model, fields=campos)(request.POST, instance=obj)
    if not form.is_valid():
        return erro(' '.join(msg for errors in form.errors.values() for msg in errors))
    try:
        with transaction.atomic():
            if tipo=='alunos':
                if form.cleaned_data.get('meta')==0:
                    return erro('Informe uma meta positiva ou deixe em branco.')
                if request.FILES.get('foto'):
                    form.instance.foto=miniatura(request.FILES['foto'])
                elif request.POST.get('remover'):
                    form.instance.foto=b''
            saved = form.save()
    except ValidationError as e:
        return erro(e.messages[0])
    except IntegrityError:
        return erro('Verifique se o cadastro já existe.', 409)
    return JsonResponse({'id': saved.pk})
