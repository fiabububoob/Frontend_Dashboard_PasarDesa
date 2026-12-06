"use client";

import { useState, type FormEvent } from "react";
import { Field } from "@/components/ui/Field";
import { FormActions } from "@/components/ui/FormActions";
import { Input } from "@/components/ui/Input";
import { Toggle } from "@/components/ui/Toggle";
import { useToast } from "@/components/ui/Toast";
import { fieldClass } from "@/components/ui/formStyles";
import { useActionStatus } from "@/lib/hooks/useActionStatus";
import { LATENSI, ONGKIR_FLAT, TUTUP_MODAL_SETELAH_SIMPAN_MS } from "@/lib/constants";
import { formatRupiah } from "@/lib/format";
import { NILAI_MAKS_VOUCHER, POLA_KODE_VOUCHER, type InputVoucher, type VoucherApi } from "@/lib/voucherApi";

interface VoucherFormProps {
  /** Diisi = mode ubah (kode terkunci). Kosong = voucher baru. */
  voucher?: VoucherApi;
  /** Melempar Error berisi pesan dari server bila gagal. */
  onSimpan: (input: InputVoucher) => Promise<void>;
  onTutup: () => void;
}

export function VoucherForm({ voucher, onSimpan, onTutup }: VoucherFormProps) {
  const ubah = Boolean(voucher);
  const toast = useToast();
  const { status, run } = useActionStatus(LATENSI.normal);

  const [kode, setKode] = useState(voucher?.kode ?? "");
  const [nilai, setNilai] = useState(voucher ? String(voucher.nilai) : String(ONGKIR_FLAT));
  const [keterangan, setKeterangan] = useState(voucher?.keterangan ?? "");
  const [berlakuSampai, setBerlakuSampai] = useState(voucher?.berlakuSampai ?? "");
  const [aktif, setAktif] = useState(voucher?.aktif ?? true);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const input: InputVoucher = {
      ...(ubah ? {} : { kode: kode.trim() }),
      nilai: Number(nilai),
      keterangan: keterangan.trim(),
      berlakuSampai: berlakuSampai || null,
      aktif,
    };

    let galat = "Coba lagi sebentar lagi.";
    const berhasil = await run(async () => {
      try {
        await onSimpan(input);
      } catch (error) {
        if (error instanceof Error && error.message) galat = error.message;
        throw error;
      }
    });

    if (!berhasil) {
      toast({ type: "error", title: ubah ? "Gagal menyimpan voucher" : "Gagal membuat voucher", description: galat });
      return;
    }
    setTimeout(onTutup, TUTUP_MODAL_SETELAH_SIMPAN_MS);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 text-sm">
      <p className="rounded-lg bg-surface-muted p-3 text-xs text-ink-500">
        Voucher gratis ongkir hanya berlaku untuk <span className="font-semibold text-ink-700">Kurir Desa</span> dan hanya bisa dipakai{" "}
        <span className="font-semibold text-ink-700">satu kali per pembeli</span>. Ongkir Kurir Desa saat ini {formatRupiah(ONGKIR_FLAT)}; potongan tidak pernah melebihi ongkir.
      </p>

      <Field label="Kode voucher" htmlFor="voucher-kode" required hint={ubah ? "Kode tidak bisa diubah. Untuk mengganti kode, nonaktifkan voucher ini lalu buat yang baru." : "Pembeli mengetik kode ini di checkout. Huruf besar, angka, - atau _."}>
        <Input
          id="voucher-kode"
          required
          disabled={ubah}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          pattern={POLA_KODE_VOUCHER}
          patternMessage="3–40 karakter: huruf, angka, - atau _ (tanpa spasi)"
          placeholder="mis. PANENRAYA"
          value={kode}
          onChange={(e) => setKode(e.target.value.toUpperCase())}
        />
      </Field>

      <Field label="Potongan ongkir" htmlFor="voucher-nilai" required hint={`Antara Rp 1 dan ${formatRupiah(NILAI_MAKS_VOUCHER)}. Perubahan nilai hanya berlaku untuk pesanan berikutnya.`}>
        <Input id="voucher-nilai" type="number" inputMode="numeric" required min={1} max={NILAI_MAKS_VOUCHER} step={1} prefixText="Rp" value={nilai} onChange={(e) => setNilai(e.target.value)} />
      </Field>

      <Field label="Keterangan" htmlFor="voucher-keterangan" hint="Catatan untuk admin dan ditampilkan ke pembeli. Boleh dikosongkan.">
        <Input id="voucher-keterangan" maxLength={255} placeholder="mis. Promo panen raya November" value={keterangan} onChange={(e) => setKeterangan(e.target.value)} />
      </Field>

      <Field label="Berlaku sampai" htmlFor="voucher-berlaku" hint="Hari terakhir voucher bisa dipakai. Kosongkan bila tanpa batas waktu.">
        <input id="voucher-berlaku" type="date" className={fieldClass()} value={berlakuSampai} onChange={(e) => setBerlakuSampai(e.target.value)} />
      </Field>

      <div className="flex items-center justify-between gap-4 rounded-xl border border-line px-4 py-3">
        <div>
          <p className="text-sm font-semibold text-ink-900">Voucher aktif</p>
          <p className="text-xs text-ink-500">Bila dimatikan, pembeli tidak bisa menyimpan atau memakainya.</p>
        </div>
        <Toggle checked={aktif} onChange={setAktif} aria-label="Voucher aktif" />
      </div>

      <FormActions onCancel={onTutup} submitLabel={ubah ? "Simpan Perubahan" : "Buat Voucher"} status={status} />
    </form>
  );
}
