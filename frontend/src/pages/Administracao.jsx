import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ChevronRight,
  LockKeyhole,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { Avatar } from "./Recursos";
import { acessos } from "../services/api";
import { BotaoPrincipal } from "@/components/botao-principal";
import { Escolha } from "@/components/escolha";
import { ResponsiveModal } from "@/components/responsive-modal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

const permissoes = [
  "Consultar alunos e turmas",
  "Cadastrar e editar alunos",
  "Gerenciar turmas e agenda",
  "Fazer chamada",
  "Ver histórico e relatórios",
  "Corrigir chamadas de outros professores",
  "Administrar acessos",
];
const TODAS = permissoes.map((_, i) => i);
const norm = (s) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

function Erro({ children }) {
  return children ? (
    <p role="alert" className="text-sm font-medium text-primary">
      {children}
    </p>
  ) : null;
}

function Campo({ id, rotulo, children }) {
  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>{rotulo}</Label>
      {children}
    </div>
  );
}

function FormUsuario({ grupos, registro, aberto, fechar, salvar }) {
  const novo = !registro;
  const [f, setF] = useState({
    nome: registro?.nome ?? "",
    login: registro?.login ?? "",
    perfil: registro?.perfil ? String(registro.perfil) : "",
    ativo: registro?.ativo ?? true,
    senha: "",
    confirma: "",
  });
  const [erro, setErro] = useState("");
  const [busy, setBusy] = useState(false);
  const muda = (k) => (e) => setF({ ...f, [k]: e.target.value });
  async function enviar(e) {
    e.preventDefault();
    setErro("");
    if (!f.perfil) return setErro("Selecione um grupo de acesso.");
    if ((novo || f.senha) && f.senha !== f.confirma)
      return setErro("A senha e a confirmação precisam ser iguais.");
    setBusy(true);
    try {
      await salvar({
        tipo: "usuario",
        id: registro?.id,
        nome: f.nome,
        login: f.login,
        perfil: +f.perfil,
        ativo: f.ativo,
        senha: f.senha,
      });
    } catch (x) {
      setErro(x.message);
      setBusy(false);
    }
  }
  return (
    <ResponsiveModal
      open={aberto}
      onOpenChange={(o) => !o && !busy && fechar()}
      title={novo ? "Novo usuário" : "Editar usuário"}
      description={
        novo
          ? "Informe os dados de acesso e o grupo."
          : "Deixe a senha em branco para mantê-la."
      }
      footer={
        <>
          <Button type="submit" form="form-usuario" disabled={busy}>
            {busy ? "Salvando…" : "Salvar"}
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            onClick={fechar}
          >
            Cancelar
          </Button>
        </>
      }
    >
      <form id="form-usuario" onSubmit={enviar} className="grid gap-4">
        <Campo id="u-nome" rotulo="Nome">
          <Input
            id="u-nome"
            required
            maxLength={150}
            autoComplete="off"
            value={f.nome}
            onChange={muda("nome")}
          />
        </Campo>
        <Campo id="u-login" rotulo="Usuário">
          <Input
            id="u-login"
            required
            maxLength={150}
            autoComplete="off"
            autoCapitalize="none"
            value={f.login}
            onChange={muda("login")}
          />
        </Campo>
        <Campo id="u-grupo" rotulo="Grupo de acesso">
          <Escolha
            id="u-grupo"
            label="Grupo de acesso"
            placeholder="Selecione um grupo"
            value={f.perfil}
            onChange={(v) => setF({ ...f, perfil: v })}
            options={grupos.map((g) => ({ value: g.id, label: g.nome }))}
          />
        </Campo>
        <Campo id="u-senha" rotulo={novo ? "Senha" : "Nova senha"}>
          <Input
            id="u-senha"
            type="password"
            autoComplete="new-password"
            required={novo}
            value={f.senha}
            onChange={muda("senha")}
          />
        </Campo>
        <Campo id="u-confirma" rotulo="Confirmar senha">
          <Input
            id="u-confirma"
            type="password"
            autoComplete="new-password"
            required={novo || !!f.senha}
            value={f.confirma}
            onChange={muda("confirma")}
          />
        </Campo>
        <div className="flex min-h-11 items-center justify-between gap-3 rounded-lg border px-3">
          <div>
            <Label htmlFor="u-ativo">Usuário ativo</Label>
            <p className="text-xs text-muted-foreground">
              Desativar encerra as sessões abertas.
            </p>
          </div>
          <Switch
            id="u-ativo"
            checked={f.ativo}
            onCheckedChange={(v) => setF({ ...f, ativo: v })}
          />
        </div>
        <Erro>{erro}</Erro>
      </form>
    </ResponsiveModal>
  );
}

