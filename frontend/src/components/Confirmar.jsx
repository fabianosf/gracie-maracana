import React from "react";
import {
  GlassDialog,
  GlassDialogClose,
  GlassDialogContent,
  GlassDialogDescription,
  GlassDialogFooter,
  GlassDialogTitle,
} from "@/components/liquid-glass/glass-dialog";
import { ResponsiveModal } from "@/components/responsive-modal";
import { Button } from "@/components/ui/button";

let abrir = null;

// Substitui window.confirm: devolve uma Promise<boolean>.
export function confirmar(opcoes) {
  const o = typeof opcoes === "string" ? { mensagem: opcoes } : opcoes;
  if (!abrir) return Promise.resolve(window.confirm(o.mensagem));
  return new Promise((resolve) => abrir({ ...o, resolve }));
}

// Dentro de um modal ou gaveta do Radix/vaul a página fica inerte e o vidro não recebe toques:
// nesse caso a confirmação usa o modal shadcn, que empilha corretamente.
const modalAberto = () =>
  !!document.querySelector(
    '[data-slot="dialog-content"], [data-slot="drawer-content"]',
  );

export function ConfirmHost() {
  const [item, setItem] = React.useState(null);
  const atual = React.useRef(null);
  const ultimo = React.useRef({});

  React.useEffect(() => {
    abrir = (o) => {
      atual.current?.resolve(false);
      atual.current = o = { ...o, aninhado: modalAberto() };
      ultimo.current = o;
      setItem(o);
    };
    return () => {
      abrir = null;
    };
  }, []);

  function fechar(ok) {
    atual.current?.resolve(ok);
    atual.current = null;
    setItem(null);
  }

  const o = item ?? ultimo.current;
  return (
    <>
      <GlassDialog
        alert
        open={!!item && !item.aninhado}
        onOpenChange={(aberto, detalhes) => {
          if (!aberto) fechar(detalhes?.returnValue === "confirm");
        }}
      >
        <GlassDialogContent>
          <GlassDialogTitle>{o.titulo || "Confirmar"}</GlassDialogTitle>
          <GlassDialogDescription>{o.mensagem}</GlassDialogDescription>
          <GlassDialogFooter>
            <GlassDialogClose>{o.cancelar || "Cancelar"}</GlassDialogClose>
            <GlassDialogClose
              variant={o.tom === "perigo" ? "destructive" : "solid"}
              value="confirm"
            >
              {o.confirmar || "Confirmar"}
            </GlassDialogClose>
          </GlassDialogFooter>
        </GlassDialogContent>
      </GlassDialog>
      <ResponsiveModal
        open={!!item && !!item.aninhado}
        onOpenChange={(aberto) => !aberto && fechar(false)}
        title={o.titulo || "Confirmar"}
        description={o.mensagem}
        className="sm:max-w-sm"
        footer={
          <>
            <Button
              type="button"
              variant={o.tom === "perigo" ? "destructive" : "default"}
              className="w-full sm:w-auto"
              onClick={() => fechar(true)}
            >
              {o.confirmar || "Confirmar"}
            </Button>
            <Button
              type="button"
              variant="outline"
              className="w-full sm:w-auto"
              onClick={() => fechar(false)}
            >
              {o.cancelar || "Cancelar"}
            </Button>
          </>
        }
      >
        <span className="sr-only">{o.mensagem}</span>
      </ResponsiveModal>
    </>
  );
}
