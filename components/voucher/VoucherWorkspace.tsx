"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Pencil, Plus, Ticket } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import { Badge, type BadgeTone } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Modal } from "@/components/ui/Modal";
import { StatCardGrid } from "@/components/ui/StatCardGrid";
import { Toggle } from "@/components/ui/Toggle";
import { useToast } from "@/components/ui/Toast";
import { ambilVoucher, buatVoucher, ubahVoucher } from "@/lib/actions/voucher";
import { ONGKIR_FLAT } from "@/lib/constants";
import { formatNumber, formatRupiah } from "@/lib/format";
import { formatBerlaku, ringkasVoucher, statusVoucher, type InputVoucher, type StatusVoucher, type VoucherApi } from "@/lib/voucherApi";
import { VoucherForm } from "./VoucherForm";

type StatusMuat = "memuat" | "siap" | "gagal";
type Modalnya = { mode: "baru" } | { mode: "ubah"; voucher: VoucherApi } | null;

const LABEL_STATUS: Record<StatusVoucher, { label: string; tone: BadgeTone }> = {
  aktif: { label: "Aktif", tone: "success" },
  nonaktif: { label: "Nonaktif", tone: "neutral" },
  kedaluwarsa: { label: "Kedaluwarsa", tone: "warning" },
};

// Kelola voucher gratis ongkir. Disimpan di database server, jadi voucher baru langsung bisa dipakai pembeli
// di aplikasi tanpa update aplikasi atau server.
export function VoucherWorkspace() {
  const toast = useToast();
  const [daftar, setDaftar] = useState<VoucherApi[]>([]);
  const [status, setStatus] = useState<StatusMuat>("memuat");
  const [galat, setGalat] = useState("");
  const [modal, setModal] = useState<Modalnya>(null);
  const [sedangUbah, setSedangUbah] = useState<number | null>(null);

  const sesiBerakhir = () => window.location.assign("/sesi-berakhir");

  const muat = useCallback(async () => {
    setStatus("memuat");
    const hasil = await ambilVoucher();
    if (hasil.ok) {
      setDaftar(hasil.data);
      setStatus("siap");
      return;
    }
    if (hasil.status === 401) return window.location.assign("/sesi-berakhir");
    setGalat(hasil.message);
    setStatus("gagal");
  }, []);

  useEffect(() => {
    void muat();
  }, [muat]);

  const ringkasan = useMemo(() => ringkasVoucher(daftar), [daftar]);

  // Dipanggil form. Melempar Error (pesan dari server) agar form menampilkannya.
  async function simpan(input: InputVoucher, id?: number) {
    const hasil = id === undefined ? await buatVoucher(input) : await ubahVoucher(id, { nilai: input.nilai, keterangan: input.keterangan, berlakuSampai: input.berlakuSampai, aktif: input.aktif });
    if (!hasil.ok) {
      if (hasil.status === 401) sesiBerakhir();
      throw new Error(hasil.message);
    }
    setDaftar((list) => (id === undefined ? [hasil.data, ...list] : list.map((v) => (v.id === id ? hasil.data : v))));
    toast({ type: "success", title: id === undefined ? `Voucher ${hasil.data.kode} dibuat` : `Voucher ${hasil.data.kode} diperbarui`, description: id === undefined && hasil.data.aktif ? "Pembeli sudah bisa memakainya di aplikasi." : undefined });
  }

  async function ubahAktif(voucher: VoucherApi, aktif: boolean) {
    setSedangUbah(voucher.id);
    const hasil = await ubahVoucher(voucher.id, { aktif });
    setSedangUbah(null);
    if (!hasil.ok) {
      if (hasil.status === 401) return sesiBerakhir();
      toast({ type: "error", title: "Gagal mengubah status voucher", description: hasil.message });
      return;
    }
    setDaftar((list) => list.map((v) => (v.id === voucher.id ? hasil.data : v)));
    toast({
      type: "success",
      title: aktif ? `Voucher ${voucher.kode} diaktifkan` : `Voucher ${voucher.kode} dinonaktifkan`,
      description: aktif ? "Pembeli bisa memakainya lagi." : "Voucher yang sudah tersimpan di akun pembeli tetap ada, tapi tidak bisa dipakai.",
    });
  }

  return (
    <>
      <PageHeader
        eyebrow="Voucher"
        title="Voucher Gratis Ongkir"
        description="Buat dan atur kode voucher untuk pembeli. Voucher baru langsung bisa dipakai di aplikasi."
        actions={
          <Button onClick={() => setModal({ mode: "baru" })}>
            <Plus className="h-4 w-4" aria-hidden />
            Tambah Voucher
          </Button>
        }
      />

      {status === "gagal" && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-warn-400/40 bg-[#FFF6DB] px-4 py-3 text-sm text-[#7A4B00]">
          <p>
            <span className="font-semibold">Voucher belum tersambung ke server.</span> {galat}
          </p>
          <Button variant="secondary" size="sm" onClick={() => void muat()}>
            Coba lagi
          </Button>
        </div>
      )}

      <StatCardGrid
        columns={3}
        stats={[
          { id: "aktif", label: "Voucher Aktif", value: String(ringkasan.aktif), helper: `dari ${ringkasan.total} voucher`, tone: "success" },
          { id: "tersimpan", label: "Disimpan Pembeli", value: formatNumber(ringkasan.tersimpan), helper: "Total voucher di akun pembeli" },
          { id: "terpakai", label: "Dipakai di Pesanan", value: formatNumber(ringkasan.terpakai), helper: "Pesanan batal tidak dihitung" },
        ]}
      />

      <Card className="overflow-hidden p-0">
        <div className="px-6 pb-4 pt-6">
          <p className="text-sm font-semibold text-brand-600">Daftar voucher</p>
          <h3 className="font-display text-xl font-bold text-ink-900">Semua Voucher</h3>
        </div>

        {status === "memuat" && daftar.length === 0 ? (
          <div className="space-y-3 px-6 pb-6" aria-busy="true" aria-label="Memuat voucher">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-12 animate-pulse rounded-xl bg-surface-muted" />
            ))}
          </div>
        ) : daftar.length === 0 ? (
          <EmptyState
            icon={Ticket}
            tone={status === "gagal" ? "error" : "neutral"}
            title={status === "gagal" ? "Voucher tidak bisa dimuat" : "Belum ada voucher"}
            description={status === "gagal" ? "Periksa koneksi ke server, lalu coba lagi." : "Buat voucher pertama untuk memberi pembeli potongan ongkir."}
            action={
              status === "gagal" ? (
                <Button variant="secondary" size="sm" onClick={() => void muat()}>
                  Coba lagi
                </Button>
              ) : (
                <Button size="sm" onClick={() => setModal({ mode: "baru" })}>
                  <Plus className="h-4 w-4" aria-hidden />
                  Tambah Voucher
                </Button>
              )
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="border-y border-line bg-surface-muted text-xs text-ink-500">
                <tr>
                  <th className="px-6 py-3 font-medium">Kode</th>
                  <th className="px-3 py-3 font-medium">Potongan</th>
                  <th className="px-3 py-3 font-medium">Berlaku sampai</th>
                  <th className="px-3 py-3 text-right font-medium">Disimpan</th>
                  <th className="px-3 py-3 text-right font-medium">Dipakai</th>
                  <th className="px-3 py-3 font-medium">Status</th>
                  <th className="px-3 py-3 font-medium">Aktif</th>
                  <th className="px-6 py-3 text-right font-medium">
                    <span className="sr-only">Aksi</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {daftar.map((v) => {
                  const st = LABEL_STATUS[statusVoucher(v)];
                  return (
                    <tr key={v.id}>
                      <td className="px-6 py-4">
                        <p className="font-mono text-sm font-bold tracking-wide text-ink-900">{v.kode}</p>
                        {v.keterangan && <p className="mt-0.5 max-w-[240px] truncate text-xs text-ink-500">{v.keterangan}</p>}
                      </td>
                      <td className="px-3 py-4 text-ink-900">
                        {formatRupiah(v.nilai)}
                        {v.nilai > ONGKIR_FLAT && <p className="text-[11px] text-ink-500">Maks. sebesar ongkir</p>}
                      </td>
                      <td className="px-3 py-4 text-ink-700">{formatBerlaku(v.berlakuSampai)}</td>
                      <td className="px-3 py-4 text-right tabular-nums text-ink-700">{formatNumber(v.tersimpan)}</td>
                      <td className="px-3 py-4 text-right tabular-nums text-ink-700">{formatNumber(v.terpakai)}</td>
                      <td className="px-3 py-4">
                        <Badge tone={st.tone}>{st.label}</Badge>
                      </td>
                      <td className="px-3 py-4">
                        <Toggle checked={v.aktif} disabled={sedangUbah === v.id} onChange={(next) => void ubahAktif(v, next)} aria-label={`${v.aktif ? "Nonaktifkan" : "Aktifkan"} voucher ${v.kode}`} />
                      </td>
                      <td className="px-6 py-4 text-right">
                        <Button variant="secondary" size="sm" onClick={() => setModal({ mode: "ubah", voucher: v })}>
                          <Pencil className="h-3.5 w-3.5" aria-hidden />
                          Ubah
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card className="p-6">
        <h3 className="font-display text-lg font-bold text-ink-900">Cara kerja voucher</h3>
        <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-ink-700">
          <li>Berlaku untuk pengiriman Kurir Desa. Bila pembeli memilih Ambil Mandiri, voucher tidak terpakai dan tetap tersimpan.</li>
          <li>Sekali pakai per pembeli. Bila pesanannya dibatalkan atau tidak dibayar, voucher kembali bisa dipakai.</li>
          <li>Potongan tidak pernah melebihi ongkir ({formatRupiah(ONGKIR_FLAT)}). Mengubah nilai hanya berlaku untuk pesanan berikutnya.</li>
          <li>Voucher tidak dihapus agar riwayat pemakaian tetap utuh. Matikan saklar &quot;Aktif&quot; untuk menghentikannya.</li>
        </ul>
      </Card>

      {modal && (
        <Modal title={modal.mode === "baru" ? "Tambah Voucher" : `Ubah Voucher ${modal.voucher.kode}`} subtitle="Voucher gratis ongkir untuk Kurir Desa" onClose={() => setModal(null)}>
          <VoucherForm key={modal.mode === "ubah" ? modal.voucher.id : "baru"} voucher={modal.mode === "ubah" ? modal.voucher : undefined} onSimpan={(input) => simpan(input, modal.mode === "ubah" ? modal.voucher.id : undefined)} onTutup={() => setModal(null)} />
        </Modal>
      )}
    </>
  );
}
