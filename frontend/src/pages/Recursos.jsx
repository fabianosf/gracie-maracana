import React, { useState, useEffect } from "react";
import {
  Camera,
  ImagePlus,
  Download,
  ChevronLeft,
  ChevronRight,
  CalendarPlus,
  Bell,
  FileSpreadsheet,
  FileText,
  Trash2,
  Smartphone,
} from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { GlassTabs, GlassBadge } from "@/components/liquid-glass";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ResponsiveModal, useDesktop } from "@/components/responsive-modal";
import { Escolha } from "@/components/escolha";
import { cn } from "@/lib/utils";
import { enviarFoto, agendar } from "../services/api";
import { confirmar } from "../components/Confirmar";

const br = (d) => d.split("-").reverse().join("/");
const iso = (d) => d.toISOString().slice(0, 10);
const dt = (d) => new Date(d + "T12:00:00Z");
const days = (a, b) => Math.round((dt(a) - dt(b)) / 86400000);
const color = {
  branca: "#f8fafc",
  azul: "#2563eb",
  roxa: "#8e4bb5",
  marrom: "#824325",
  preta: "#121317",
  cinza: "#848894",
  verde: "#16834a",
  amarela: "#e7b32c",
  laranja: "#ed7c27",
};
const revisoes = new Map();
export function atualizarRetrato(id) {
  revisoes.set("a" + id, Date.now());
}

export function Avatar({ nome, foto, id, equipe = false, className }) {
  const letters = nome
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((s) => s[0])
    .join("")
    .toUpperCase();
  return (
    <span
      className={cn(
        "grid size-10 shrink-0 place-items-center overflow-hidden rounded-full bg-muted text-xs font-semibold text-muted-foreground",
        className,
      )}
    >
      {foto ? (
        <img
          className="size-full object-cover"
          src={
            "/api/foto/" +
            (equipe ? "equipe" : "aluno") +
            "/" +
            id +
            "/?v=" +
            (revisoes.get((equipe ? "e" : "a") + id) || 0)
          }
          alt=""
          loading="lazy"
        />
      ) : (
        letters
      )}
    </span>
  );
}

export function Faixa({ a, grande = false, className }) {
  const nome = a.faixa.toLowerCase();
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 text-xs text-muted-foreground",
        grande && "text-sm font-medium text-foreground",
        className,
      )}
    >
      <i
        className={cn(
          "flex shrink-0 justify-end overflow-hidden rounded-[3px] border border-foreground/25",
          grande ? "h-5 w-28" : "h-3 w-14",
        )}
        style={{ backgroundColor: color[nome] || "#9398a1" }}
      >
        <span
          className={cn(
            "flex items-stretch px-1",
            grande ? "min-w-10 gap-1 px-1.5" : "min-w-5 gap-0.5",
          )}
          style={{ background: nome === "preta" ? "#c82b2b" : "#1d1e21" }}
        >
          {Array.from({ length: Math.min(10, a.graus) }, (_, i) => (
            <em
              key={i}
              className={cn("bg-white", grande ? "w-1" : "w-0.5")}
            />
          ))}
        </span>
      </i>
      <span>
        {a.faixa} · {a.graus} {a.graus === 1 ? "grau" : "graus"}
        {a.ativo === false ? " · Inativo" : ""}
      </span>
    </span>
  );
}

export const MAX_FOTOS = 10;
const tipos = "image/jpeg,image/png,image/webp";

function EscolherArquivo({ className, children, capture, multiple, onFiles }) {
  return (
    <label
      className={cn(
        "relative cursor-pointer has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-ring/50",
        className,
      )}
    >
      {children}
      <input
        type="file"
        className="sr-only"
        multiple={multiple}
        capture={capture}
        accept={tipos}
        onChange={(e) => {
          const arquivos = [...e.target.files];
          e.target.value = "";
          if (arquivos.length) onFiles(arquivos);
        }}
      />
    </label>
  );
}