function FormGrupo({ registro, aberto, fechar, salvar }) {
  const [nome, setNome] = useState(registro?.nome ?? "");
  const [regras, setRegras] = useState(registro?.regras ?? [0]);
  const [erro, setErro] = useState("");
  const [busy, setBusy] = useState(false);
  const admin = regras.includes(6);
  function alternar(i, marcado) {
    let r = new Set(regras);
    if (marcado) {
      r.add(i);
      if (i === 5) r.add(3);
      if (i === 6) r = new Set(TODAS);
    } else {
      r.delete(i);
      if (i === 3) r.delete(5);
    }
    setRegras([...r].sort());
  }
  async function enviar(e) {
    e.preventDefault();
    setErro("");
    setBusy(true);
    try {
      await salvar({ tipo: "grupo", id: registro?.id, nome, regras });
    } catch (x) {
      setErro(x.message);
      setBusy(false);
    }
  }
  return (
    <ResponsiveModal
      open={aberto}
      onOpenChange={(o) => !o && !busy && fechar()}
      title={registro ? "Editar grupo" : "Novo grupo"}
      description="Escolha o que este grupo pode fazer no aplicativo."
      footer={
        <>
          <Button type="submit" form="form-grupo" disabled={busy}>
            {busy ? "Salvando…" : "Salvar"}
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            onClick={fechar}
          >
            Cancelar
          </Button>
        </>
      }
    >
      <form id="form-grupo" onSubmit={enviar} className="grid gap-4">
        <Campo id="g-nome" rotulo="Nome do grupo">
          <Input
            id="g-nome"
            required
            maxLength={55}
            autoComplete="off"
            value={nome}
            onChange={(e) => setNome(e.target.value)}
          />
        </Campo>
        <fieldset className="grid gap-1">
          <legend className="mb-1 text-sm font-medium">Permissões</legend>
          {permissoes.map((rotulo, i) => (
            <label
              key={i}
              className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-2 text-sm font-normal hover:bg-accent"
            >
              <Checkbox
                checked={regras.includes(i)}
                disabled={i === 0 || (admin && i !== 6)}
                onCheckedChange={(v) => alternar(i, v === true)}
              />
              {rotulo}
            </label>
          ))}
        </fieldset>
        <Erro>{erro}</Erro>
      </form>
    </ResponsiveModal>
  );
}

