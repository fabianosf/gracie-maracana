import React, { useState, useEffect, lazy, Suspense } from "react";
import {
  Avatar,
  Ficha,
  Faixa,
  Calendario,
  Exportar,
  Alertas,
  FotoAula,
  MinhaConta,
  MAX_FOTOS,
  useTema,
} from "./pages/Recursos";
const Administracao = lazy(() => import("./pages/Administracao"));
const Cadastro = lazy(() => import("./pages/Cadastro"));
import { confirmar } from "./components/Confirmar";
import { Escolha } from "./components/escolha";
import { BotaoPrincipal } from "./components/botao-principal";
import { GlassButton, GlassLens } from "@/components/liquid-glass";
import { toast } from "@/components/liquid-glass/glass-toast";
import {
  LayoutDashboard,
  ClipboardCheck,
  Users,
  Layers,
  History,
  ArrowRight,
  ArrowLeft,
  LogOut,
  Settings,
  Check,
  Plus,
  ChevronRight,
  CalendarDays,
  Search,
  Clock3,
  UserCheck,
  PenLine,
  LockKeyhole,
  Camera,
  Moon,
  Sun,
  UserRound,
} from "lucide-react";
import Login from "./pages/Login";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { cn } from "@/lib/utils";
import { api, logout, enviarFotoAula } from "./services/api";
import { reduzir } from "./lib/imagem";

const tabs = [
  "Início",
  "Chamada",
  "Alunos",
  "Turmas",
  "Histórico",
  null,
  "Agenda",
];
const icons = [
  LayoutDashboard,
  ClipboardCheck,
  Users,
  Layers,
  History,
  null,
  CalendarDays,
];
const br = (s) => s.split("-").reverse().join("/");
const day = (s) => new Date(s + "T12:00:00Z");
const norm = (s) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

function Cabecalho({ titulo, children }) {
  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <h1>{titulo}</h1>
      {children}
    </div>
  );
}

function Vazio({ children }) {
  return (
    <p className="p-6 text-center text-sm text-muted-foreground">{children}</p>
  );
}

function Overview({ db, go, children }) {
  const dates = Array.from({ length: 7 }, (_, i) =>
    new Date(+day(db.hoje) - (6 - i) * 86400000).toISOString().slice(0, 10),
  );
  const counts = dates.map((d) =>
    db.aulas.filter((a) => a.dia === d).reduce((n, a) => n + a.ids.length, 0),
  );
  const metrics = [
    ["Alunos ativos", db.alunos.filter((a) => a.ativo).length, Users],
    ["Turmas", db.turmas.length, Layers],
    [
      "Aulas em 7 dias",
      db.aulas.filter((a) => dates.includes(a.dia)).length,
      CalendarDays,
    ],
    ["Presenças hoje", counts[6], UserCheck],
  ];
  const chamada = db.regras.includes(3) && db.turmas.length;
  return (
    <div className="grid gap-4">
      <section className="relative isolate flex min-h-56 flex-col justify-between gap-6 overflow-hidden rounded-2xl bg-zinc-950 ring-1 ring-foreground/10 bg-[url('/rio.svg')] bg-[length:100%_auto] bg-bottom bg-no-repeat p-5 text-white md:min-h-0 md:justify-start md:gap-6 md:bg-[length:auto_100%] md:bg-right-bottom md:p-8">
        <div
          aria-hidden
          className="absolute inset-0 -z-10 bg-linear-to-b from-zinc-950 via-zinc-950/40 to-transparent md:bg-linear-to-r md:from-zinc-950 md:via-zinc-950/70"
        />
        <div>
          <p className="text-[11px] font-semibold tracking-[0.2em] text-white/70">
            GRACIE BARRA · MARACANÃ
          </p>
          <h1 className="mt-1 max-w-[85%] text-3xl text-white md:text-4xl">
            Olá, {db.usuario}!
          </h1>
        </div>
        <GlassButton
          size="lg"
          className="w-fit"
          icon={<ArrowRight />}
          onClick={() => go(chamada ? 1 : 3)}
        >
          {chamada ? "Fazer chamada" : "Ver turmas"}
        </GlassButton>
      </section>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {metrics
          .slice(0, db.regras.includes(4) ? 4 : 2)
          .map(([title, value, Icon]) => (
            <Card key={title} className="gap-2 p-4">
              <Icon className="size-4 text-muted-foreground" />
              <p className="text-2xl font-semibold tracking-tight text-foreground">
                {value}
              </p>
              <p className="text-xs text-muted-foreground">{title}</p>
            </Card>
          ))}
      </div>
      {db.regras.includes(4) && (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card className="gap-4 p-4 md:p-6">
            <div className="flex items-baseline justify-between">
              <h2>Presenças</h2>
              <p className="text-xs text-muted-foreground">Últimos 7 dias</p>
            </div>
            <div className="flex h-44 items-end gap-2">
              {counts.map((n, i) => (
                <div
                  key={i}
                  className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1"
                >
                  <b className="text-xs font-medium">{n}</b>
                  <i
                    className={cn(
                      "block w-full max-w-9 rounded-t-md",
                      i === 6 ? "bg-primary" : "bg-foreground/15",
                    )}
                    style={{
                      height: Math.max(3, (n / Math.max(1, ...counts)) * 110),
                    }}
                  />
                  <span className="text-[11px] text-muted-foreground">
                    {br(dates[i]).slice(0, 5)}
                  </span>
                </div>
              ))}
            </div>
          </Card>
          <Card className="gap-0 overflow-hidden py-0">
            <div className="flex items-center justify-between p-4">
              <h2>Aulas recentes</h2>
              <Button variant="ghost" onClick={() => go(4)}>
                Ver todas <ArrowRight />
              </Button>
            </div>
            {children}
          </Card>
        </div>
      )}
    </div>
  );
}

