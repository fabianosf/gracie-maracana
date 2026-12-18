from datetime import date,time
from io import BytesIO
from django.http import HttpResponse,JsonResponse
from django.shortcuts import get_object_or_404
from django.db import transaction
from django.utils.timezone import localdate
from django.views.decorators.http import require_POST,require_GET
from django.views.decorators.cache import never_cache
from django.contrib.auth import get_user_model
from django.core.exceptions import ValidationError
from PIL import Image,ImageOps
from .acessos import acesso, TURMAS, ADMIN, HISTORICO, CHAMADA, CORRIGIR, falha
from .models import Grupo,Aluno,Retrato,Agenda,Aula,FotoAula

MAX_FOTOS=10


def miniatura(arquivo):
    if not arquivo or arquivo.size>5*1024**2:
        raise ValidationError('Selecione uma foto de até 5 MB.')
    try:
        with Image.open(arquivo, formats=['JPEG','PNG','WEBP']) as img:
            if img.width*img.height>25000000:
                raise ValueError
            out=BytesIO()
            ImageOps.fit(ImageOps.exif_transpose(img).convert('RGB'),(320,320)).save(out,'JPEG',quality=88)
            return out.getvalue()
    except (ValueError,OSError,Image.DecompressionBombError,SyntaxError):
        raise ValidationError('Use uma imagem JPG, PNG ou WebP de até 25 megapixels.')


def foto_da_aula(arquivo):
    if not arquivo or arquivo.size>15*1024**2:
        raise ValidationError('Selecione uma foto de até 15 MB.')
    try:
        with Image.open(arquivo, formats=['JPEG','PNG','WEBP']) as img:
            if img.width*img.height>64000000:
                raise ValueError
            img.draft('RGB',(1600,1600))
            img=ImageOps.exif_transpose(img).convert('RGB')
            img.thumbnail((1600,1600))
            out=BytesIO()
            img.save(out,'JPEG',quality=82,optimize=True)
            return out.getvalue()
    except (ValueError,OSError,Image.DecompressionBombError,SyntaxError):
        raise ValidationError('Use uma imagem JPG, PNG ou WebP de até 64 megapixels.')


def aula_visivel(user,regras):
    aulas=Aula.objects.all()
    if HISTORICO in regras:
        return aulas
    return aulas.filter(professor=user) if CHAMADA in regras else aulas.none()


@never_cache
@require_GET
def foto_aula(request,pk):
    regras=acesso(request.user)[0]
    if not regras:
        return falha('Acesso restrito.',403)
    item=get_object_or_404(FotoAula.objects.filter(aula__in=aula_visivel(request.user,regras)),pk=pk)
    return HttpResponse(bytes(item.foto),content_type='image/jpeg')


@require_POST
def enviar_foto_aula(request):
    regras=acesso(request.user)[0]
    if CHAMADA not in regras:
        return falha('Sem permissão para chamada.',403)
    try:
        chave=dict(turma_id=int(request.POST['turma']),dia=date.fromisoformat(request.POST['dia']),
                   hora=time.fromisoformat(request.POST['hora']))
    except (ValueError,KeyError,OverflowError):
        return falha('Confira turma, data e hora.')
    remover=request.POST.get('remover','')
    arquivos=request.FILES.getlist('foto')
    if remover and not remover.isdecimal() or not (remover or arquivos):
        return falha('Selecione ao menos uma foto.')
    try:
        novas=[foto_da_aula(f) for f in arquivos]
    except ValidationError as e:
        return falha(e.messages[0])
    with transaction.atomic():
        aula=Aula.objects.select_for_update().filter(**chave).first()
        if not aula:
            return falha('Salve a chamada antes de enviar as fotos.',404)
        if aula.professor_id!=request.user.pk and CORRIGIR not in regras:
            return falha('Só o responsável ou administrador pode alterar as fotos.',403)
        if remover:
            aula.fotos.filter(pk=int(remover)).delete()
        else:
            if aula.fotos.count()+len(novas)>MAX_FOTOS:
                return falha(f'Cada aula aceita até {MAX_FOTOS} fotos.')
            FotoAula.objects.bulk_create([FotoAula(aula=aula,foto=f) for f in novas])
    return JsonResponse({'ok':True})


@never_cache
@require_GET
def foto(request,tipo,pk):
    regras=acesso(request.user)[0]
    if not regras:
        return falha('Acesso restrito.',403)
    if tipo=='aluno':
        dados=get_object_or_404(Aluno,pk=pk).foto
    elif tipo=='equipe' and (ADMIN in regras or request.user.pk==pk):
        dados=get_object_or_404(Retrato,usuario_id=pk).foto
    else:
        return falha('Acesso restrito.',403)
    return HttpResponse(bytes(dados),content_type='image/jpeg',status=200 if dados else 404)


@require_POST
def retrato(request,pk):
    regras=acesso(request.user)[0]
    if not regras or (ADMIN not in regras and request.user.pk!=pk):
        return falha('Acesso restrito.',403)
    alvo=get_object_or_404(get_user_model(),pk=pk)
    if (alvo.is_superuser or alvo.is_staff) and alvo!=request.user:
        return falha('Conta protegida.',403)
    if request.POST.get('remover'):
        Retrato.objects.filter(usuario=alvo).delete()
    else:
        try:
            imagem=miniatura(request.FILES.get('foto'))
        except ValidationError as e:
            return falha(e.messages[0])
        Retrato.objects.update_or_create(usuario=alvo,defaults={'foto':imagem})
    return JsonResponse({'ok':True})


