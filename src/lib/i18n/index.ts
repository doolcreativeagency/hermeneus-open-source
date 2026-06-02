import { es } from "@/lib/i18n/es";

export const t = es;

export function translateSessionStatus(status: string) {
  const key = status as keyof typeof es.admin.sessionStatus;
  return es.admin.sessionStatus[key] ?? status;
}

export function translateEndReason(reason: string | null) {
  if (!reason) return es.common.none;
  const key = reason as keyof typeof es.admin.endReason;
  return es.admin.endReason[key] ?? reason;
}