export default function App() {
  const [db, set] = useState(null),
    [tab, page] = useState(0),
    [key, choose] = useState({}),
    [draft, edit] = useState(null),
    [novas, novaFoto] = useState([]),
    [q, search] = useState(""),
    [filter, select] = useState(""),
    [msg, say] = useState(""),
    [busy, lock] = useState(false),
    [person, focus] = useState(null),
    [modal, open] = useState(null),
    [menu, setMenu] = useState(false),
    [conta, setConta] = useState(false),
    [dark, alternarTema] = useTema();
  async function load() {
    const d = await api();
    set(d);
    choose((k) => ({
      dia: d.hoje,
      hora: "19:00",
      ...k,
      turma: k.turma || d.turmas[0]?.id,
    }));
    say("");
  }
  useEffect(() => {
    load().catch((e) => (e.status === 401 ? set(false) : say(e.message)));
  }, []);
  useEffect(() => {
    function warn(e) {
      if (draft || novas.length) {
        e.preventDefault();
        e.returnValue = true;
      }
    }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [draft, novas]);
  useEffect(() => {
    if (msg && db) toast(msg);
  }, [msg]);
  if (db === false) return <Login done={load} />;
  if (!db)
    return (
      <div className="grid min-h-dvh place-items-center bg-background p-4">
        <Card className="w-full max-w-sm gap-4 p-6">
          {msg ? (
            <>
              <p role="alert">{msg}</p>
              <div className="flex gap-3">
                <Button onClick={() => location.reload()}>
                  Tentar novamente
                </Button>
                <Button
                  variant="outline"
                  onClick={() =>
                    logout()
                      .then(() => location.reload())
                      .catch((e) => say(e.message))
                  }
                >
                  Sair
                </Button>
              </div>
            </>
          ) : (
            <>
              <p className="text-sm text-muted-foreground">Carregando…</p>
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
            </>
          )}
        </Card>
      </div>
    );
  const current = db.aulas.find(
    (a) => a.dia === key.dia && a.turma === key.turma && a.hora === key.hora,
  );
  if (tab === 5 && db.admin)
    return (
      <Suspense fallback={null}>
        <Administracao
          db={db}
          voltar={() => {
            go(0);
            load().catch((e) => say(e.message));
          }}
        />
      </Suspense>
    );
  const readonly =
    !db.regras.includes(3) ||
    (current && !db.regras.includes(5) && current.professor !== db.login);
  const ids = draft ?? current?.ids ?? [];
  const aluno = db.alunos.find((a) => a.id === person);
  const group = (id) => db.turmas.find((g) => g.id === id)?.nome;
  const roster = db.alunos.filter(
    (a) =>
      (a.ativo && a.turmas.includes(key.turma)) || current?.ids.includes(a.id),
  );
  const matches = (a) => !filter || a.turmas.includes(+filter);
  const list = (tab === 1 ? roster : db.alunos.filter(matches)).filter((a) =>
    norm(a.nome).includes(norm(q.trim())),
  );
  const history = db.aulas.filter((a) =>
    aluno
      ? a.ids.includes(person)
      : (!filter || +filter === a.turma) && (!q || a.dia === q),
  );
  async function leave() {
    return (
      !busy &&
      (!(draft || novas.length) ||
        (await confirmar({
          titulo: "Descartar alterações?",
          mensagem:
            "Você tem alterações ainda não salvas. Se sair agora, elas serão perdidas.",
          confirmar: "Descartar",
          cancelar: "Continuar editando",
          tom: "perigo",
        })))
    );
  }
  async function go(t, k = key, id = null, f = "") {
    if (!(await leave())) return;
    novaFoto([]);
    page(t);
    choose(k);
    focus(id);
    select(f);
    search("");
    say("");
    edit(null);
    setMenu(false);
    window.scrollTo(0, 0);
  }
  async function save() {
    if (
      !ids.length &&
      !(await confirmar({
        titulo: "Salvar sem presentes?",
        mensagem: "Nenhum aluno foi marcado como presente nesta chamada.",
        confirmar: "Salvar assim mesmo",
        cancelar: "Voltar",
        tom: "aviso",
      }))
    )
      return;
    lock(true);
    say("");
    try {
      set(await api({ ...key, rev: current?.rev ?? 0, ids }));
      edit(null);
      say("Chamada salva.");
      if (novas.length) {
        const arquivos = novas;
        novaFoto([]);
        try {
          await enviarFotoAula({ ...key, foto: arquivos });
          set(await api());
          say(
            arquivos.length > 1
              ? "Chamada e fotos salvas."
              : "Chamada e foto salvas.",
          );
        } catch (e) {
          say("Chamada salva, mas as fotos não foram enviadas: " + e.message);
        }
      }
    } catch (e) {
      say(e.message);
    } finally {
      lock(false);
    }
  }
  async function adicionarFotos(originais) {
    const arquivos = await Promise.all(originais.map(reduzir));
    if (!current)
      return novaFoto((n) => [...n, ...arquivos].slice(0, MAX_FOTOS));
    lock(true);
    say("");
    try {
      await enviarFotoAula({ ...key, foto: arquivos });
      set(await api());
      say(arquivos.length > 1 ? "Fotos adicionadas." : "Foto adicionada.");
    } catch (e) {
      say(e.message);
    } finally {
      lock(false);
    }
  }
  async function tirarFoto(alvo) {
    if (
      !(await confirmar({
        titulo: "Remover foto?",
        mensagem: "A foto será removida desta aula. A chamada não é alterada.",
        confirmar: "Remover",
        tom: "perigo",
      }))
    )
      return;
    if (alvo.indice !== undefined)
      return novaFoto((n) => n.filter((_, i) => i !== alvo.indice));
    lock(true);
    say("");
    try {
      await enviarFotoAula({ ...key, remover: alvo.id });
      set(await api());
      say("Foto removida.");
    } catch (e) {
      say(e.message);
    } finally {
      lock(false);
    }
  }
  async function sair() {
    if (!(await leave())) return;
    try {
      await logout();
      edit(null);
      set(false);
      page(0);
      choose({});
      focus(null);
      search("");
      select("");
      say("");
      setMenu(false);
    } catch (e) {
      confirmar({
        titulo: "Não foi possível sair",
        mensagem: e.message,
        confirmar: "Ok",
        cancelar: "Fechar",
        tom: "aviso",
      });
    }
  }
  const acoes = [
    {
      rotulo: dark ? "Modo claro" : "Modo escuro",
      icone: dark ? Sun : Moon,
      fazer: alternarTema,
    },
    {
      rotulo: "Minha conta",
      icone: Camera,
      fazer: () => {
        setMenu(false);
        setConta(true);
      },
    },
    ...(db.admin
      ? [{ rotulo: "Administração", icone: Settings, fazer: () => go(5) }]
      : []),
    { rotulo: "Sair", icone: LogOut, fazer: sair },
  ];
  const records = (rows) =>
    rows.length ? (
      rows.map((a) => (
        <button
          className="flex min-h-16 w-full items-center gap-3 border-b px-4 py-3 text-left transition-colors last:border-b-0 hover:bg-accent"
          key={a.dia + a.hora + a.turma}
          onClick={() => go(1, { dia: a.dia, hora: a.hora, turma: a.turma })}
        >
          <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground">
            <Clock3 className="size-5" />
          </span>
          <span className="min-w-0 flex-1">
            <b className="block truncate font-medium">{group(a.turma)}</b>
            <p className="truncate text-xs text-muted-foreground">
              {br(a.dia)} · {a.hora}
              {tab !== 0 ? " · " + a.professor : ""}
            </p>
          </span>
          {a.fotos.length > 0 && (
            <Badge variant="secondary" title="Aula com fotos da turma">
              <Camera />
              {a.fotos.length}
            </Badge>
          )}
          <Badge variant="outline">
            <Users />
            {a.ids.length}
          </Badge>
          <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
        </button>
      ))
    ) : (
      <Vazio>Nenhuma aula encontrada.</Vazio>
    );
  const searchbox = (
    <div className="relative">
      <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        type="search"
        placeholder="Buscar aluno"
        aria-label="Buscar aluno"
        className="pl-10"
        value={q}
        onChange={(e) => search(e.target.value)}
      />
    </div>
  );
  const groupOptions = db.turmas.map((t) => ({ value: t.id, label: t.nome }));
  const groupFilter = (
    <Escolha
      label="Filtrar por turma"
      value={filter || "todas"}
      onChange={(v) => select(v === "todas" ? "" : v)}
      options={[{ value: "todas", label: "Todas as turmas" }, ...groupOptions]}
    />
  );
  const nav = tabs
    .map((name, i) => ({ name, i, Icon: icons[i] }))
    .filter(
      ({ i }) =>
        i !== 5 &&
        !(i === 1 && !db.regras.includes(3)) &&
        !(i === 4 && !db.regras.includes(4)),
    );
  const pagina = [
    "Visão geral",
    "Chamada",
    "Alunos",
    "Turmas",
    "Histórico",
    null,
    "Calendário",
  ][tab];
  const dataLonga = day(db.hoje).toLocaleDateString("pt-BR", {
    timeZone: "UTC",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const marca = (
    <div className="flex items-center gap-3">
      <img
        src="/logo.webp"
        alt="Gracie Barra"
        className="size-10 rounded-full bg-white"
      />
      <div className="leading-tight">
        <p className="font-semibold tracking-tight text-foreground">
          Gracie Barra
        </p>
        <p className="text-[10px] font-semibold tracking-[0.2em] text-muted-foreground">
          MARACANÃ
        </p>
      </div>
    </div>
  );
  return (
    <div className="min-h-dvh bg-background text-foreground">
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-64 flex-col gap-6 border-r bg-sidebar p-4 md:flex">
        <div className="px-2 pt-2">{marca}</div>
        <nav className="grid gap-1">
          {nav.map(({ name, i, Icon }) => (
            <button
              key={i}
              aria-current={tab === i ? "page" : undefined}
              onClick={() => go(i)}
              className={cn(
                "flex h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground",
                tab === i && "bg-accent text-foreground",
              )}
            >
              <Icon className="size-[18px]" />
              {name}
              {tab === i && (
                <span className="ml-auto size-1.5 rounded-full bg-primary" />
              )}
            </button>
          ))}
        </nav>
        <div className="mt-auto grid gap-1 border-t pt-4">
          {acoes.map(({ rotulo, icone: Icone, fazer }) => (
            <button
              key={rotulo}
              aria-label={rotulo}
              onClick={fazer}
              className="flex h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              <Icone className="size-[18px]" />
              {rotulo}
            </button>
          ))}
        </div>
      </aside>
      <div className="md:pl-64">
        <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b bg-background/90 px-4 backdrop-blur md:h-16 md:px-8">
          <img
            src="/logo.webp"
            alt=""
            className="size-8 rounded-full bg-white md:hidden"
          />
          <strong className="mr-auto text-base font-semibold tracking-tight md:text-lg">
            {pagina}
          </strong>
          <div className="hidden items-center gap-2 text-sm text-muted-foreground md:flex">
            <CalendarDays className="size-4" />
            {dataLonga}
          </div>
          <div className="hidden items-center gap-3 border-l pl-4 md:flex">
            <Avatar nome={db.usuario} id={db.uid} equipe foto={db.foto} />
            <div className="leading-tight">
              <b className="block text-sm">{db.usuario}</b>
              <p className="text-xs text-muted-foreground">{db.perfil}</p>
            </div>
          </div>
          <button
            aria-label="Menu rápido"
            onClick={() => setMenu(true)}
            className="grid size-11 place-items-center rounded-full md:hidden"
          >
            <Avatar nome={db.usuario} id={db.uid} equipe foto={db.foto} />
          </button>
        </header>
        <main
          className={cn(
            "mx-auto max-w-5xl px-4 pt-4 pb-32 md:px-8 md:pt-8 md:pb-12",
            tab === 1 && "pb-60 md:pb-36",
          )}
        >
          {tab === 6 && (
            <Calendario db={db} go={go} load={load} group={group} />
          )}
          {tab === 0 && (
            <Overview db={db} go={go}>
              {records(db.aulas.slice(0, 3))}
            </Overview>
          )}
          {tab === 0 && db.regras.includes(4) && <Alertas db={db} go={go} />}
          {tab === 1 && (
            <>
              <Cabecalho titulo="Chamada da turma" />
              {!db.turmas.length ? (
                <Card>
                  <Vazio>
                    Nenhuma turma cadastrada.{" "}
                    <Button variant="link" onClick={() => go(3)}>
                      Ver turmas
                    </Button>
                  </Vazio>
                </Card>
              ) : (
                <div className="grid gap-4">
                  <Card className="grid grid-cols-[minmax(0,3fr)_minmax(0,2fr)] gap-3 p-4 md:grid-cols-[2fr_1fr_1fr]">
                    <div className="col-span-2 grid min-w-0 gap-2 md:col-span-1">
                      <Label>Turma</Label>
                      <Escolha
                        label="Turma"
                        value={key.turma}
                        disabled={busy}
                        onChange={(v) => go(1, { ...key, turma: +v })}
                        options={groupOptions}
                      />
                    </div>
                    <div className="grid min-w-0 gap-2">
                      <Label htmlFor="ch-data">Data</Label>
                      <Input
                        id="ch-data"
                        type="date"
                        max={db.hoje}
                        disabled={busy}
                        value={key.dia}
                        onChange={(e) => go(1, { ...key, dia: e.target.value })}
                      />
                    </div>
                    <div className="grid min-w-0 gap-2">
                      <Label htmlFor="ch-hora">Horário</Label>
                      <Input
                        id="ch-hora"
                        type="time"
                        disabled={busy}
                        value={key.hora}
                        onChange={(e) =>
                          go(1, { ...key, hora: e.target.value })
                        }
                      />
                    </div>
                  </Card>
                  <FotoAula
                    aula={current}
                    novas={novas}
                    readonly={readonly}
                    busy={busy}
                    adicionar={adicionarFotos}
                    remover={tirarFoto}
                  />
                  <div className="flex items-center gap-3">
                    <div className="flex-1">{searchbox}</div>
                    <p className="hidden text-sm text-muted-foreground sm:block">
                      {current
                        ? "Registrada por " + current.professor
                        : "Toque em quem veio"}
                    </p>
                  </div>
                  <p className="-mt-2 text-sm text-muted-foreground sm:hidden">
                    {current
                      ? "Registrada por " + current.professor
                      : "Toque em quem veio"}
                  </p>
                </div>
              )}
            </>
          )}
          {tab === 2 && !aluno && (
            <>
              <Cabecalho titulo="Alunos">
                {db.regras.includes(1) && (
                  <BotaoPrincipal
                    icon={<Plus />}
                    iconPosition="start"
                    onClick={() => open({ tipo: "alunos" })}
                    disabled={!db.turmas.length}
                  >
                    Novo aluno
                  </BotaoPrincipal>
                )}
              </Cabecalho>
              <div className="mb-4 grid gap-3 sm:grid-cols-[1fr_16rem]">
                {searchbox}
                {groupFilter}
              </div>
            </>
          )}
          {((tab === 1 && !!db.turmas.length) || (tab === 2 && !aluno)) && (
            <Card className="mt-4 gap-0 overflow-hidden py-0">
              {list.map((a) => {
                const presente = ids.includes(a.id);
                return (
                  <button
                    className={cn(
                      "flex min-h-16 w-full items-center gap-3 border-b px-4 py-2 text-left transition-colors last:border-b-0 hover:bg-accent disabled:opacity-100",
                      tab === 1 && presente && "bg-accent",
                    )}
                    key={a.id}
                    aria-pressed={tab === 1 ? presente : undefined}
                    disabled={busy || (tab === 1 && !!readonly)}
                    onClick={() => {
                      if (tab === 2) return go(2, key, a.id);
                      say("");
                      edit(
                        presente
                          ? ids.filter((i) => i !== a.id)
                          : [...ids, a.id],
                      );
                    }}
                  >
                    <Avatar {...a} />
                    <span className="grid min-w-0 flex-1 gap-1">
                      <b className="truncate font-medium">{a.nome}</b>
                      <Faixa a={a} />
                    </span>
                    {tab === 1 ? (
                      <span
                        className={cn(
                          "grid size-7 shrink-0 place-items-center rounded-full border-2 border-input",
                          presente &&
                            "border-foreground bg-foreground text-background",
                        )}
                      >
                        {presente && <Check className="size-4" />}
                      </span>
                    ) : (
                      <>
                        {db.regras.includes(4) && (
                          <Badge variant="secondary">
                            {a.total} {a.total === 1 ? "aula" : "aulas"}
                          </Badge>
                        )}
                        <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
                      </>
                    )}
                  </button>
                );
              })}
              {!list.length && (
                <Vazio>
                  {q
                    ? "Nenhum aluno encontrado."
                    : !db.turmas.length
                      ? "Cadastre uma turma antes de adicionar alunos."
                      : "Nenhum aluno nesta lista."}
                </Vazio>
              )}
            </Card>
          )}
          {aluno && (
            <div className="grid gap-4">
              <div>
                <Button variant="ghost" className="-ml-3" onClick={() => go(2)}>
                  <ArrowLeft />
                  Todos os alunos
                </Button>
              </div>
              <Ficha
                db={db}
                a={aluno}
                group={group}
                history={history}
                aulas={records(history)}
                editar={() => open({ tipo: "alunos", registro: aluno })}
              />
            </div>
          )}
          {tab === 3 && (
            <>
              <Cabecalho titulo="Turmas">
                {db.regras.includes(2) && (
                  <BotaoPrincipal
                    icon={<Plus />}
                    iconPosition="start"
                    onClick={() => open({ tipo: "turmas" })}
                  >
                    Nova turma
                  </BotaoPrincipal>
                )}
              </Cabecalho>
              <div className="grid gap-4 md:grid-cols-2">
                {db.turmas.map((t) => {
                  const ativos = db.alunos.filter(
                    (a) => a.ativo && a.turmas.includes(t.id),
                  ).length;
                  return (
                    <Card key={t.id} className="gap-4 p-4 md:p-5">
                      <div className="flex items-start gap-3">
                        <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground">
                          <Layers className="size-5" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <h2 className="truncate">{t.nome}</h2>
                          <p className="text-sm text-muted-foreground">
                            {ativos} alunos ativos
                          </p>
                        </div>
                        {db.regras.includes(2) && (
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={"Editar " + t.nome}
                            onClick={() =>
                              open({ tipo: "turmas", registro: t })
                            }
                          >
                            <PenLine />
                          </Button>
                        )}
                      </div>
                      <div className="grid gap-2 sm:grid-cols-2">
                        {db.regras.includes(3) && (
                          <Button
                            onClick={() =>
                              go(1, { ...key, turma: t.id, dia: db.hoje })
                            }
                          >
                            Fazer chamada
                            <ArrowRight />
                          </Button>
                        )}
                        <Button
                          variant="outline"
                          onClick={() => go(2, key, null, String(t.id))}
                        >
                          Ver lista
                        </Button>
                      </div>
                    </Card>
                  );
                })}
              </div>
              {!db.turmas.length && (
                <Card>
                  <Vazio>Nenhuma turma cadastrada.</Vazio>
                </Card>
              )}
            </>
          )}
          {tab === 4 && (
            <>
              <Cabecalho titulo="Histórico de aulas">
                <Exportar key={q} db={db} filter={filter} dia={q} />
              </Cabecalho>
              <div className="mb-4 grid gap-3 sm:grid-cols-[16rem_12rem_auto] sm:items-center">
                {groupFilter}
                <Input
                  aria-label="Filtrar data"
                  type="date"
                  value={q}
                  onChange={(e) => search(e.target.value)}
                />
                <Button variant="ghost" onClick={() => go(4)}>
                  Limpar
                </Button>
              </div>
              <Card className="gap-0 overflow-hidden py-0">
                {records(history)}
              </Card>
            </>
          )}
        </main>
      </div>
      {tab === 1 && !!db.turmas.length && (
        <div className="pointer-events-none fixed inset-x-0 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-30 md:bottom-4 md:left-64">
          <div className="mx-auto max-w-5xl px-3 md:px-8">
            <Card className="pointer-events-auto gap-2 rounded-2xl bg-card/85 p-3 shadow-lg backdrop-blur md:p-4">
              <div className="flex items-center justify-between gap-3">
                <span>
                  <b className="text-lg tabular-nums">
                    {ids.length} / {roster.length}
                  </b>
                  <p className="text-xs text-muted-foreground">Presentes</p>
                </span>
                {readonly ? (
                  <Badge variant="secondary" className="h-8 gap-2 px-3">
                    <LockKeyhole />
                    Somente leitura
                  </Badge>
                ) : (
                  <BotaoPrincipal
                    icon={<Check />}
                    iconPosition="start"
                    onClick={save}
                    disabled={
                      busy ||
                      !roster.length ||
                      !key.dia ||
                      !key.hora ||
                      (!!current && !draft)
                    }
                  >
                    {busy
                      ? "Salvando…"
                      : current
                        ? "Salvar correção"
                        : "Salvar chamada"}
                  </BotaoPrincipal>
                )}
              </div>
            </Card>
          </div>
        </div>
      )}
      <nav
        aria-label="Navegação principal"
        className="fixed inset-x-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-40 md:hidden"
      >
        <div
          role="tablist"
          data-glass-host=""
          className="relative isolate grid auto-cols-fr grid-flow-col gap-1 rounded-[1.75rem] border bg-background/60 p-1 shadow-lg backdrop-blur-md"
        >
          <GlassLens value={tab} />
          {nav.map(({ name, i, Icon }) => (
            <button
              key={i}
              role="tab"
              aria-selected={tab === i}
              aria-current={tab === i ? "page" : undefined}
              onClick={() => go(i)}
              className={cn(
                "relative flex h-14 min-w-0 flex-col items-center justify-center gap-0.5 rounded-3xl text-[11px] font-medium text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring",
                tab === i &&
                  "text-primary [[data-glass-traveling]_&]:text-muted-foreground",
              )}
            >
              {tab === i && (
                <span
                  aria-hidden
                  data-glass-highlight=""
                  className="absolute inset-0 rounded-3xl bg-accent [[data-glass-moving]_&]:opacity-0"
                />
              )}
              <Icon className="relative z-20 size-5" />
              <span className="relative z-20">{name}</span>
            </button>
          ))}
        </div>
      </nav>
      <Drawer open={menu} onOpenChange={setMenu}>
        <DrawerContent>
          <DrawerHeader className="text-left">
            <DrawerTitle className="sr-only">Menu rápido</DrawerTitle>
            <DrawerDescription className="sr-only">
              Ações rápidas da conta
            </DrawerDescription>
            <div className="flex items-center gap-3">
              <Avatar
                nome={db.usuario}
                id={db.uid}
                equipe
                foto={db.foto}
                className="size-12"
              />
              <div className="min-w-0">
                <p className="truncate font-semibold text-foreground">
                  {db.usuario}
                </p>
                <p className="text-sm text-muted-foreground">{db.perfil}</p>
              </div>
              <UserRound className="sr-only" />
            </div>
          </DrawerHeader>
          <div className="grid gap-1 px-3 pb-[calc(1rem+env(safe-area-inset-bottom))]">
            {acoes.map(({ rotulo, icone: Icone, fazer }) => (
              <Button
                key={rotulo}
                variant="ghost"
                size="lg"
                aria-label={rotulo}
                className="w-full justify-start gap-3 font-medium"
                onClick={fazer}
              >
                <Icone className="size-5 text-muted-foreground" />
                {rotulo}
              </Button>
            ))}
          </div>
        </DrawerContent>
      </Drawer>
      <MinhaConta db={db} load={load} open={conta} onOpenChange={setConta} />
      {modal && (
        <Suspense fallback={null}>
          <Cadastro
            {...modal}
            db={db}
            fechar={() => open(null)}
            atualizar={async () => {
              await load();
              open(null);
              search("");
              select("");
            }}
          />
        </Suspense>
      )}
    </div>
  );
}
