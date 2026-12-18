import React from "react";
import { GlassButton } from "@/components/liquid-glass";
import { cn } from "@/lib/utils";

// A ação principal da tela: vidro tingido com a cor de destaque (48 px de altura).
export function BotaoPrincipal({ className, ...props }) {
  return (
    <GlassButton
      material="tinted"
      size="lg"
      className={cn("bg-primary text-primary-foreground", className)}
      {...props}
    />
  );
}
