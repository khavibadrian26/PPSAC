// Sumber data resmi: Daftar kecamatan dan gampong di Kabupaten Aceh Barat (Wikipedia / Permendagri No. 137 Tahun 2017 & No. 72 Tahun 2019, BPS Aceh Barat)

export interface KecamatanAcehBarat {
  readonly kode: string;
  readonly nama: string;
  readonly luasKm2: number;
  readonly penduduk2017: number;
  readonly jumlahGampong: number;
  readonly alias?: readonly string[];
  readonly gampongs: readonly string[];
}

export interface GampongOption {
  readonly id: string;
  readonly rawNama: string;
  readonly labelGampong: string;
  readonly kecamatan: string;
  readonly kodeKecamatan: string;
  readonly formattedValue: string;
  readonly searchText: string;
}

export const KABUPATEN_FOKUS = 'Kabupaten Aceh Barat';
export const KODE_KABUPATEN_ACEH_BARAT = '11.05';
export const KODE_POS_ACEH_BARAT = '23615–23682';
export const TOTAL_KECAMATAN_ACEH_BARAT = 12;
export const TOTAL_GAMPONG_ACEH_BARAT = 322;

export const ACEH_BARAT_WILAYAH: readonly KecamatanAcehBarat[] = [
  {
    "kode": "11.05.07",
    "nama": "Arongan Lambalek",
    "luasKm2": 130.06,
    "penduduk2017": 11928,
    "jumlahGampong": 27,
    "gampongs": [
      "Alue Bagok",
      "Alue Batee",
      "Alue Sundak",
      "Arongan",
      "Cot Buloh",
      "Cot Juru Mudi",
      "Cot Kumbang",
      "Drien Rampak",
      "Gunong Pulo",
      "Karang Hampa",
      "Keub",
      "Kubu",
      "Pante Mutia",
      "Panton Bahagia",
      "Panton Makmur",
      "Peulanteu",
      "Peuribu",
      "Rimba Langgeh",
      "Seuneubok Lhong",
      "Seuneubok Teungoh",
      "Simpang Peut",
      "Suak Bidok",
      "Suak Ie Beuso",
      "Suak Keumudai",
      "Teupin Peuraho",
      "Ujong Beusa",
      "Ujong Simpang"
    ]
  },
  {
    "kode": "11.05.06",
    "nama": "Bubon",
    "luasKm2": 129.58,
    "penduduk2017": 7339,
    "jumlahGampong": 17,
    "gampongs": [
      "Alue Bakong",
      "Alue Lhok",
      "Beurawang",
      "Blang Sibeutong",
      "Cot Keumuneng",
      "Cot Lada",
      "Gunong Panah",
      "Kuala Pling",
      "Kuta Padang",
      "Layung",
      "Liceh",
      "Peulanteu",
      "Rambong",
      "Seumuleng",
      "Seuneubok Trap",
      "Suak Pangkat",
      "Ulee Blang"
    ]
  },
  {
    "kode": "11.05.01",
    "nama": "Johan Pahlawan",
    "luasKm2": 44.91,
    "penduduk2017": 63975,
    "jumlahGampong": 21,
    "gampongs": [
      "Blang Beurandang",
      "Drien Rampak",
      "Gampong Darat",
      "Gampong Gampa",
      "Kampung Belakang",
      "Kampung Pasir",
      "Kuta Padang",
      "Lapang",
      "Leuhan",
      "Padang Seurahet",
      "Panggong",
      "Pasar Aceh",
      "Rundeng",
      "Seuneubok",
      "Suak Indrapuri",
      "Suak Nie",
      "Suak Raya",
      "Suak Ribee",
      "Suak Sigadeng",
      "Ujong Baroh",
      "Ujung Kalak"
    ]
  },
  {
    "kode": "11.05.02",
    "nama": "Kaway XVI",
    "luasKm2": 510.18,
    "penduduk2017": 21644,
    "jumlahGampong": 44,
    "gampongs": [
      "Alue Lhee",
      "Alue Lhok",
      "Alue On",
      "Alue Peudeung",
      "Alue Tampak",
      "Babah Meulaboh",
      "Beureugang",
      "Blang Dalam",
      "Blang Geunang",
      "Batu Jaya",
      "Drien Caleue",
      "Kampong Mesjid",
      "Keude Aron",
      "Keude Tanjong",
      "Keuramat",
      "Marek",
      "Meunasah Ara",
      "Meunasah Buloh",
      "Meunasah Gantung",
      "Meunasah Rambot",
      "Meunasah Rayeuk",
      "Meunuang Tanjong",
      "Muko",
      "Padang Mancang",
      "Padang Sikabu",
      "Palimbungan",
      "Pasi Ara",
      "Pasi Jambu",
      "Pasi Jeumpa",
      "Pasi Kumbang",
      "Pasi Meugat",
      "Pasi Teungoh",
      "Peunia",
      "Pucok Pungkie",
      "Pungkie",
      "Putim",
      "Puuk",
      "Sawang Teubei",
      "Simpang",
      "Tanjong Bungong",
      "Tanjong Meulaboh",
      "Teladan",
      "Teupin Panah",
      "Tumpok Ladang"
    ]
  },
  {
    "kode": "11.05.09",
    "nama": "Meureubo",
    "luasKm2": 112.87,
    "penduduk2017": 30253,
    "jumlahGampong": 26,
    "gampongs": [
      "Balee",
      "Bukit Jaya",
      "Buloh",
      "Gunong Kleng",
      "Langung",
      "Mesjid Tuha",
      "Meureubo",
      "Pasi Aceh Baroh",
      "Pasi Aceh Tunong",
      "Pasi Mesjid",
      "Pasi Pinang",
      "Paya Baro Ranto Panyang",
      "Paya Peunaga",
      "Peunaga Cut Ujong",
      "Peunaga Pasi",
      "Peunaga Rayeuk",
      "Pucok Reudeup",
      "Pulo Teungoh Ranto Panyang",
      "Ranto Panyang Barat",
      "Ranto Panyang Timur",
      "Ranub Dong",
      "Reudeup",
      "Sumber Batu",
      "Ujong Drien",
      "Ujong Tanjung",
      "Ujong Tanoh Darat"
    ]
  },
  {
    "kode": "11.05.08",
    "nama": "Pante Ceureumen",
    "luasKm2": 490.25,
    "penduduk2017": 11486,
    "jumlahGampong": 25,
    "alias": [
      "Pantai Ceureumen"
    ],
    "gampongs": [
      "Alue Keumang",
      "Babah Iseung",
      "Babah Krueng Tep Lep",
      "Babah Lueng",
      "Berdikari",
      "Canggai",
      "Gunong Tarok",
      "Jambak",
      "Keutambang",
      "Keude Suak Awe",
      "Krueng Beukah",
      "Lango",
      "Lawet",
      "Lhok Guci",
      "Lhok Sari",
      "Manjeng",
      "Meunaung Kinco",
      "Pante Ceureumen",
      "Pulo Teungoh Manyang",
      "Sawang Rambot",
      "Seumantok",
      "Seumara",
      "Sikundo",
      "Suak Awe",
      "Tegal Sari"
    ]
  },
  {
    "kode": "11.05.12",
    "nama": "Panton Reu",
    "luasKm2": 83.04,
    "penduduk2017": 6373,
    "jumlahGampong": 19,
    "gampongs": [
      "Antong",
      "Babah Krueng Manggie",
      "Baro Paya",
      "Blang Balee",
      "Blang Teungoh",
      "Cot Manggie",
      "Gampong Baro",
      "Gunung Mata Ie",
      "Kuala Manye",
      "Lek Lek",
      "Manggie",
      "Meutulang",
      "Mugo Cut",
      "Mugo Rayeuk",
      "Paya Baro Meuko",
      "Sibintang",
      "Tamping",
      "Tuwi Buya",
      "Ujong Raja"
    ]
  },
  {
    "kode": "11.05.05",
    "nama": "Samatiga",
    "luasKm2": 140.69,
    "penduduk2017": 15172,
    "jumlahGampong": 32,
    "gampongs": [
      "Alue Raya",
      "Cot Amun",
      "Cot Darat",
      "Cot Lampise",
      "Cot Mesjid",
      "Cot Pluh",
      "Cot Seulamat",
      "Cot Seumeureung",
      "Deuah",
      "Gampong Cot",
      "Gampong Ladang",
      "Gampong Teungoh",
      "Keureuseng",
      "Krueng Tinggai",
      "Kuala Bubon",
      "Leubok",
      "Leuken",
      "Lhok Bubon",
      "Mesjid Baro",
      "Pange",
      "Paya Lumpat",
      "Pinem",
      "Pucok Leung",
      "Rangkileh",
      "Reusak",
      "Suak Geudeubang",
      "Suak Pandan",
      "Suak Pante Breuh",
      "Suak Seuke",
      "Suak Seumaseh",
      "Suak Timah",
      "Ujong Nga"
    ]
  },
  {
    "kode": "11.05.03",
    "nama": "Sungai Mas",
    "luasKm2": 781.73,
    "penduduk2017": 3795,
    "jumlahGampong": 18,
    "gampongs": [
      "Drien Sibak",
      "Gaseu",
      "Geudong",
      "Gleung",
      "Gunong Buloh",
      "Kajeung",
      "Lancong",
      "Lubok Beutong",
      "Lueng Baro",
      "Pungki",
      "Ramitie",
      "Sakuy",
      "Sarah Perlak",
      "Sipot",
      "Tanoh Mirah",
      "Tungkop",
      "Tutut",
      "Tuwi Saya"
    ]
  },
  {
    "kode": "11.05.04",
    "nama": "Woyla",
    "luasKm2": 249.04,
    "penduduk2017": 13565,
    "jumlahGampong": 43,
    "gampongs": [
      "Alue Blang",
      "Alue Panyang",
      "Alue Sikaya",
      "Alue Sundak",
      "Aron Baroh",
      "Aron Tunong",
      "Bakat",
      "Blang Me",
      "Cot Keumundai",
      "Cot Lagan Bubon",
      "Cot Murong",
      "Cot Situah",
      "Darul Huda",
      "Drien Mangko",
      "Gempa Raya",
      "Glee Siblah",
      "Gunong Rambong",
      "Gunung Hampa",
      "Ie Itam Baroh",
      "Ie Itam Tunong",
      "Jawa",
      "Jawi",
      "Keuleumbah",
      "Kuala Bhee",
      "Lueng Buloh",
      "Lueng Jawa",
      "Lueng Tanoh Tho",
      "Lueng Teungku Yah",
      "Padang Jawa",
      "Panton",
      "Pasi Aceh",
      "Pasi Ara Kuala Batee",
      "Pasi Birah",
      "Pasi Lunak",
      "Pasi Pandan",
      "Paya Dua",
      "Paya Luah",
      "Pulo Ie",
      "Ranto Panyang",
      "Seumantok",
      "Suak Trieng",
      "Teumarom",
      "Tingkeum Panyang"
    ]
  },
  {
    "kode": "11.05.10",
    "nama": "Woyla Barat",
    "luasKm2": 123,
    "penduduk2017": 7751,
    "jumlahGampong": 24,
    "gampongs": [
      "Alue Keumuning",
      "Alue Leuhop",
      "Alue Permen",
      "Blang Cot Mameh",
      "Blang Cot Rubek",
      "Blang Luah Leuhop Mameh",
      "Cot Lagan Leuhop Mameh",
      "Cot Rambong",
      "Ie Sayang",
      "Karak",
      "Kulam Kaju",
      "Lhok Malee",
      "Lubuk Pasi Ara",
      "Lueng Baro",
      "Mon Pasong",
      "Napai",
      "Pasi Jeut",
      "Pasi Malee",
      "Pasi Mali",
      "Pasi Panyang",
      "Peuleukeung",
      "Simpang Keumaron",
      "Ule Pulo",
      "Ulei Pasi Ara"
    ]
  },
  {
    "kode": "11.05.11",
    "nama": "Woyla Timur",
    "luasKm2": 132.6,
    "penduduk2017": 4640,
    "jumlahGampong": 26,
    "gampongs": [
      "Alue Bilie",
      "Alue Empeuk",
      "Alue Kuyun",
      "Alue Meuganda",
      "Alue Seuralen",
      "Blang Dalam",
      "Blang Luah",
      "Blang Makmur",
      "Bukit Meugajah",
      "Cot Punti",
      "Gampong Baro",
      "Gampong Baro Woyla Timur",
      "Gunong Payang",
      "Keubeu Capang",
      "Lubuk Panyang",
      "Pasi Ara",
      "Pasi Janeng",
      "Paya Baro",
      "Paya Meugenderang",
      "Rambong",
      "Rambong Pinto",
      "Seuneubok Dalam",
      "Seuradeuk",
      "Tangkeh",
      "Teumiket Ranom",
      "Tuwi Empeuk"
    ]
  }
] as const;