@require_POST
def agenda(request):
    if TURMAS not in acesso(request.user)[0]:
        return falha('Sem permissão para agendar.',403)
    try:
        item=dict(turma=Grupo.objects.get(pk=int(request.POST['turma'])),
                  dia=date.fromisoformat(request.POST['dia']),hora=time.fromisoformat(request.POST['hora']))
        if item['hora'].tzinfo or item['hora'].second or item['hora'].microsecond:
            raise ValueError
    except (ValueError,KeyError,Grupo.DoesNotExist,OverflowError):
        return falha('Confira turma, data e hora.')
    if Aula.objects.filter(**item).exists():
        return falha('Esta aula já tem chamada registrada.',409)
    if request.POST.get('cancelar'):
        Agenda.objects.filter(**item).delete()
    else:
        if item['dia']<localdate():
            return falha('Escolha hoje ou uma data futura.')
        if not Agenda.objects.get_or_create(**item)[1]:
            return falha('Horário já agendado.',409)
    return JsonResponse({'ok':True})


@never_cache
@require_GET
def relatorio(request,formato):
    if HISTORICO not in acesso(request.user)[0]:
        return falha('Sem acesso ao histórico.',403)
    try:
        inicio=date.fromisoformat(request.GET['inicio'])
        fim=date.fromisoformat(request.GET['fim'])
        if fim<inicio or formato not in ('xlsx','pdf'):
            raise ValueError
        aulas=Aula.objects.filter(dia__range=(inicio,fim)).select_related('turma','professor').prefetch_related('presentes').order_by('dia','hora')
        if request.GET.get('turma'):
            aulas=aulas.filter(turma_id=int(request.GET['turma']))
    except (KeyError,ValueError,OverflowError):
        return falha('Período ou formato inválido.')
    linhas=[]
    detalhes=[]
    for a in aulas:
        dados=[a.dia.strftime('%d/%m/%Y'),a.hora.strftime('%H:%M'),a.turma.nome,a.professor.username]
        pessoas=sorted(a.presentes.all(),key=lambda p:p.nome)
        linhas.append(dados+[len(pessoas)])
        detalhes.extend(dados+[p.nome] for p in pessoas)
    titulo=f"Frequência de {inicio:%d/%m/%Y} a {fim:%d/%m/%Y}"
    abas=[('Aulas',linhas,'Presentes'),('Presenças',detalhes,'Aluno')]
    out=BytesIO()
    if formato=='xlsx':
        from openpyxl import Workbook
        from openpyxl.styles import Font,PatternFill
        wb=Workbook()
        wb.remove(wb.active)
        for nome,lista,ultimo in abas:
            ws=wb.create_sheet(nome)
            ws.append(['Data','Hora','Turma','Professor',ultimo])
            for linha in lista:
                ws.append(linha)
                for cel in ws[ws.max_row]:
                    if isinstance(cel.value,str):
                        cel.data_type='s'
            for c,w in zip(ws[1],[16,12,40,28,36]):
                c.fill=PatternFill('solid',fgColor='20232B')
                c.font=Font(color='FFFFFF',bold=True)
                ws.column_dimensions[c.column_letter].width=w
            ws.freeze_panes='A2'
            ws.auto_filter.ref=ws.dimensions
        wb.save(out)
        mime='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    else:
        from reportlab.platypus import SimpleDocTemplate,Paragraph,Spacer,Table,TableStyle,PageBreak
        from reportlab.lib.styles import getSampleStyleSheet
        from reportlab.lib.pagesizes import A4,landscape
        from xml.sax.saxutils import escape
        styles=getSampleStyleSheet()
        doc=SimpleDocTemplate(out,pagesize=landscape(A4),leftMargin=35,rightMargin=35,topMargin=32,bottomMargin=32,title=titulo)
        parts=[]
        for nome,lista,ultimo in abas:
            if parts:
                parts.append(PageBreak())
            parts.extend([Paragraph('Gracie Barra Maracanã · '+nome,styles['Title']),Paragraph(titulo+f' · {len(linhas)} aulas · {len(detalhes)} presenças',styles['Normal']),Spacer(1,14)])
            tabela=Table([['Data','Hora','Turma','Professor',ultimo]]+[[Paragraph(escape(str(v)),styles['Normal']) for v in row] for row in lista],colWidths=[88,55,218,175,209],repeatRows=1)
            tabela.setStyle(TableStyle([('BACKGROUND',(0,0),(-1,0),'#20232b'),('TEXTCOLOR',(0,0),(-1,0),'white'),('ROWBACKGROUNDS',(0,1),(-1,-1),['white','#f1f3f6']),('VALIGN',(0,0),(-1,-1),'MIDDLE'),('TOPPADDING',(0,0),(-1,-1),7),('BOTTOMPADDING',(0,0),(-1,-1),7)]))
            parts.append(tabela)
        doc.build(parts)
        mime='application/pdf'
    res=HttpResponse(out.getvalue(),content_type=mime)
    res['Content-Disposition']=f'attachment; filename="frequencia-{inicio}-{fim}.{formato}"'
    return res
