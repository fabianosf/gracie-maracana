# Maracanã V6

## Antes de iniciar

Instale Python 3.11 ou 3.12 e Node.js 22.12+ com npm. Extraia o ZIP em uma pasta nova. Use internet para instalar dependências.

Se já usa a versão anterior, pare o servidor antigo com Ctrl+C e faça backup. Copie o db.sqlite3 antigo (na pasta backend da V5, V4, V3 ou V2 ou na raiz da V1) para a pasta onde está iniciar.py ANTES da primeira execução. O script copia os dados para backend/db.sqlite3 somente se o banco de destino ainda não existir. A partir daí, use o banco em backend. Faça login com o usuário e a senha anteriores.

## Execução local

Na pasta com iniciar.py execute `py iniciar.py` no Windows ou `python3 iniciar.py` no Linux/macOS. Se não houver administrador ativo, crie um e escolha se deseja importar dados fictícios. Abra http://127.0.0.1:5173/. Use Ctrl+C para encerrar ambos os serviços. A primeira consulta a /api/ sem sessão retorna 401 e abre o login.

## Novidades da V6

- **Alunos → Ficha → Editar** permite enviar ou remover foto e definir meta de aulas. Uma mudança de faixa ou grau sugere a data de hoje. Confira a data e a meta antes de salvar. Mudar apenas a data corrige o início do registro atual. Um novo grau ou faixa cria um registro e reinicia a contagem a partir da data informada, inclusive. A meta orienta a avaliação e não gera promoção automática.
- A migração preserva a graduação vigente da V5 como registro inicial. Não há como reconstruir mudanças que nunca foram armazenadas. As metas ficam vazias até serem definidas. Os exemplos de metas e graduações da base fictícia são apenas ilustrativos.
- **Minha conta** (câmera) permite alterar a própria foto. A administração também pode alterar fotos de outras contas comuns já cadastradas. A alteração de foto da equipe é imediata. As fotos em JPEG, PNG ou WebP de até 5 MB e 25 megapixels são convertidas em retratos quadrados de 320 px no banco SQLite. Use fotos autorizadas.
- **Início → Acompanhar frequência** mostra alunos ativos com ausência igual ou superior ao limite escolhido (14 dias por padrão) e alunos sem registros, identificados separadamente. Os alertas são internos. Nenhum aviso é enviado a terceiros.
- **Agenda** permite escolher uma data e consultar as aulas do mês. Quem gerencia turmas pode agendar horários a partir de hoje e cancelar agendamentos sem chamada. Abra uma aula de hoje ou passada para registrar presença se tiver permissão. Horários no fuso de São Paulo.
- **Histórico → Exportar relatório** usa a turma filtrada e o período do relatório, inicialmente os últimos 30 dias ou a data filtrada. PDF e Excel trazem aulas, totais e relação de presenças. É necessário acesso ao histórico.
- O modo escuro e o limite de ausência são salvos neste navegador.
- **PWA** inclui manifesto, ícones, service worker e tela de falta de conexão. Dados e chamadas precisam de rede. Para instalar em telefone, publique o frontend por HTTPS na raiz de um domínio com proxy da API na mesma origem. Sirva /sw.js e /manifest.webmanifest com os tipos corretos. Use Minha conta ou o menu de instalação do navegador. No iPhone, use Compartilhar e Adicionar à Tela de Início. O endereço 127.0.0.1 do computador não funciona no telefone.

## Demonstração de dois minutos

1. Na tela inicial, clique em Fazer chamada. Selecione Fundamentos, confira a data e o horário e marque alguns alunos. A busca não apaga as seleções. Salve.
2. Abra Histórico, toque na aula, marque mais alguém e salve a correção. A chave da chamada é turma, data e hora. Alterar esses campos seleciona outra chamada.
3. Em Alunos, abra uma ficha. A contagem soma as presenças em todas as turmas desde a data de início da graduação, inclusive. O histórico completo permanece.
4. Use Turmas para criar ou renomear turmas. Em Alunos, use Novo aluno para fazer matrículas. Abra uma ficha e clique em Editar aluno para alterar dados. Para atualizar a graduação, edite faixa, graus e data de início. A decisão é do professor. O sistema mantém o histórico a partir da graduação importada. Atualize a página após editar no painel.

## Administração de acessos

Entre com a conta de administrador e abra Administração na barra lateral ou na engrenagem do celular. Use Usuários → Novo usuário. Informe nome, login, grupo, senha e confirmação. Ao editar uma conta, deixe os campos de senha em branco para manter a senha atual. Desativar o usuário encerra suas sessões. A coluna Último acesso mostra o último login bem-sucedido, em horário de Brasília.

