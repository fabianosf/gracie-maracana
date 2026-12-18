import React from "react";
import { GlassToaster } from "@/components/liquid-glass/glass-toast";
import { useDesktop } from "@/components/responsive-modal";

// Os avisos ficam logo abaixo do cabeçalho (56 px no celular, 64 px no desktop).
export function Avisos() {
  const desktop = useDesktop();
  return <GlassToaster align="center" title="Avisos" offset={desktop ? 72 : 64} />;
}