export const KECAMATAN_ACEH_BARAT: readonly string[] = ACEH_BARAT_WILAYAH.map((k) => k.nama);

/** Menambahkan awalan "Gampong" hanya jika nama resmi belum mengandung awalan Gampong atau Kampung */
export function formatNamaGampong(rawNama: string): string {
  const trimmed = rawNama.trim();
  if (/^(gampong|kampung|kampong)\s+/i.test(trimmed)) {
    return trimmed;
  }
  return `Gampong ${trimmed}`;
}

/** Menghasilkan nilai unik "Gampong <Nama>, Kec. <Kecamatan>" untuk mencegah tabrakan nama gampong kembar antarkecamatan */
export function formatAsalGampong(rawNama: string, kecamatan: string): string {
  return `${formatNamaGampong(rawNama)}, Kec. ${kecamatan}`;
}

export const ALL_GAMPONG_ACEH_BARAT: readonly GampongOption[] = ACEH_BARAT_WILAYAH.flatMap((kec) => {
  const aliasText = kec.alias?.join(' ') ?? '';
  return kec.gampongs.map((rawNama) => {
    const labelGampong = formatNamaGampong(rawNama);
    const formattedValue = formatAsalGampong(rawNama, kec.nama);
    return {
      id: `${kec.kode}::${rawNama}`,
      rawNama,
      labelGampong,
      kecamatan: kec.nama,
      kodeKecamatan: kec.kode,
      formattedValue,
      searchText: `${rawNama} ${labelGampong} ${kec.nama} ${aliasText}`.toLowerCase(),
    };
  });
});

