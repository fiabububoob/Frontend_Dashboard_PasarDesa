"use server";

import { ApiError, apiFetch } from "@/lib/server/api";
import { getToken } from "@/lib/server/session";
import type { InputVoucher, VoucherApi } from "@/lib/voucherApi";
import type { HasilAksi } from "./kas";

// Server action: token JWT admin ada di cookie httpOnly, jadi hanya server Next.js yang memanggil Express API.
async function panggil<T>(jalankan: (token: string) => Promise<T>): Promise<HasilAksi<{ data: T }>> {
  const token = await getToken();
  if (!token) return { ok: false, status: 401, message: "Sesi berakhir. Silakan login ulang." };
  try {
    return { ok: true, data: await jalankan(token) };
  } catch (error) {
    if (error instanceof ApiError) return { ok: false, status: error.status, message: error.message };
    return { ok: false, status: 500, message: "Terjadi kesalahan tak terduga." };
  }
}

export async function ambilVoucher() {
  return panggil((token) => apiFetch<VoucherApi[]>("/admin/vouchers", { token }));
}

export async function buatVoucher(input: InputVoucher) {
  return panggil((token) => apiFetch<VoucherApi>("/admin/vouchers", { token, method: "POST", body: JSON.stringify(input) }));
}

// `kode` tidak ikut dikirim: kode voucher tidak bisa diubah.
export async function ubahVoucher(id: number, input: Partial<Omit<InputVoucher, "kode">>) {
  return panggil((token) => apiFetch<VoucherApi>(`/admin/vouchers/${id}`, { token, method: "PUT", body: JSON.stringify(input) }));
}
