import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { putFile, MAX_UPLOAD_BYTES, ALLOWED_MIME } from "@/lib/storage";
import { membershipForRequest } from "@/server/services/session";
import { assertInWedding, ForbiddenReference } from "@/server/services/ownership";
import { logActivity } from "@/lib/activity";

export async function POST(req: Request) {
  const member = await membershipForRequest();
  if (!member) return NextResponse.json({ error: "Silakan masuk lagi." }, { status: 401 });

  const fd = await req.formData();
  const file = fd.get("file");
  if (!(file instanceof File) || file.size === 0) return NextResponse.json({ error: "Pilih file terlebih dahulu." }, { status: 400 });
  if (file.size > MAX_UPLOAD_BYTES) return NextResponse.json({ error: "Ukuran file maksimal 10 MB." }, { status: 400 });
  if (!ALLOWED_MIME.has(file.type)) return NextResponse.json({ error: "Format file belum didukung. Gunakan PDF, gambar, Word, atau Excel." }, { status: 400 });

  const str = (k: string) => {
    const v = fd.get(k);
    return typeof v === "string" && v.trim() ? v.trim() : null;
  };

  try {
    const vendorId = await assertInWedding(member.weddingId, "vendor", str("vendorId"));
    const transactionId = await assertInWedding(member.weddingId, "transaction", str("transactionId"));
    const taskId = await assertInWedding(member.weddingId, "task", str("taskId"));

    const storageKey = await putFile(member.weddingId, Buffer.from(await file.arrayBuffer()));
    const name = (str("name") ?? file.name).slice(0, 160);
    await prisma.$transaction(async (tx) => {
      const doc = await tx.document.create({
        data: {
          weddingId: member.weddingId,
          uploadedById: member.id,
          name,
          originalName: file.name.slice(0, 255),
          mimeType: file.type,
          size: BigInt(file.size),
          storageKey,
          description: str("description")?.slice(0, 1000) ?? null,
          vendorId,
          transactionId,
          taskId,
        },
      });
      await logActivity(tx, { weddingId: member.weddingId, actorId: member.id, action: "document.uploaded", entityType: "document", entityId: doc.id, label: name });
    });
    revalidatePath("/", "layout");
    return NextResponse.json({ ok: true });
  } catch (e) {
    if (e instanceof ForbiddenReference) return NextResponse.json({ error: "Relasi yang dipilih tidak ditemukan." }, { status: 400 });
    console.error(e);
    return NextResponse.json({ error: "Gagal mengunggah. Coba lagi." }, { status: 500 });
  }
}
