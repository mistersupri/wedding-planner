import type { z } from "zod";

/** Lower-cased lookup that accepts a label, an enum key, or any extra alias. */
export function enumLookup<K extends string>(pairs: Record<K, string>, aliases: Record<string, K> = {}) {
  const map = new Map<string, K>();
  for (const key of Object.keys(pairs) as K[]) {
    map.set(key.toLowerCase(), key);
    map.set(pairs[key].toLowerCase(), key);
  }
  for (const [alias, key] of Object.entries(aliases)) map.set(alias.toLowerCase(), key);
  return (text: string | undefined, fallback: K): { value: K } | { error: string } => {
    if (!text) return { value: fallback };
    const hit = map.get(text.trim().toLowerCase());
    return hit ? { value: hit } : { error: `"${text}" tidak dikenal` };
  };
}

/** Accepts yyyy-mm-dd, dd/mm/yyyy and dd-mm-yyyy; anything else is passed through and rejected by the schema. */
export function normalizeDate(s: string | undefined) {
  if (!s) return undefined;
  const m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/);
  if (m) return `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
  return s;
}

export function schemaMessage(error: z.ZodError) {
  const flat = error.flatten().fieldErrors as Record<string, string[] | undefined>;
  return Object.entries(flat)
    .map(([field, msgs]) => `${field}: ${msgs?.[0] ?? "tidak valid"}`)
    .join("; ");
}

export const clip = (s: string | undefined) => (s && s.trim() ? s.trim() : undefined);
