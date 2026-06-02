const ATHENS_TZ = "Europe/Athens";

export function formatAthensDateTime(value: Date | string | null | undefined) {
  if (!value) {
    return "—";
  }

  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return new Intl.DateTimeFormat("es-GR", {
    timeZone: ATHENS_TZ,
    dateStyle: "short",
    timeStyle: "medium",
  }).format(date);
}

export function toAthensIso(value: Date | string | null | undefined) {
  if (!value) {
    return null;
  }

  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return formatAthensDateTime(date);
}
