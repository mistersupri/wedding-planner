# Wedora

Workspace persiapan pernikahan untuk dua orang (Ahmad & Herlina). Next.js 16 App Router, Prisma 6, PostgreSQL 16, Auth.js Credentials (JWT, Argon2id).

## Jalankan lokal

```bash
cp .env.example .env            # lalu isi DATABASE_URL ke Postgres lokal, AUTH_SECRET, STORAGE_PATH=./.storage
npm ci
npx prisma migrate dev
npm run db:seed                 # data dari Rencana_Pernikahan_Rapi_v2.xlsx, khusus development
npm run dev
```

Di Docker (data contoh, hanya untuk uji coba): `docker compose --profile seed run --rm seed`

Akun seed: `ahmad@wedora.test` (pemilik) dan `herlina@wedora.test` (pasangan), password `wedora-dev-2027` (ubah lewat `SEED_PASSWORD`).

## Production

```bash
cp .env.example .env            # isi semua nilai; password di DATABASE_URL = POSTGRES_PASSWORD
docker compose up -d --build
```

Urutan: `postgres` sehat → `migrate` menjalankan `prisma migrate deploy` → `app` start. Port Postgres tidak dipublikasikan; app hanya terbuka di `127.0.0.1:3000`, pasang HTTPS di depannya (reverse proxy atau Cloudflare Tunnel). Backup harian: `pg_dump` untuk volume `wedora_db`, salin volume `wedora_storage`.

## Tes

```bash
npm test          # unit test kalkulasi keuangan (vitest)
npm run typecheck
```

## Data dari spreadsheet

`prisma/data/rencana.json` diekstrak dari spreadsheet. Yang dipakai: Rincian Biaya (78 item → kategori anggaran + transaksi dibayar/belum), Jadwal & Pembayaran, Checklist Administrasi, Pertanyaan Tech Meeting (→ Catatan per topik), Perbandingan Vendor (→ vendor "Tidak dipilih"), Menu Paket, Isi Kotak Seserahan, PIC Keluarga, Cek Data (→ tugas tindak lanjut). Daftar tamu dan among tamu **tidak** diimpor (di luar scope MVP); hanya jumlah pax-nya dipakai untuk menghitung tambahan katering seperti rumus aslinya.

Total anggaran = total rincian + dana cadangan 10% (rumus sheet Ringkasan) dan ditandai sebagai draf di checklist.

## Keputusan desain

- **Arah**: dari PRD bagian 8, editorial dan hangat. Ivory `#FAF8F4` sebagai kertas, cream `#E8DDD1` untuk garis, mahogany `#704B43` satu-satunya aksen, charcoal `#37332F` untuk teks.
- **Tipografi**: Cormorant Garamond untuk judul dan angka besar (nuansa kartu undangan cetak), Plus Jakarta Sans untuk isi (dirancang untuk Jakarta, terbaca jelas di ukuran kecil).
- **Motif**: garis ganda tipis seperti bingkai undangan, hanya di bawah judul halaman dan mengapit hitung mundur "H-41".
- **Warna status** (hijau lumut, oker, bata) hanya untuk dibayar / jatuh tempo / terlambat, selalu disertai teks.
- **Grafik**: satu batang bertumpuk untuk anggaran (dibayar, belum dibayar bertekstur, sisa) karena ketiganya menjumlah ke total; batang per kategori untuk porsi yang sudah dibayar. Angka selalu ditulis sebagai teks.
- **Tema gelap**: toggle di sidebar/header, disimpan di cookie.

## Image Docker otomatis (GitHub Actions)

`.github/workflows/docker-publish.yml` berjalan setiap push ke `main` dan setiap tag `vX.Y.Z`. Workflow membangun dua image dan mem-publish ke GitHub Packages (ghcr.io):

| Image | Target Dockerfile | Isi |
|---|---|---|
| `ghcr.io/<owner>/<repo>` | `runner` | Aplikasi |
| `ghcr.io/<owner>/<repo>-migrate` | `migrator` | `prisma migrate deploy` |

Tag image mengikuti semantic version dari tag git:

| Pemicu | Tag image |
|---|---|
| push ke `main` | `edge`, `sha-<7 karakter commit>` |
| tag `v1.4.2` | `1.4.2`, `1.4`, `1`, `latest` |
| tag `v1.5.0-rc.1` | `1.5.0-rc.1` (tanpa `latest`) |
| tag `v0.3.0` | `0.3.0`, `0.3`, `latest` (tag `0` tidak dibuat) |

Cara merilis versi baru:

```bash
git tag v0.1.0
git push origin v0.1.0
```

Naikkan patch untuk perbaikan (0.1.0 → 0.1.1), minor untuk fitur baru, major untuk perubahan yang merusak. Di server, pakai tag versi yang pasti (misalnya `:0.1.0`), bukan `edge`.

Login memakai `GITHUB_TOKEN` bawaan, tidak perlu secret tambahan.

Untuk memakai image jadi, ganti `build:` di `docker-compose.yml` dengan `image:`:

```yaml
  migrate:
    image: ghcr.io/<owner>/<repo>-migrate:0.1.0
  app:
    image: ghcr.io/<owner>/<repo>:0.1.0
```

Package baru di ghcr.io berstatus private. Di server, login dulu dengan personal access token (scope `read:packages`):

```bash
echo "$GHCR_TOKEN" | docker login ghcr.io -u <username-github> --password-stdin
```

## Impor dan ekspor

Halaman Anggaran, Daftar Tamu, Kepanitiaan, Checklist, dan Vendor punya tombol **Ekspor Excel**, **Ekspor PDF**, dan **Impor Excel**.
Impor memakai templat `.xlsx` dari dialog Impor; semua baris dicek dulu dan tidak ada yang tersimpan bila ada satu baris salah.
Impor dari PDF tidak tersedia (tabel di PDF tidak bisa dibaca dengan andal).
