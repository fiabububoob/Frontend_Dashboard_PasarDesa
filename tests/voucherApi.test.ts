import { describe, expect, it } from "vitest";
import { formatBerlaku, ringkasVoucher, statusVoucher, POLA_KODE_VOUCHER, type VoucherApi } from "@/lib/voucherApi";

const contoh = (sebagian: Partial<VoucherApi> = {}): VoucherApi => ({
  id: 1,
  kode: "PANENRAYA",
  nilai: 5000,
  keterangan: "",
  aktif: true,
  berlakuSampai: null,
  kedaluwarsa: false,
  tersimpan: 0,
  terpakai: 0,
  ...sebagian,
});

describe("statusVoucher", () => {
  it("aktif bila diaktifkan dan belum kedaluwarsa", () => {
    expect(statusVoucher(contoh())).toBe("aktif");
  });
  it("nonaktif bila dimatikan admin", () => {
    expect(statusVoucher(contoh({ aktif: false }))).toBe("nonaktif");
  });
  it("kedaluwarsa bila masa berlaku habis", () => {
    expect(statusVoucher(contoh({ kedaluwarsa: true }))).toBe("kedaluwarsa");
  });
  it("nonaktif didahulukan dari kedaluwarsa", () => {
    expect(statusVoucher(contoh({ aktif: false, kedaluwarsa: true }))).toBe("nonaktif");
  });
});

describe("formatBerlaku", () => {
  it("tanpa tanggal → Tanpa batas", () => {
    expect(formatBerlaku(null)).toBe("Tanpa batas");
  });
  it("tanggal tidak bergeser oleh zona waktu", () => {
    expect(formatBerlaku("2026-11-30")).toBe("30 November 2026");
    expect(formatBerlaku("2026-01-01")).toBe("1 Januari 2026");
  });
  it("tanggal rusak → -", () => {
    expect(formatBerlaku("bukan-tanggal")).toBe("-");
  });
});

describe("ringkasVoucher", () => {
  it("menghitung voucher aktif, tersimpan, dan terpakai", () => {
    const hasil = ringkasVoucher([
      contoh({ id: 1, tersimpan: 4, terpakai: 2 }),
      contoh({ id: 2, kode: "MATI", aktif: false, tersimpan: 1, terpakai: 1 }),
      contoh({ id: 3, kode: "LAWAS", kedaluwarsa: true, tersimpan: 3, terpakai: 0 }),
    ]);
    expect(hasil).toEqual({ total: 3, aktif: 1, tersimpan: 8, terpakai: 3 });
  });
  it("daftar kosong", () => {
    expect(ringkasVoucher([])).toEqual({ total: 0, aktif: 0, tersimpan: 0, terpakai: 0 });
  });
});

describe("POLA_KODE_VOUCHER (sama dengan aturan server)", () => {
  const cocok = (kode: string) => new RegExp(`^${POLA_KODE_VOUCHER}$`).test(kode);
  it("menerima kode yang sah", () => {
    expect(cocok("PANENRAYA")).toBe(true);
    expect(cocok("HEMAT-2K")).toBe(true);
    expect(cocok("PROMO_11")).toBe(true);
  });
  it("menolak spasi, huruf kecil, terlalu pendek, dan terlalu panjang", () => {
    expect(cocok("BAD CODE")).toBe(false);
    expect(cocok("panen")).toBe(false);
    expect(cocok("AB")).toBe(false);
    expect(cocok("A".repeat(41))).toBe(false);
  });
});