export function FotoAula({ aula, novas, readonly, busy, adicionar, remover }) {
  const desktop = useDesktop();
  const [gaveta, setGaveta] = useState(false);
  const [ampliada, setAmpliada] = useState(null);
  const [previas, setPrevias] = useState([]);
  useEffect(() => {
    const urls = novas.map((f) => URL.createObjectURL(f));
    setPrevias(urls);
    return () => urls.forEach((u) => URL.revokeObjectURL(u));
  }, [novas]);
  const salvas = aula?.fotos ?? [];
  const itens = [
    ...salvas.map((id) => ({
      chave: "s" + id,
      src: "/api/aula-foto/" + id + "/",
      alvo: { id },
    })),
    ...novas.map((_, indice) => ({
      chave: "n" + indice,
      src: previas[indice],
      alvo: { indice },
    })),
  ];
  const cheio = itens.length >= MAX_FOTOS;
  const bloqueado = busy || cheio;
  const botao = buttonVariants({ variant: itens.length ? "outline" : "default" });
  return (
    <Card className="gap-4 p-4">
      <div className="flex items-center gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground">
          <Camera className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-2 font-medium text-foreground">
            Fotos da turma
            {itens.length > 0 && (
              <Badge variant="secondary">
                {itens.length}/{MAX_FOTOS}
              </Badge>
            )}
          </p>
          <p className="text-xs text-muted-foreground">
            {novas.length
              ? "As novas fotos serão enviadas junto com a chamada."
              : itens.length
                ? "Registro fotográfico desta aula."
                : readonly
                  ? "Nenhuma foto enviada."
                  : "Registre a aula com uma ou mais fotos (opcional)."}
          </p>
        </div>
        {!readonly &&
          (desktop ? (
            <EscolherArquivo
              multiple
              onFiles={adicionar}
              className={cn(
                botao,
                "shrink-0",
                bloqueado && "pointer-events-none opacity-50",
              )}
            >
              <Camera />
              {itens.length ? "Adicionar" : "Enviar fotos"}
            </EscolherArquivo>
          ) : (
            <Button
              type="button"
              variant={itens.length ? "outline" : "default"}
              disabled={bloqueado}
              onClick={() => setGaveta(true)}
              className="shrink-0"
            >
              <Camera />
              {itens.length ? "Adicionar" : "Fotos"}
            </Button>
          ))}
      </div>
      {itens.length > 0 && (
        <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
          {itens.map((f, i) => (
            <li
              key={f.chave}
              className="relative aspect-square overflow-hidden rounded-lg border bg-muted"
            >
              <button
                type="button"
                aria-label={"Ampliar foto " + (i + 1)}
                onClick={() => setAmpliada(i)}
                className="block size-full"
              >
                <img
                  src={f.src}
                  alt={"Foto " + (i + 1) + " da turma"}
                  loading="lazy"
                  className="size-full object-cover"
                />
              </button>
              {!readonly && (
                <button
                  type="button"
                  disabled={busy}
                  aria-label={"Remover foto " + (i + 1)}
                  onClick={() => remover(f.alvo)}
                  className="absolute top-0 right-0 grid size-11 place-items-center"
                >
                  <span className="grid size-7 place-items-center rounded-full bg-background/90 text-foreground shadow ring-1 ring-border">
                    <Trash2 className="size-4" />
                  </span>
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      <Dialog
        open={ampliada !== null && !!itens[ampliada]}
        onOpenChange={(o) => !o && setAmpliada(null)}
      >
        <DialogContent className="gap-3 p-3 sm:max-w-3xl">
          <DialogHeader className="px-1 pt-1 text-left">
            <DialogTitle>
              Foto {(ampliada ?? 0) + 1} de {itens.length}
            </DialogTitle>
            <DialogDescription className="sr-only">
              Foto da turma ampliada
            </DialogDescription>
          </DialogHeader>
          {itens[ampliada] && (
            <img
              src={itens[ampliada].src}
              alt={"Foto " + (ampliada + 1) + " da turma"}
              className="max-h-[70dvh] w-full rounded-lg bg-muted object-contain"
            />
          )}
          {itens.length > 1 && (
            <div className="grid grid-cols-2 gap-2">
              <Button
                variant="outline"
                onClick={() =>
                  setAmpliada((ampliada + itens.length - 1) % itens.length)
                }
              >
                <ChevronLeft />
                Anterior
              </Button>
              <Button
                variant="outline"
                onClick={() => setAmpliada((ampliada + 1) % itens.length)}
              >
                Próxima
                <ChevronRight />
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
      <ResponsiveModal
        open={gaveta && !desktop}
        onOpenChange={setGaveta}
        title="Adicionar fotos"
        description={`Até ${MAX_FOTOS} fotos por aula.`}
      >
        <div className="grid gap-3 pb-2">
          <EscolherArquivo
            capture="environment"
            onFiles={(f) => {
              setGaveta(false);
              adicionar(f);
            }}
            className={cn(
              buttonVariants({ size: "lg" }),
              "w-full justify-start",
            )}
          >
            <Camera />
            Tirar foto agora
          </EscolherArquivo>
          <EscolherArquivo
            multiple
            onFiles={(f) => {
              setGaveta(false);
              adicionar(f);
            }}
            className={cn(
              buttonVariants({ variant: "outline", size: "lg" }),
              "w-full justify-start",
            )}
          >
            <ImagePlus />
            Escolher da galeria
          </EscolherArquivo>
        </div>
      </ResponsiveModal>
    </Card>
  );
}

export function useTema() {
  const [dark, setDark] = useState(
    document.documentElement.dataset.theme === "dark",
  );
  return [
    dark,
    () => {
      const t = dark ? "light" : "dark";
      document.documentElement.dataset.theme = t;
      localStorage.setItem("gb-theme", t);
      setDark(!dark);
    },
  ];
}

export function FotoEquipe({ id, foto, done }) {
  const [info, msg] = useState("");
  async function change(file) {
    const data = new FormData();
    if (file) data.append("foto", file);
    else data.append("remover", "1");
    try {
      await enviarFoto(id, data);
      revisoes.set("e" + id, Date.now());
      await done();
      msg("Foto atualizada.");
    } catch (e) {
      msg(e.message);
    }
  }
  return (
    <div className="grid gap-2">
      <div className="grid grid-cols-2 gap-2">
        <EscolherArquivo
          onFiles={(f) => change(f[0])}
          className={cn(
            buttonVariants({ variant: "outline" }),
            foto ? "" : "col-span-2",
          )}
        >
          <Camera />
          {foto ? "Trocar foto" : "Adicionar foto"}
        </EscolherArquivo>
        {foto && (
          <Button
            type="button"
            variant="outline"
            onClick={async () => {
              if (
                await confirmar({
                  titulo: "Remover foto?",
                  mensagem: "A foto atual será removida do perfil.",
                  confirmar: "Remover",
                  tom: "perigo",
                })
              )
                change(null);
            }}
          >
            <Trash2 />
            Remover
          </Button>
        )}
      </div>
      <p role="status" className="min-h-4 text-xs text-muted-foreground">
        {info}
      </p>
    </div>
  );
}

export function MinhaConta({ db, load, open, onOpenChange }) {
  const [install, setInstall] = useState(window.gbInstall);
  useEffect(() => {
    const ready = () => setInstall(window.gbInstall);
    window.addEventListener("gbinstall", ready);
    return () => window.removeEventListener("gbinstall", ready);
  }, []);
  return (
    <ResponsiveModal
      open={open}
      onOpenChange={onOpenChange}
      title="Minha conta"
      footer={
        <Button variant="outline" onClick={() => onOpenChange(false)}>
          Fechar
        </Button>
      }
    >
      <div className="grid gap-5">
        <div className="flex items-center gap-3">
          <Avatar
            nome={db.usuario}
            foto={db.foto}
            id={db.uid}
            equipe
            className="size-16 text-lg"
          />
          <div className="min-w-0">
            <p className="truncate font-semibold text-foreground">{db.usuario}</p>
            <p className="text-sm text-muted-foreground">{db.perfil}</p>
          </div>
        </div>
        <FotoEquipe id={db.uid} foto={db.foto} done={load} />
        <div className="grid gap-2 border-t pt-4">
          <h3 className="flex items-center gap-2 font-semibold">
            <Smartphone className="size-4 text-muted-foreground" />
            Instalar aplicativo
          </h3>
          {install ? (
            <Button
              onClick={async () => {
                await install.prompt();
                setInstall(null);
                window.gbInstall = null;
              }}
            >
              <Download />
              Instalar
            </Button>
          ) : (
            <p className="text-sm text-muted-foreground">
              Abra o site por HTTPS. No Chrome, procure “Instalar aplicativo” no
              menu. No iPhone, use Compartilhar → Adicionar à Tela de Início. O
              acesso aos dados exige conexão.
            </p>
          )}
        </div>
      </div>
    </ResponsiveModal>
  );
}

function Indicador({ titulo, valor }) {
  return (
    <Card className="gap-1 p-3 md:p-4">
      <p className="text-xs text-muted-foreground">{titulo}</p>
      <p className="whitespace-nowrap text-base font-semibold tracking-tight text-foreground md:text-xl">
        {valor}
      </p>
    </Card>
  );
}

export function Ficha({ a, db, history, group, editar, aulas }) {
  const [aba, setAba] = useState("resumo");
  const recent = history.filter((x) => days(db.hoje, x.dia) < 30).length;
  const historico = db.regras.includes(4);
  return (
    <div className="grid gap-4">
      <Card className="gap-4 p-4 md:p-6">
        <div className="flex items-center gap-4">
          <Avatar {...a} className="size-16 text-xl" />
          <div className="min-w-0 flex-1">
            <h1 className="truncate">{a.nome}</h1>
            <p className="text-sm text-muted-foreground">
              {a.turmas.map(group).join(" · ")}
            </p>
          </div>
          {db.regras.includes(1) && (
            <Button variant="outline" onClick={editar}>
              Editar
            </Button>
          )}
        </div>
        <Faixa a={a} grande />
      </Card>
      <GlassTabs
        aria-label="Seções da ficha"
        size="lg"
        value={aba}
        onValueChange={setAba}
        className="w-full [&_[role=radio]]:h-11 [&_[role=radio]]:flex-1"
        options={[
          { value: "resumo", label: "Resumo" },
          { value: "graduacao", label: "Graduação" },
          ...(historico ? [{ value: "aulas", label: "Aulas" }] : []),
        ]}
      />
      <div className="grid gap-4">
        {aba === "resumo" && (
        <div className="grid gap-4">
          {historico ? (
            <>
              <div className="grid grid-cols-3 gap-2 md:gap-3">
                <Indicador titulo="Na graduação" valor={a.total} />
                <Indicador titulo="Últimos 30 dias" valor={recent} />
                <Indicador
                  titulo="Último treino"
                  valor={history.length ? br(history[0].dia) : "—"}
                />
              </div>
              <Card className="gap-3 p-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="font-medium text-foreground">Meta para avaliação</p>
                  <span className="text-sm text-muted-foreground">
                    {a.meta ? a.total + " / " + a.meta + " aulas" : "A definir"}
                  </span>
                </div>
                {a.meta && (
                  <div
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={a.meta}
                    aria-valuenow={Math.min(a.total, a.meta)}
                    className="h-2 overflow-hidden rounded-full bg-muted"
                  >
                    <div
                      className="h-full rounded-full bg-primary"
                      style={{
                        width: Math.min(100, (a.total / a.meta) * 100) + "%",
                      }}
                    />
                  </div>
                )}
                <p className="text-sm text-muted-foreground">
                  {!a.meta
                    ? "A meta pode ser definida na edição do aluno."
                    : a.total >= a.meta
                      ? "Meta alcançada. A graduação depende da avaliação do professor."
                      : "Faltam " + (a.meta - a.total) + " aulas para a meta."}
                </p>
              </Card>
            </>
          ) : (
            <Card className="p-4 text-sm text-muted-foreground">
              Sem acesso às estatísticas de frequência.
            </Card>
          )}
        </div>
        )}
        {aba === "graduacao" && (
          <Card className="gap-0 overflow-hidden py-0">
            {a.historico.map((h, i) => (
              <div
                key={i}
                className="flex min-h-14 flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b px-4 py-3 last:border-b-0"
              >
                <Faixa a={h} />
                <span className="text-xs text-muted-foreground">
                  {br(h.desde)}
                  {i === 0 && (
                    <span className="ml-2 inline-block align-middle">
                      <GlassBadge>Atual</GlassBadge>
                    </span>
                  )}
                </span>
              </div>
            ))}
          </Card>
        )}
        {aba === "aulas" && historico && (
          <Card className="gap-0 overflow-hidden py-0">{aulas}</Card>
        )}
      </div>
    </div>
  );
}

export function Alertas({ db, go }) {
  const [limit, change] = useState(
    Number(localStorage.getItem("gb-limite")) || 14,
  );
  const last = new Map();
  for (const a of db.aulas)
    for (const id of a.ids) if (!last.has(id)) last.set(id, a.dia);
  const rows = db.alunos
    .filter((a) => a.ativo)
    .map((a) => ({
      ...a,
      d: last.has(a.id) ? days(db.hoje, last.get(a.id)) : null,
    }))
    .filter((a) => a.d === null || a.d >= limit)
    .sort((a, b) => (b.d ?? -1) - (a.d ?? -1));
  return (
    <Card className="mt-4 gap-0 overflow-hidden py-0">
      <div className="flex items-center justify-between gap-3 p-4">
        <h2 className="flex items-center gap-2">
          <Bell className="size-4 text-muted-foreground" />
          Acompanhar frequência
        </h2>
        <Escolha
          label="Dias de ausência"
          className="w-28"
          value={limit}
          onChange={(v) => {
            change(+v);
            localStorage.setItem("gb-limite", v);
          }}
          options={[3, 7, 14, 21, 30, 60].map((n) => ({
            value: n,
            label: n + "+ dias",
          }))}
        />
      </div>
      <p className="px-4 pb-3 text-sm text-muted-foreground">
        {rows.length} alunos ativos sem treino no período ou sem nenhuma
        presença registrada.
      </p>
      {rows.map((a) => (
        <button
          key={a.id}
          className="flex min-h-16 w-full items-center gap-3 border-t px-4 py-2 text-left transition-colors hover:bg-accent"
          onClick={() => go(2, undefined, a.id)}
        >
          <Avatar {...a} />
          <b className="min-w-0 flex-1 truncate font-medium">{a.nome}</b>
          <Badge variant="secondary">
            {a.d === null ? "Sem registros" : a.d + " dias"}
          </Badge>
          <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
        </button>
      ))}
    </Card>
  );
}

export function Exportar({ db, filter, dia }) {
  const [aberto, setAberto] = useState(false);
  const [start, setStart] = useState(
      dia || iso(new Date(+dt(db.hoje) - 29 * 86400000)),
    ),
    [end, setEnd] = useState(dia || db.hoje);
  const url = new URLSearchParams({ inicio: start, fim: end, turma: filter });
  const [erro, msg] = useState("");
  async function baixar(tipo) {
    try {
      const r = await fetch("/api/relatorio/" + tipo + "/?" + url);
      if (!r.ok)
        throw Error(
          "Confira o intervalo e sua permissão para consultar o histórico.",
        );
      const a = document.createElement("a");
      a.href = URL.createObjectURL(await r.blob());
      a.download = "Frequencia-" + start + "-" + end + "." + tipo;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      msg("");
    } catch (e) {
      msg(e.message);
    }
  }
  const invalido = !start || !end || end < start;
  return (
    <>
      <Button variant="outline" onClick={() => setAberto(true)}>
        <Download />
        Exportar relatório
      </Button>
      <ResponsiveModal
        open={aberto}
        onOpenChange={setAberto}
        title="Exportar relatório"
        description={
          (db.turmas.find((t) => t.id === +filter)?.nome || "Todas as turmas") +
          " · Aulas e presenças por aluno"
        }
        footer={
          <>
            {["pdf", "xlsx"].map((k, i) => (
              <Button
                key={k}
                variant={i ? "outline" : "default"}
                className="w-full sm:w-auto"
                disabled={invalido}
                onClick={() => baixar(k)}
              >
                {i ? <FileSpreadsheet /> : <FileText />}
                {i ? "Excel" : "PDF"}
              </Button>
            ))}
          </>
        }
      >
        <div className="grid gap-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="grid min-w-0 gap-2">
              <Label htmlFor="exp-de">De</Label>
              <Input
                id="exp-de"
                type="date"
                value={start}
                onChange={(e) => setStart(e.target.value)}
              />
            </div>
            <div className="grid min-w-0 gap-2">
              <Label htmlFor="exp-ate">Até</Label>
              <Input
                id="exp-ate"
                type="date"
                value={end}
                onChange={(e) => setEnd(e.target.value)}
              />
            </div>
          </div>
          {end < start && (
            <p className="text-sm text-muted-foreground">
              Confira as datas do relatório.
            </p>
          )}
          {erro && (
            <p role="alert" className="text-sm font-medium text-primary">
              {erro}
            </p>
          )}
        </div>
      </ResponsiveModal>
    </>
  );
}

export function Calendario({ db, go, load, group }) {
  const desktop = useDesktop();
  const [dia, pick] = useState(db.hoje),
    [aberto, setAberto] = useState(false),
    [turma, setTurma] = useState(String(db.turmas[0]?.id ?? "")),
    [hora, setHora] = useState("19:00"),
    [error, msg] = useState(""),
    [busy, lock] = useState(false);
  const first = dt(dia.slice(0, 7) + "-01");
  const shift = (n) =>
    iso(
      new Date(
        Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + n, 1, 12),
      ),
    );
  const count = days(shift(1), iso(first));
  const agenda = [
    ...db.aulas,
    ...db.agenda.filter(
      (s) =>
        !db.aulas.some(
          (a) => a.dia === s.dia && a.hora === s.hora && a.turma === s.turma,
        ),
    ),
  ];
  const rows = agenda
    .filter((a) => a.dia === dia)
    .sort((a, b) => a.hora.localeCompare(b.hora));
  async function change(d) {
    lock(true);
    msg("");
    try {
      await agendar(d);
      await load();
    } catch (e) {
      msg(e.message);
    } finally {
      lock(false);
    }
  }
  const painel = (
    <div className="grid gap-4">
      {rows.length ? (
        <ul className="grid gap-2">
          {rows.map((a) => (
            <li
              key={a.turma + a.hora}
              className="flex min-h-16 items-center gap-3 rounded-lg border p-3"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium text-foreground">
                  {a.hora} · {group(a.turma)}
                </p>
                <p className="text-xs text-muted-foreground">
                  {a.ids ? a.ids.length + " presentes" : "Agendada"}
                </p>
              </div>
              {dia <= db.hoje && (a.ids || db.regras.includes(3)) && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setAberto(false);
                    go(1, { turma: a.turma, dia, hora: a.hora });
                  }}
                >
                  {a.ids ? "Abrir" : "Chamada"}
                </Button>
              )}
              {!a.ids && db.regras.includes(2) && (
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Cancelar agendamento"
                  disabled={busy}
                  onClick={async () =>
                    (await confirmar({
                      titulo: "Cancelar aula agendada?",
                      mensagem: "O agendamento desta aula será removido.",
                      confirmar: "Cancelar aula",
                      cancelar: "Manter",
                      tom: "perigo",
                    })) && change({ ...a, cancelar: 1 })
                  }
                >
                  <Trash2 />
                </Button>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">Nenhuma aula neste dia.</p>
      )}
      {db.regras.includes(2) && db.turmas.length > 0 && dia >= db.hoje && (
        <form
          className="grid gap-3 border-t pt-4"
          onSubmit={(e) => {
            e.preventDefault();
            change({ turma, hora, dia });
          }}
        >
          <div className="grid gap-2">
            <Label>Turma</Label>
            <Escolha
              label="Turma"
              value={turma}
              onChange={setTurma}
              options={db.turmas.map((t) => ({ value: t.id, label: t.nome }))}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="ag-hora">Horário</Label>
            <Input
              id="ag-hora"
              type="time"
              value={hora}
              required
              onChange={(e) => setHora(e.target.value)}
            />
          </div>
          <Button disabled={busy}>
            <CalendarPlus />
            Agendar aula
          </Button>
        </form>
      )}
      {error && (
        <p role="alert" className="text-sm font-medium text-primary">
          {error}
        </p>
      )}
    </div>
  );
  return (
    <>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h1>Calendário</h1>
        <Button variant="ghost" onClick={() => pick(db.hoje)}>
          Ir para hoje
        </Button>
      </div>
      <div className="grid items-start gap-4 lg:grid-cols-[1.2fr_1fr]">
        <Card className="gap-4 p-3 md:p-6">
          <div className="flex items-center justify-between">
            <Button
              variant="ghost"
              size="icon"
              aria-label="Mês anterior"
              onClick={() => pick(shift(-1))}
            >
              <ChevronLeft />
            </Button>
            <h2 className="first-letter:uppercase">
              {first.toLocaleDateString("pt-BR", {
                month: "long",
                year: "numeric",
                timeZone: "UTC",
              })}
            </h2>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Próximo mês"
              onClick={() => pick(shift(1))}
            >
              <ChevronRight />
            </Button>
          </div>
          <div className="grid grid-cols-7 gap-0.5">
            {["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"].map((s) => (
              <span
                key={s}
                className="pb-1 text-center text-xs text-muted-foreground"
              >
                {s}
              </span>
            ))}
            {Array.from({ length: first.getUTCDay() }, (_, i) => (
              <i key={"b" + i} />
            ))}
            {Array.from({ length: count }, (_, i) => {
              const d = iso(new Date(+first + i * 86400000)),
                n = agenda.filter((a) => a.dia === d).length;
              return (
                <button
                  key={d}
                  aria-label={br(d) + " · " + n + (n === 1 ? " aula" : " aulas")}
                  aria-pressed={dia === d}
                  className={cn(
                    "relative grid h-12 place-items-center rounded-lg text-sm font-medium transition-colors hover:bg-accent",
                    d === db.hoje && "ring-1 ring-inset ring-foreground/40",
                    dia === d &&
                      "bg-primary text-primary-foreground hover:bg-primary",
                  )}
                  onClick={() => {
                    pick(d);
                    msg("");
                    setAberto(true);
                  }}
                >
                  {i + 1}
                  {n > 0 && (
                    <i className="absolute bottom-1.5 size-1 rounded-full bg-current" />
                  )}
                </button>
              );
            })}
          </div>
          <p className="text-xs text-muted-foreground">
            • Dias com aulas agendadas ou registradas
          </p>
        </Card>
        {desktop && (
          <Card className="gap-4 p-4 md:p-6">
            <div className="flex items-baseline justify-between">
              <h2>{br(dia)}</h2>
              <p className="text-sm text-muted-foreground">
                {rows.length} {rows.length === 1 ? "aula" : "aulas"}
              </p>
            </div>
            {painel}
          </Card>
        )}
      </div>
      {!desktop && (
        <ResponsiveModal
          open={aberto}
          onOpenChange={setAberto}
          title={br(dia)}
          description={rows.length + (rows.length === 1 ? " aula" : " aulas")}
        >
          {painel}
        </ResponsiveModal>
      )}
    </>
  );
}
