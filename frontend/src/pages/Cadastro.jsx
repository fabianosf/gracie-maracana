import { atualizarRetrato } from "./Recursos";
import React, { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ResponsiveModal } from "@/components/responsive-modal";
import { cadastrar } from "../services/api";

const NOVA = "nova";
const faixas = [
  "Branca",
  "Cinza",
  "Amarela",
  "Laranja",
  "Verde",
  "Azul",
  "Roxa",
  "Marrom",
  "Preta",
];

function Campo({ id, label, children }) {
  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>{label}</Label>
      {children}
    </div>
  );
}

function Marcar({ className = "", ...props }) {
  return (
    <label
      className={
        "flex min-h-11 cursor-pointer items-center gap-3 text-sm " + className
      }
    >
      <input
        type="checkbox"
        className="size-5 shrink-0 accent-primary"
        {...props.input}
      />
      {props.children}
    </label>
  );
}

export default function Cadastro({ db, tipo, registro, fechar, atualizar }) {
  const dataManual = useRef(false);
  function atualizarInicio(e) {
    if (!registro || dataManual.current) return;
    const fields = e.target.form.elements;
    const mudou =
      fields.faixa.value.trim() !== registro.faixa ||
      Number(fields.graus.value) !== registro.graus;
    fields.desde.value = mudou ? db.hoje : registro.desde;
  }
  const [erro, aviso] = useState("");
  const [busy, lock] = useState(false);
  const aluno = tipo === "alunos";
  const [id, selecionar] = useState(
    tipo === "turmas" && registro?.id ? String(registro.id) : NOVA,
  );
  const obj = aluno ? registro : db.turmas.find((t) => t.id === Number(id));
  async function salvar(event) {
    event.preventDefault();
    lock(true);
    try {
      await cadastrar(tipo, event.currentTarget);
      if (aluno && registro) atualizarRetrato(registro.id);
      await atualizar();
    } catch (e) {
      aviso(e.message);
      lock(false);
    }
  }
  return (
    <ResponsiveModal
      open
      onOpenChange={(o) => {
        if (!o && !busy) fechar();
      }}
      dismissible={!busy}
      title={aluno ? (obj ? "Editar aluno" : "Novo aluno") : "Gerenciar turmas"}
      footer={
        <div className="flex w-full flex-col-reverse gap-2 md:flex-row md:justify-end">
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            onClick={fechar}
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            form="cadastro-form"
            disabled={busy || (aluno && !db.turmas.length)}
          >
            Salvar
          </Button>
        </div>
      }
    >
      <form id="cadastro-form" onSubmit={salvar} className="grid gap-4">
        {!aluno && (
          <Campo id="cadastro-turma" label="Turma">
            <Select value={id} onValueChange={selecionar}>
              <SelectTrigger id="cadastro-turma" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NOVA}>Criar nova turma</SelectItem>
                {db.turmas.map((t) => (
                  <SelectItem key={t.id} value={String(t.id)}>
                    {t.nome}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Campo>
        )}
        {obj && <input type="hidden" name="id" value={obj.id} />}
        <Campo id="cadastro-nome" label="Nome">
          <Input
            id="cadastro-nome"
            key={obj?.id || 0}
            required
            name="nome"
            maxLength={aluno ? 100 : 90}
            defaultValue={obj?.nome}
          />
        </Campo>
        {aluno && (
          <>
            <Campo id="cadastro-foto" label="Foto do aluno">
              <Input
                id="cadastro-foto"
                type="file"
                name="foto"
                accept="image/png,image/jpeg,image/webp"
                className="h-auto py-2"
              />
            </Campo>
            {obj?.foto && (
              <Marcar input={{ name: "remover" }}>Remover foto atual</Marcar>
            )}
            <fieldset className="grid gap-1">
              <legend className="mb-1 text-sm font-medium">Turmas</legend>
              {!db.turmas.length && (
                <p className="text-sm text-muted-foreground">
                  Crie uma turma primeiro.
                </p>
              )}
              {db.turmas.map((t) => (
                <Marcar
                  key={t.id}
                  input={{
                    name: "turmas",
                    value: t.id,
                    defaultChecked: obj?.turmas.includes(t.id),
                  }}
                >
                  {t.nome}
                </Marcar>
              ))}
            </fieldset>
            <datalist id="faixas">
              {faixas.map((f) => (
                <option key={f}>{f}</option>
              ))}
            </datalist>
            <div className="grid grid-cols-2 gap-3">
              <Campo id="cadastro-faixa" label="Faixa">
                <Input
                  id="cadastro-faixa"
                  required
                  name="faixa"
                  onChange={atualizarInicio}
                  list="faixas"
                  maxLength="30"
                  defaultValue={obj?.faixa || "Branca"}
                />
              </Campo>
              <Campo id="cadastro-graus" label="Graus">
                <Input
                  id="cadastro-graus"
                  required
                  name="graus"
                  onChange={atualizarInicio}
                  type="number"
                  min="0"
                  defaultValue={obj?.graus ?? 0}
                />
              </Campo>
            </div>
            <Campo id="cadastro-desde" label="Início da graduação">
              <Input
                id="cadastro-desde"
                required
                type="date"
                max={db.hoje}
                name="desde"
                onChange={() => {
                  dataManual.current = true;
                }}
                defaultValue={obj?.desde || db.hoje}
              />
            </Campo>
            {obj && (
              <p className="text-sm text-muted-foreground">
                Ao mudar a faixa ou os graus, informe a data da nova graduação.
                O registro anterior será preservado.
              </p>
            )}
            <Campo
              id="cadastro-meta"
              label="Meta de aulas para avaliação (opcional)"
            >
              <Input
                id="cadastro-meta"
                type="number"
                min="1"
                name="meta"
                defaultValue={obj?.meta ?? ""}
                placeholder="Definida pelo professor"
              />
            </Campo>
            <Marcar input={{ name: "ativo", defaultChecked: obj?.ativo ?? true }}>
              Aluno ativo
            </Marcar>
          </>
        )}
        {erro && (
          <p role="alert" className="text-sm font-medium text-primary">
            {erro}
          </p>
        )}
      </form>
    </ResponsiveModal>
  );
}
