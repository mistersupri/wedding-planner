import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getFile, deleteFile } from "@/lib/storage";
import { membershipForRequest } from "@/server/services/session";
import { logActivity } from "@/lib/activity";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(req: Request, { params }: Ctx) {
  const member = await membershipForRequest();
  if (!member) return new NextResponse("Unauthorized", { status: 401 });
  const { id } = await params;
  const doc = await prisma.document.findFirst({ where: { id, weddingId: member.weddingId } });
  if (!doc) return new NextResponse("Not found", { status: 404 });

  const bytes = await getFile(doc.storageKey);
  const inline = new URL(req.url).searchParams.get("view") === "1" && (doc.mimeType.startsWith("image/") || doc.mimeType === "application/pdf");
  return new NextResponse(new Uint8Array(bytes), {
    headers: {
      "Content-Type": doc.mimeType,
      "Content-Length": String(bytes.length),
      "Content-Disposition": `${inline ? "inline" : "attachment"}; filename*=UTF-8''${encodeURIComponent(doc.originalName)}`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

export async function DELETE(_: Request, { params }: Ctx) {
  const member = await membershipForRequest();
  if (!member) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const doc = await prisma.document.findFirst({ where: { id, weddingId: member.weddingId } });
  if (!doc) return NextResponse.json({ error: "Not found" }, { status: 404 });
  await prisma.$transaction(async (tx) => {
    await tx.document.delete({ where: { id } });
    await logActivity(tx, { weddingId: member.weddingId, actorId: member.id, action: "document.deleted", entityType: "document", entityId: id, label: doc.name });
  });
  await deleteFile(doc.storageKey);
  revalidatePath("/", "layout");
  return NextResponse.json({ ok: true });
}
