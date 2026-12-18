import React, { useState } from "react";
import { ArrowRight, Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BotaoPrincipal } from "@/components/botao-principal";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { login } from "../services/api";

export default function Login({ done }) {
  const [error, set] = useState(""),
    [busy, lock] = useState(false),
    [visible, toggle] = useState(false);
  async function submit(e) {
    e.preventDefault();
    lock(true);
    try {
      await login(e.currentTarget);
      await done();
    } catch (err) {
      set(err.message);
    } finally {
      lock(false);
    }
  }
  return (
    <main className="flex min-h-dvh items-center justify-center bg-background p-4 md:p-6">
      <Card className="w-full max-w-md gap-0 overflow-hidden py-0">
        <div className="relative isolate flex flex-col items-center gap-2 bg-zinc-950 bg-[url('/rio.svg')] bg-cover bg-[position:68%_bottom] bg-no-repeat px-6 pt-8 pb-10 text-center text-white">
          <div
            aria-hidden="true"
            className="absolute inset-0 -z-10 bg-gradient-to-b from-zinc-950/70 via-zinc-950/30 to-transparent"
          />
          <img
            src="/logo.webp"
            alt="Gracie Barra Maracanã"
            className="size-20 object-contain"
          />
          <h1 className="text-2xl font-semibold tracking-tight">
            Gracie Barra Maracanã
          </h1>
          <p className="text-xs font-medium tracking-widest text-white/75">
            JIU-JÍTSU • RIO DE JANEIRO
          </p>
        </div>
        <form onSubmit={submit} className="grid gap-4 p-6">
          <div className="grid gap-1">
            <p className="text-xs font-medium tracking-widest text-muted-foreground">
              PORTAL DA EQUIPE
            </p>
            <h2 className="text-xl">Boas-vindas</h2>
            <p className="text-sm text-muted-foreground">
              Entre para acompanhar suas turmas.
            </p>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="login-usuario">Usuário</Label>
            <Input
              id="login-usuario"
              name="username"
              autoComplete="username"
              autoCapitalize="none"
              placeholder="Seu nome de usuário"
              required
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="login-senha">Senha</Label>
            <div className="relative">
              <Input
                id="login-senha"
                name="password"
                type={visible ? "text" : "password"}
                autoComplete="current-password"
                placeholder="Digite sua senha"
                className="pr-12"
                required
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={visible ? "Ocultar senha" : "Mostrar senha"}
                onClick={() => toggle(!visible)}
                className="absolute top-0 right-0 text-muted-foreground"
              >
                {visible ? <EyeOff /> : <Eye />}
              </Button>
            </div>
          </div>
          {error && (
            <p role="alert" className="text-sm font-medium text-primary">
              {error}
            </p>
          )}
          <BotaoPrincipal
            type="submit"
            disabled={busy}
            className="w-full"
            icon={<ArrowRight />}
          >
            {busy ? "Entrando…" : "Entrar"}
          </BotaoPrincipal>
        </form>
      </Card>
    </main>
  );
}