export default function Administracao({ db, voltar }) {
  const [dados, setDados] = useState(null);
  const [erro, setErro] = useState("");
  const [aba, setAba] = useState("usuarios");
  const [q, setQ] = useState("");
  const [grupo, setGrupo] = useState("todos");
  const [status, setStatus] = useState("todos");
  const [modal, setModal] = useState(null);
  const [carregando, setCarregando] = useState(false);

  async function carregar() {
    setCarregando(true);
    try {
      setDados(await acessos());
      setErro("");
    } catch (e) {
      setErro(e.message);
    } finally {
      setCarregando(false);
    }
  }
  useEffect(() => {
    carregar();
  }, []);

  async function salvar(payload) {
    setDados(await acessos(payload));
    setModal(null);
  }

  const grupos = dados?.grupos ?? [];
  const usuarios = dados?.usuarios ?? [];
  const nomeGrupo = (u) =>
    grupos.find((g) => g.id === u.perfil)?.nome ?? u.legado;
  const filtrados = useMemo(
    () =>
      usuarios.filter(
        (u) =>
          (!q ||
            norm(u.nome).includes(norm(q.trim())) ||
            norm(u.login).includes(norm(q.trim()))) &&
          (grupo === "todos" || String(u.perfil) === grupo) &&
          (status === "todos" || u.ativo === (status === "ativo")),
      ),
    [usuarios, q, grupo, status],
  );

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <header className="sticky top-0 z-20 border-b bg-background/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-4xl items-center gap-3 px-4 md:px-8">
          <Button variant="ghost" className="-ml-3" onClick={voltar}>
            <ArrowLeft />
            Voltar ao início
          </Button>
          <img
            src="/logo.webp"
            alt="Gracie Barra"
            className="ml-auto hidden size-9 rounded-full bg-white sm:block"
          />
        </div>
      </header>
      <main className="mx-auto grid max-w-4xl gap-4 px-4 pt-4 pb-12 md:px-8 md:pt-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1>Administração</h1>
          {aba === "usuarios" ? (
            <BotaoPrincipal
              icon={<Plus />}
              iconPosition="start"
              disabled={!dados}
              onClick={() => setModal({ tipo: "usuario" })}
            >
              Novo usuário
            </BotaoPrincipal>
          ) : (
            <BotaoPrincipal
              icon={<Plus />}
              iconPosition="start"
              disabled={!dados}
              onClick={() => setModal({ tipo: "grupo" })}
            >
              Novo grupo
            </BotaoPrincipal>
          )}
        </div>
        <Erro>{erro}</Erro>
        <Tabs value={aba} onValueChange={setAba} className="gap-4">
          <TabsList className="w-full sm:w-fit">
            <TabsTrigger value="usuarios" className="gap-2 px-4">
              <UserRound />
              Usuários
              <Badge variant="secondary">{usuarios.length}</Badge>
            </TabsTrigger>
            <TabsTrigger value="grupos" className="gap-2 px-4">
              <ShieldCheck />
              Grupos de acesso
              <Badge variant="secondary">{grupos.length}</Badge>
            </TabsTrigger>
          </TabsList>
          <TabsContent value="usuarios" className="grid gap-4">
            <div className="grid gap-3 sm:grid-cols-[1fr_12rem_10rem]">
              <div className="relative sm:col-span-1">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  type="search"
                  className="pl-10"
                  placeholder="Buscar por nome ou usuário"
                  aria-label="Buscar por nome ou usuário"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                />
              </div>
              <Escolha
                label="Filtrar por grupo"
                value={grupo}
                onChange={setGrupo}
                options={[
                  { value: "todos", label: "Todos os grupos" },
                  ...grupos.map((g) => ({ value: g.id, label: g.nome })),
                ]}
              />
              <Escolha
                label="Filtrar por status"
                value={status}
                onChange={setStatus}
                options={[
                  { value: "todos", label: "Todos os status" },
                  { value: "ativo", label: "Ativos" },
                  { value: "inativo", label: "Inativos" },
                ]}
              />
            </div>
            <Card className="gap-0 overflow-hidden py-0">
              {filtrados.map((u) => {
                const Linha = u.protegido ? "div" : "button";
                return (
                  <Linha
                    key={u.id}
                    {...(!u.protegido && {
                      onClick: () => setModal({ tipo: "usuario", registro: u }),
                    })}
                    className={cn(
                      "flex min-h-[4.5rem] w-full items-center gap-3 border-b px-4 py-3 text-left last:border-b-0",
                      !u.protegido && "transition-colors hover:bg-accent",
                    )}
                  >
                    <Avatar
                      nome={u.nome}
                      foto={u.foto}
                      id={u.id}
                      equipe
                      className="size-11"
                    />
                    <span className="grid min-w-0 flex-1 gap-0.5">
                      <b className="truncate font-medium">{u.nome}</b>
                      <span className="truncate text-xs text-muted-foreground">
                        @{u.login} · {nomeGrupo(u)}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        Último acesso: {u.ultimo}
                      </span>
                    </span>
                    <Badge variant={u.ativo ? "secondary" : "outline"}>
                      {u.ativo ? "Ativo" : "Inativo"}
                    </Badge>
                    {u.protegido ? (
                      <LockKeyhole
                        className="size-4 shrink-0 text-muted-foreground"
                        aria-label="Conta protegida"
                      />
                    ) : (
                      <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
                    )}
                  </Linha>
                );
              })}
              {!filtrados.length && (
                <p className="p-6 text-center text-sm text-muted-foreground">
                  {dados ? "Nenhum usuário encontrado." : "Carregando…"}
                </p>
              )}
            </Card>
            <div className="flex items-center justify-between gap-3 text-sm text-muted-foreground">
              <span>
                {filtrados.length} de {usuarios.length} usuários
              </span>
              <Button
                variant="ghost"
                disabled={carregando}
                onClick={carregar}
              >
                <RefreshCw className={carregando ? "animate-spin" : ""} />
                Atualizar lista
              </Button>
            </div>
          </TabsContent>
          <TabsContent value="grupos" className="grid gap-4">
            <Card className="gap-0 overflow-hidden py-0">
              {grupos.map((g) => {
                const Linha = g.protegido ? "div" : "button";
                return (
                  <Linha
                    key={g.id}
                    {...(!g.protegido && {
                      onClick: () => setModal({ tipo: "grupo", registro: g }),
                    })}
                    className={cn(
                      "flex min-h-[4.5rem] w-full items-center gap-3 border-b px-4 py-3 text-left last:border-b-0",
                      !g.protegido && "transition-colors hover:bg-accent",
                    )}
                  >
                    <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground">
                      <ShieldCheck className="size-5" />
                    </span>
                    <span className="grid min-w-0 flex-1 gap-0.5">
                      <b className="truncate font-medium">{g.nome}</b>
                      <span className="text-xs text-muted-foreground">
                        {g.regras.length}{" "}
                        {g.regras.length === 1 ? "permissão" : "permissões"} ·{" "}
                        {usuarios.filter((u) => u.perfil === g.id).length}{" "}
                        usuários
                      </span>
                    </span>
                    {g.protegido ? (
                      <Badge variant="outline">
                        <LockKeyhole />
                        Protegido
                      </Badge>
                    ) : (
                      <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
                    )}
                  </Linha>
                );
              })}
              {!grupos.length && (
                <p className="p-6 text-center text-sm text-muted-foreground">
                  {dados ? "Nenhum grupo cadastrado." : "Carregando…"}
                </p>
              )}
            </Card>
          </TabsContent>
        </Tabs>
      </main>
      {modal?.tipo === "usuario" && (
        <FormUsuario
          aberto
          grupos={grupos}
          registro={modal.registro}
          fechar={() => setModal(null)}
          salvar={salvar}
        />
      )}
      {modal?.tipo === "grupo" && (
        <FormGrupo
          aberto
          registro={modal.registro}
          fechar={() => setModal(null)}
          salvar={salvar}
        />
      )}
    </div>
  );
}
