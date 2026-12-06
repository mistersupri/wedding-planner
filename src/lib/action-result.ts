import { z } from "zod";

export type ActionState = {
  ok?: boolean;
  message?: string;
  fieldErrors?: Record<string, string[] | undefined>;
};

export const initialState: ActionState = {};

export function fromZod(error: z.ZodError): ActionState {
  return { ok: false, message: "Periksa kembali isian yang ditandai.", fieldErrors: z.flattenError(error).fieldErrors as ActionState["fieldErrors"] };
}

/** FormData to a plain object; empty strings become undefined so optional fields stay optional. */
export function formToObject(fd: FormData) {
  const out: Record<string, string | undefined> = {};
  for (const [k, v] of fd.entries()) {
    if (typeof v !== "string") continue;
    const t = v.trim();
    out[k] = t === "" ? undefined : t;
  }
  return out;
}
