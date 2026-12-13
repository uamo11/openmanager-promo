import React from "react";
import { BackupFallback } from "./Backup";
import { DeadManFallback } from "./DeadMan";
import { ImguiFallback } from "./Imgui";
import { ProtectedRunFallback } from "./ProtectedRun";
import { VaultFallback } from "./Vault";

export const FALLBACKS = {
  deadman: DeadManFallback,
  prun: ProtectedRunFallback,
  imgui: ImguiFallback,
  backup: BackupFallback,
  vault: VaultFallback,
} satisfies Record<string, React.FC<{ seconds: number }>>;

export type FallbackId = keyof typeof FALLBACKS;