export function getKecamatanByName(name: string): KecamatanAcehBarat | undefined {
  const normalized = name.trim().toLowerCase();
  if (!normalized) return undefined;
  return ACEH_BARAT_WILAYAH.find(
    (k) =>
      k.nama.toLowerCase() === normalized ||
      k.alias?.some((a) => a.toLowerCase() === normalized)
  );
}

export function getGampongsByKecamatan(kecamatan: string): readonly GampongOption[] {
  const found = getKecamatanByName(kecamatan);
  if (!found) return [];
  return ALL_GAMPONG_ACEH_BARAT.filter((opt) => opt.kecamatan === found.nama);
}

/** Mencocokkan nilai berformat baru ("Gampong Suak Ribee, Kec. Johan Pahlawan") maupun format lama ("Gampong Suak Ribee") */
export function findGampongOptionByValue(value: string): GampongOption | undefined {
  const clean = value.trim();
  if (!clean) return undefined;

  const exact = ALL_GAMPONG_ACEH_BARAT.find(
    (opt) => opt.formattedValue.toLowerCase() === clean.toLowerCase()
  );
  if (exact) return exact;

  const kecMatch = clean.match(/^(.+?),\s*kec\.?\s+(.+)$/i);
  if (kecMatch) {
    const [, rawGampong, rawKec] = kecMatch;
    const targetKec = getKecamatanByName(rawKec);
    if (targetKec) {
      const gLower = rawGampong.trim().toLowerCase();
      return ALL_GAMPONG_ACEH_BARAT.find(
        (opt) =>
          opt.kecamatan === targetKec.nama &&
          (opt.labelGampong.toLowerCase() === gLower || opt.rawNama.toLowerCase() === gLower)
      );
    }
  }

  const lower = clean.toLowerCase();
  return ALL_GAMPONG_ACEH_BARAT.find(
    (opt) => opt.labelGampong.toLowerCase() === lower || opt.rawNama.toLowerCase() === lower
  );
}
