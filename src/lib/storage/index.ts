import "server-only";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomBytes } from "node:crypto";

// Private local storage (PRD 9.1 STORAGE_DRIVER=local). Files live outside
// /public and are only reachable through the authorized download route.

function root() {
  return path.resolve(/* turbopackIgnore: true */ process.env.STORAGE_PATH ?? "./.storage");
}

function resolveKey(key: string) {
  const full = path.resolve(/* turbopackIgnore: true */ root(), key);
  if (!full.startsWith(root() + path.sep)) throw new Error("Invalid storage key");
  return full;
}

export async function putFile(weddingId: string, bytes: Buffer) {
  const key = `${weddingId}/${Date.now()}-${randomBytes(12).toString("hex")}`;
  const full = resolveKey(key);
  await mkdir(path.dirname(full), { recursive: true });
  await writeFile(full, bytes, { mode: 0o600 });
  return key;
}

export function getFile(key: string) {
  return readFile(resolveKey(key));
}

export async function deleteFile(key: string) {
  await rm(resolveKey(key), { force: true });
}

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

export const ALLOWED_MIME = new Set([
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/heic",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "text/plain",
]);
