import "server-only";
import { revalidatePath } from "next/cache";
import { ForbiddenReference } from "@/server/services/ownership";
import type { ActionState } from "@/lib/action-result";

export function refreshWorkspace() {
  // Workspace pages are always rendered per request; this clears the client
  // router cache so both partners see fresh data on their next navigation.
  revalidatePath("/", "layout");
}

export async function guarded(fn: () => Promise<ActionState>): Promise<ActionState> {
  try {
    return await fn();
  } catch (e) {
    if (e instanceof ForbiddenReference) return { ok: false, message: "Data yang dipilih tidak ditemukan di workspace ini." };
    if (e && typeof e === "object" && "digest" in e) throw e; // redirect/notFound
    console.error(e);
    return { ok: false, message: "Gagal menyimpan. Coba lagi sebentar lagi." };
  }
}
