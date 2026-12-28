import React from "react";
import { BackupFallback } from "./Backup";
import { DeadManFallback } from "./DeadMan";
import { GkiMemoryFallback } from "./GkiMemory";
import { ImguiFallback } from "./Imgui";
import { McpServerFallback } from "./McpServer";
import { PluginStoreFallback } from "./PluginStore";
import { ProtectedRunFallback } from "./ProtectedRun";
import { makeThemeFallback, ThemeCycleFallback } from "./ThemeShowcase";
import { TranslateModeFallback } from "./TranslateMode";
import { VaultFallback } from "./Vault";

export const FALLBACKS = {
  deadman: DeadManFallback,
  prun: ProtectedRunFallback,
  imgui: ImguiFallback,
  backup: BackupFallback,
  vault: VaultFallback,
  mcp: McpServerFallback,
  gki_mem: GkiMemoryFallback,
  translate: TranslateModeFallback,
  plugins: PluginStoreFallback,
  theme_cycle: ThemeCycleFallback,
  theme_light: makeThemeFallback("light"),
  theme_amoled: makeThemeFallback("amoled"),
  theme_emerald: makeThemeFallback("emerald"),
  theme_amber: makeThemeFallback("amber"),
  theme_purple: makeThemeFallback("purple"),
} satisfies Record<string, React.FC<{ seconds: number }>>;

export type FallbackId = keyof typeof FALLBACKS;
