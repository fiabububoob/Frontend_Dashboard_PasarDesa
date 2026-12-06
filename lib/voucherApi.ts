// Bentuk data voucher dari Express API (GET /api/admin/vouchers). Tanpa "server-only": form (client) ikut mengimpornya.

export interface VoucherApi {
  id: number;
  kode: string;
  /** Potongan ongkir (Rp). Tidak pernah melebihi ongkir pesanan. */
  nilai: number;
  keterangan: string;
  aktif: boolean;
  /** "YYYY-MM-DD" (hari terakhir voucher bisa dipakai) atau null = tanpa batas. */
  berlakuSampai: string | null;
  kedaluwarsa: boolean;
  /** Berapa pembeli yang menyimpan voucher ini. */
  tersimpan: number;
  /** Berapa pesanan yang memakainya (pesanan batal tidak dihitung). */
  terpakai: number;
}

export interface InputVoucher {
  /** Hanya dikirim saat membuat voucher; kode tidak bisa diubah setelahnya. */
  kode?: string;
  nilai: number;
  keterangan: string;
  berlakuSampai: string | null;
  aktif: boolean;
}

export type StatusVoucher = "aktif" | "nonaktif" | "kedaluwarsa";

// Nonaktif (diatur admin) lebih dulu dari kedaluwarsa: voucher yang sengaja dimatikan tidak perlu dilabeli "kedaluwarsa".
export const statusVoucher = (v: Pick<VoucherApi, "aktif" | "kedaluwarsa">): StatusVoucher => (!v.aktif ? "nonaktif" : v.kedaluwarsa ? "kedaluwarsa" : "aktif");

/** Sama dengan aturan di server: 3–40 karakter huruf besar, angka, strip, atau garis bawah. */
export const POLA_KODE_VOUCHER = "[A-Z0-9_\\-]{3,40}";
export const NILAI_MAKS_VOUCHER = 100_000;

/** "2026-11-30" → "30 November 2026"; null → "Tanpa batas". Dihitung di UTC agar tanggalnya tidak bergeser. */
export function formatBerlaku(tanggal: string | null): string {
  if (!tanggal) return "Tanpa batas";
  const d = new Date(`${tanggal}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(d);
}

export function ringkasVoucher(daftar: VoucherApi[]) {
  return {
    total: daftar.length,
    aktif: daftar.filter((v) => statusVoucher(v) === "aktif").length,
    tersimpan: daftar.reduce((jumlah, v) => jumlah + v.tersimpan, 0),
    terpakai: daftar.reduce((jumlah, v) => jumlah + v.terpakai, 0),
  };
}
