import type { Gampong } from '../types.ts';

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatTanggalId(isoDate: string): string {
  if (!isoDate || isoDate === '-') return '-';
  const parsed = new Date(`${isoDate.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function calculateProfileCompleteness(g: Gampong): number {
  const checks = [
    Boolean(g.nama),
    Boolean(g.kecamatan),
    g.penduduk > 0,
    g.kk > 0,
    g.dusun > 0,
    g.luasHa > 0,
    Boolean(g.alamatSekretariat),
    Boolean(g.kontakWa),
    Boolean(g.potensiUtama),
    Boolean(g.masalahUtama),
    g.perangkat.length >= 4,
    g.bumg.produk.length >= 1,
  ];
  const filled = checks.filter(Boolean).length;
  return Math.round((filled / checks.length) * 100);
}

export function isPastDeadline(tenggat: string): boolean {
  const today = new Date().toISOString().slice(0, 10);
  return tenggat < today;
}