Em Grupos de acesso, crie ou edite perfis. Cada conta gerenciada pertence a um grupo. Grupos de acesso são diferentes das turmas de treino.

| Grupo inicial | Acesso |
| --- | --- |
| Administradores | Todas as funções do aplicativo |
| Professores | Consulta de alunos e turmas, chamada, correção de aulas próprias e histórico |
| Recepção | Consulta, cadastro e edição de alunos e histórico de aulas |

Os grupos do aplicativo usam Perfil e Vinculo no Django, separados dos grupos técnicos do Django Admin. O acesso de administração concede todas as permissões do aplicativo. A edição de chamadas de terceiros exige a permissão de chamada. Todos os grupos têm consulta básica. Sem histórico, a contagem individual e o painel de frequência ficam ocultos. Professores sem histórico ainda podem reabrir as próprias chamadas pela turma, data e hora.

O servidor verifica as permissões a cada requisição. Recarregue telas abertas após uma alteração de grupo. A conta atual, seu próprio grupo, o grupo Administradores e as contas técnicas staff/superusuário ficam protegidos contra edição nessa tela. Para mudar a senha do administrador local no Windows, execute no diretório backend:

```powershell
.\.venv\Scripts\python.exe manage.py changepassword NOME_DO_USUARIO
```

Contas da V4 com a permissão dojo.add_aula e sem vínculo conservam o acesso de professor. Ao editar uma conta antiga, escolha um grupo de acesso. O grupo escolhido passa a controlar o acesso ao aplicativo. A migração não cria senhas padrão nem usuários de demonstração com acesso ao sistema.

## Desenvolvimento

O backend Django usa sessão e CSRF. O Vite encaminha /api/, /admin/ e /static/ para o Django na porta 8000. O login está em frontend/src/pages/Login.jsx e as chamadas HTTP em frontend/src/services/api.js. A interface usa React, Tailwind CSS v4 e componentes shadcn/ui (frontend/src/components/ui), com paleta neutra (zinc), vermelho como única cor de destaque e fonte Inter. Os modais viram gavetas (Drawer) no celular (frontend/src/components/responsive-modal.jsx). A biblioteca Liquid Glass (frontend/src/components/liquid-glass, WebGL2, com fallback em CSS) é usada nas ações principais, na navegação inferior do celular, nas abas da ficha, nos avisos e nas confirmações. O superusuário gerencia alunos e turmas pelo React. A tela de Administração em React usa /api/administracao/. A rota /admin/ do Django permanece apenas para manutenção técnica por contas staff.

Para rodar em terminais independentes após a instalação, encerre o inicializador e execute no PowerShell.

Terminal 1
```powershell
cd backend
.\.venv\Scripts\python.exe manage.py runserver
```

Terminal 2
```powershell
cd frontend
npm run dev
```

No backend, execute `.venv/Scripts/python.exe manage.py test` no Windows ou `.venv/bin/python manage.py test` no Linux. No frontend, use `npm ci` para reinstalar as dependências e `npm run build` para gerar dist. O proxy de desenvolvimento precisa de configuração equivalente no servidor de produção.

Projeto local com DEBUG ativo e servidor de desenvolvimento. Use dados fictícios. Para simular um celular, abra o modo responsivo do navegador. Antes de publicar, configure servidor de produção, segredo externo, DEBUG=False, hosts, HTTPS, cookies seguros, estáticos, backups e revisão de permissões. Para trocar de banco, instale o driver, configure DATABASES no core/settings.py, aplique as migrações em um banco vazio e transfira e valide os dados separadamente. Faça uma cópia do SQLite antes. A troca de configuração sozinha não copia registros.

## Produção (exemplo: ecoreport.shop)

O app roda com gunicorn atrás do nginx. No servidor: `GB_PRODUCAO=1 GB_DOMINIO=seudominio.com` ativa DEBUG desligado, hosts e origens CSRF só do domínio, cookies seguros e cabeçalho de proxy HTTPS. O nginx serve `frontend/dist` (gerado com `npm run build`) e `backend/staticfiles` (`manage.py collectstatic`) e encaminha `/api/` e `/admin` para o gunicorn em 127.0.0.1:8097. O certificado HTTPS é do Let's Encrypt (certbot).

Para atualizar: `git pull` em `~/gracie-maracana`, `pip install -r backend/requirements.txt`, `manage.py migrate` e `collectstatic`, envie o novo `frontend/dist` e reinicie com `systemctl --user restart gracie-maracana`. Para trocar a senha de uma conta: `manage.py changepassword USUARIO` no servidor.

