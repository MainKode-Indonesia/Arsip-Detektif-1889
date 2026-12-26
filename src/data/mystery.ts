import {
  CombinationRecipe,
  EvidenceItem,
  HiddenClueDef,
  LocationDef,
  LocationId,
  WitnessDef,
  WitnessId,
} from '../types/game';

export const CASE_TITLE = 'MISTERI LINGKARAN JAM 23:17';
export const CASE_SUBTITLE = 'Berkas Perkara No. 1889-B · Kediaman Lord Alistair Vance, Blackwood';
export const SAFE_CODE = '738';
export const CIPHER_TEXT = 'NRGH EUDQNDV WXMUXK WLJD GHODSDQ';
export const CIPHER_SHIFT = -3;

export const HIDDEN_CLUES: Record<string, HiddenClueDef> = {
  clue_jam_cepat: {
    id: 'clue_jam_cepat',
    title: 'Selisih Waktu 12 Menit',
    summary:
      'Goresan di balik pelat belakang jam saku tertulis "STASIUN = JAM - 12m". Karena jarum berhenti di 23:17, waktu kematian sesungguhnya adalah 23:05 waktu stasiun.',
    source: 'Inspeksi 3D: jam_saku',
    angleHint: 'Putar ke bagian belakang casing kuningan',
  },
  clue_kode_apotek: {
    id: 'clue_kode_apotek',
    title: 'Kode Lot Apotek C-409',
    summary:
      'Di dasar kaca botol berlabel Laudanum terukir kode "C-409 · J.C." — nomor pemesanan pribadi milik klinik Dr. Julian Corvus, bukan persediaan rumah tangga Vance.',
    source: 'Inspeksi 3D: botol_kaca',
    angleHint: 'Miringkan botol dan lihat dasar kaca bawah',
  },
  clue_lilin_kunci: {
    id: 'clue_lilin_kunci',
    title: 'Goresan Kawat & Lilin Segel',
    summary:
      'Sisi gerigi kunci kerangka dipenuhi goresan logam baru dan serpihan lilin segel merah. Pintu tidak dikunci dari dalam oleh korban, melainkan diputar dari luar dengan alat bantu.',
    source: 'Inspeksi 3D: kunci_kerangka',
    angleHint: 'Putar ke sisi kanan gerigi kunci',
  },
  clue_petunjuk_sandi: {
    id: 'clue_petunjuk_sandi',
    title: 'Kunci Pergeseran Silinder',
    summary:
      'Ukiran tersembunyi di punggung silinder sandi menyebutkan "CAESAR: -3". Setiap huruf pada telegram tersandi harus digeser mundur tiga langkah.',
    source: 'Inspeksi 3D: silinder_sandi',
    angleHint: 'Putar ke sisi belakang tabung kuningan',
  },
  clue_monogram_jc: {
    id: 'clue_monogram_jc',
    title: 'Monogram & Lumpur Kapur',
    summary:
      'Pada bagian bawah kancing manset perak terstempel "J.C. · 1885" lengkap dengan kerak tanah kapur putih yang hanya berasal dari rumah kaca taman selatan.',
    source: 'Inspeksi 3D: cufflink_perak',
    angleHint: 'Lihat bagian bawah palang pengunci perak',
  },
  clue_tiket_2245: {
    id: 'clue_tiket_2245',
    title: 'Catatan Balik Tiket 22:45',
    summary:
      'Di sisi belakang tiket kereta basah tertulis tinta tergesa: "22:45 — Peron 2". Seseorang yang membawa tiket ini sudah tiba empat puluh menit lebih awal dari pengakuannya.',
    source: 'Inspeksi 3D: tiket_kereta',
    angleHint: 'Balik tiket ke sisi belakang',
  },
  clue_racun_aconitum: {
    id: 'clue_racun_aconitum',
    title: 'Pembunuhan dengan Aconitum',
    summary:
      'Uji silang residu botol dan cangkir membuktikan kematian disebabkan ekstrak Aconitum (Monkshood) dosis tinggi yang disamarkan dengan aroma teh bergamot.',
    source: 'Kombinasi: botol_kaca + cangkir_teh',
  },
  clue_trik_ruang_terkunci: {
    id: 'clue_trik_ruang_terkunci',
    title: 'Rekonstruksi Ruang Terkunci',
    summary:
      'Kawat kuningan yang dilapisi lilin segel dapat menjepit pangkal kunci dari balik celah ventilasi atas pintu, mengunci ruangan dari luar tanpa meninggalkan bunyi kasar.',
    source: 'Kombinasi: kawat_halus + lilin_segel',
  },
  clue_skandal_corvus: {
    id: 'clue_skandal_corvus',
    title: 'Motif Skandal Pemalsuan',
    summary:
      'Lord Vance hendak menyerahkan berkas bukti pemalsuan sertifikat kematian dan perdagangan alkaloid gelap milik Dr. Corvus kepada Scotland Yard keesokan pagi.',
    source: 'Brankas Ruang Kerja (Kode 738)',
  },
};

export const EVIDENCE_ITEMS: Record<string, EvidenceItem> = {
  jam_saku: {
    id: 'jam_saku',
    name: 'Jam Saku Kuningan Vance',
    shortLabel: 'jam_saku',
    location: 'ruang_kerja',
    description:
      'Jam saku kuningan milik Lord Vance. Kaca cembungnya sedikit retak dan kedua jarum baja biru membeku tepat di angka 23:17.',
    analysisText:
      'Bagian dalam engsel menunjukkan tuas pemutar tidak patah oleh jatuh bebas; jam ini masih berbunyi normal sebelum sengaja dihentikan oleh benturan terarah.',
    hiddenClueId: 'clue_jam_cepat',
    artifact3d: 'jam_saku',
    hotspotNormal: [0, 0, -1],
    hotspotLabel: 'Pelat belakang casing',
    hotspotDetail: 'Terukir halus: "STASIUN = JAM - 12m" · Goresan samar: 23:05',
    tags: ['waktu', 'kuningan', 'tkp'],
  },
  cangkir_teh: {
    id: 'cangkir_teh',
    name: 'Cangkir Teh Bergamot',
    shortLabel: 'cangkir_teh',
    location: 'ruang_kerja',
    description:
      'Cangkir porselen bertepi emas yang setengah kosong. Aroma bergamot masih pekat, tetapi terdapat lapisan kebiruan tipis di tepi porselen.',
    analysisText:
      'Endapan kebiruan ini tidak larut dalam teh biasa. Baunya samar seperti almond pahit dan akar tanaman liar.',
    artifact3d: 'cangkir_teh',
    hotspotNormal: [0, 1, 0],
    hotspotLabel: 'Permukaan teh',
    hotspotDetail: 'Lapisan kristal biru pucat mengambang di tepi cangkir.',
    tags: ['racun', 'tkp'],
  },
  botol_kaca: {
    id: 'botol_kaca',
    name: 'Botol Kaca Laudanum Retak',
    shortLabel: 'botol_kaca',
    location: 'ruang_kerja',
    description:
      'Botol apotek cokelat kekuningan bertuliskan "Laudanum". Tutup gabusnya longgar dan menyisakan beberapa tetes cairan gelap berbau tajam.',
    analysisText:
      'Label depannya ditempel ulang dengan lem baru di atas kertas lama. Sisa cairan membentuk kristal jarum ketika mengering — khas ekstrak Aconitum, bukan opium Laudanum murni.',
    hiddenClueId: 'clue_kode_apotek',
    artifact3d: 'botol_kaca',
    hotspotNormal: [0, -1, 0],
    hotspotLabel: 'Dasar botol kaca',
    hotspotDetail: 'Ukiran pabrik apotek: "C-409 · J.C."',
    tags: ['racun', 'apotek'],
  },
  kunci_kerangka: {
    id: 'kunci_kerangka',
    name: 'Kunci Kerangka Kuningan',
    shortLabel: 'kunci_kerangka',
    location: 'ruang_kerja',
    description:
      'Kunci pintu ruang kerja yang ditemukan tergeletak di lantai bagian dalam, sekitar dua langkah dari daun pintu ek.',
    analysisText:
      'Leher kunci tampak baru diseka kain basah, tetapi gerigi bawahnya menyimpan bekas penjepitan logam tipis.',
    hiddenClueId: 'clue_lilin_kunci',
    artifact3d: 'kunci_kerangka',
    hotspotNormal: [1, 0, 0],
    hotspotLabel: 'Sisi gerigi kunci',
    hotspotDetail: 'Serpihan lilin segel merah dan goresan kawat kuningan segar.',
    tags: ['kunci', 'tkp'],
  },
  kawat_halus: {
    id: 'kawat_halus',
    name: 'Gulungan Kawat Kuningan Halus',
    shortLabel: 'kawat_halus',
    location: 'beranda_kaca',
    description:
      'Kawat tipis yang lazim dipakai mengikat batang anggrek, namun ujungnya dibengkokkan membentuk capit kecil selebar pangkal kunci pintu.',
    analysisText:
      'Di lekukan ujung capit terdapat noda minyak pelumas engsel pintu ruang kerja. Panjang totalnya cukup untuk menjangkau lubang kunci dari sisi celah ventilasi atas.',
    tags: ['alat', 'kunci'],
  },
  lilin_segel: {
    id: 'lilin_segel',
    name: 'Cakram Lilin Segel Merah',
    shortLabel: 'lilin_segel',
    location: 'ruang_pelayan',
    description:
      'Pecahan lilin segel merah gelap yang biasa dipakai menutup amplop rahasia, ditemukan di dekat tungku abu ruang pelayan.',
    analysisText:
      'Bagian tepinya berlekuk seperti bekas tekanan kawat silinder tipis, bukan stempel surat. Seseorang memakai lilin lunak untuk mencengkeram atau meredam gesekan logam.',
    artifact3d: 'lilin_segel',
    hotspotNormal: [0, 1, 0],
    hotspotLabel: 'Lekukan stempel',
    hotspotDetail: 'Bekas alur kawat tipis melintang di permukaan lilin.',
    tags: ['kunci', 'alat'],
  },
  silinder_sandi: {
    id: 'silinder_sandi',
    name: 'Silinder Sandi Telegraf',
    shortLabel: 'silinder_sandi',
    location: 'perpustakaan',
    description:
      'Tabung kuningan kecil dengan cincin huruf alfabet berputar yang tersembunyi di balik jilid buku navigasi laut.',
    analysisText:
      'Cincin hurufnya dapat diputar untuk menggeser abjad. Tabung kuningan ini tampak menyimpan ukiran halus di salah satu sisinya.',
    hiddenClueId: 'clue_petunjuk_sandi',
    artifact3d: 'silinder_sandi',
    hotspotNormal: [0, 0, -1],
    hotspotLabel: 'Cincin belakang silinder',
    hotspotDetail: 'Ukiran kode: "CAESAR: -3"',
    tags: ['sandi', 'brankas'],
  },
  telegram_sobek: {
    id: 'telegram_sobek',
    name: 'Sobekan Telegram Tersandi',
    shortLabel: 'telegram_sobek',
    location: 'perpustakaan',
    description: `Lembar telegram bertanggal 14 November 1889 yang robek separuh. Pesan utamanya berbunyi: "${CIPHER_TEXT}".`,
    analysisText:
      'Format lima kata ini jelas memakai pola substitusi geser huruf klasik.',
    tags: ['sandi', 'brankas'],
  },
  cufflink_perak: {
    id: 'cufflink_perak',
    name: 'Kancing Manset Perak',
    shortLabel: 'cufflink_perak',
    location: 'beranda_kaca',
    description:
      'Satu buah kancing manset perak segi delapan yang terbenam sebagian di tanah lembap dekat pot tanaman Aconitum.',
    analysisText:
      'Permukaan luarnya teroksidasi ringan dan bercampur bubuk kapur putih.',
    hiddenClueId: 'clue_monogram_jc',
    artifact3d: 'cufflink_perak',
    hotspotNormal: [0, -1, 0],
    hotspotLabel: 'Palang pengunci bawah',
    hotspotDetail: 'Stempel: "J.C. · 1885" & kerak kapur putih taman selatan.',
    tags: ['identitas', 'tanah'],
  },
  tiket_kereta: {
    id: 'tiket_kereta',
    name: 'Tiket Kereta Blackwood (Basah)',
    shortLabel: 'tiket_kereta',
    location: 'dermaga_kabut',
    description:
      'Potongan tiket kelas satu rute Kota–Blackwood yang basah kuyup di bawah bangku batu dermaga. Cap tanggal menunjukkan 14 November 1889.',
    analysisText:
      'Lubang pelubang karcis berasal dari gerbong malam. Tinta bagian depannya kabur terkena hujan.',
    hiddenClueId: 'clue_tiket_2245',
    artifact3d: 'tiket_kereta',
    hotspotNormal: [0, 0, -1],
    hotspotLabel: 'Sisi belakang tiket',
    hotspotDetail: 'Tulisan tinta: "22:45 — Peron 2 (Bukan 23:25!)"',
    tags: ['alibi', 'waktu'],
  },
  log_bel: {
    id: 'log_bel',
    name: 'Catatan Papan Bel & Kunci',
    shortLabel: 'log_bel',
    location: 'ruang_pelayan',
    description:
      'Buku log mekanik di koridor pelayan. Tercatat bel ruang kerja berbunyi singkat pukul 23:03 waktu stasiun, lalu senyap total.',
    analysisText:
      'Menarik sekali: bel berbunyi 23:03 waktu stasiun — tepat 14 menit sebelum jam saku Vance menunjuk 23:17. Ini cocok sempurna bila jam saku Vance berjalan +12 menit lebih cepat (23:05 nyata).',
    tags: ['waktu', 'alibi'],
  },
  nota_apotek: {
    id: 'nota_apotek',
    name: 'Nota Pengiriman Apotek',
    shortLabel: 'nota_apotek',
    location: 'dermaga_kabut',
    description:
      'Faktur kertas minyak dari Apotek St. Jude bertanda nomor lot C-409 untuk pembelian "tincture aconitine & digitalis".',
    analysisText:
      'Kolom penerima ditandatangani dengan paraf melingkar berujung runcing — cocok dengan gaya tanda tangan Dr. Julian Corvus pada berkas medis keluarga Vance.',
    tags: ['apotek', 'motif', 'racun'],
  },
  dokumen_skandal: {
    id: 'dokumen_skandal',
    name: 'Berkas Skandal & Wasiat Asli',
    shortLabel: 'dokumen_skandal',
    location: 'ruang_kerja',
    description:
      'Amplop kulit hitam dari dalam brankas 738 berisi salinan sertifikat kematian palsu dan draf laporan Lord Vance ke Scotland Yard.',
    analysisText:
      'Tiga pasien kaya di panti rawat Blackwood meninggal akibat overdosis alkaloid dengan tanda tangan Dr. Julian Corvus. Surat wasiat asli tetap mewariskan harta kepada Elena Vance.',
    hiddenClueId: 'clue_skandal_corvus',
    tags: ['motif', 'brankas'],
    craftableOnly: true,
  },
  // ---- Crafted / Combined Evidence ----
  residu_aconitum: {
    id: 'residu_aconitum',
    name: 'Hasil Uji Silang Aconitum',
    shortLabel: 'residu_aconitum',
    description:
      'Kesimpulan kimiawi: kristal biru dari cangkir teh identik dengan cairan palsu dalam botol berlabel Laudanum — racun ekstrak Aconitum murni.',
    analysisText:
      'Aconitum memperlambat denyut jantung dalam 5–8 menit. Tidak ada orang awam yang mampu memurnikannya dari tanaman rumah kaca tanpa keahlian medis dan farmakologi.',
    hiddenClueId: 'clue_racun_aconitum',
    tags: ['racun', 'kunci_utama'],
    craftableOnly: true,
  },
  rekonstruksi_kunci: {
    id: 'rekonstruksi_kunci',
    name: 'Rekonstruksi Mekanisme Kunci',
    shortLabel: 'rekonstruksi_kunci',
    description:
      'Rangkaian capit kawat kuningan berlapis lilin segel merah. Panjang dan lengkungannya pas sempurna untuk memutar kunci ruang kerja dari luar.',
    analysisText:
      'Teka-teki "ruang terkunci dari dalam" terpatahkan secara ilmiah. Pelaku keluar, mengunci pintu dengan kawat dari celah ventilasi, lalu menjatuhkan kunci ke dalam ruangan.',
    hiddenClueId: 'clue_trik_ruang_terkunci',
    tags: ['kunci', 'kunci_utama'],
    craftableOnly: true,
  },
  sandi_terbaca: {
    id: 'sandi_terbaca',
    name: 'Dekripsi Telegram Brankas',
    shortLabel: 'sandi_terbaca',
    description:
      'Silinder kuningan diselaraskan pada geseran -3. Teks tersandi terurai menjadi: "KODE BRANKAS TUJUH TIGA DELAPAN".',
    analysisText:
      'Isi dekripsi merujuk pada sebuah brankas besi tiga angka.',
    tags: ['sandi', 'brankas'],
    craftableOnly: true,
  },
  jejak_kedatangan: {
    id: 'jejak_kedatangan',
    name: 'Bukti Kedatangan Awal J.C.',
    shortLabel: 'jejak_kedatangan',
    description:
      'Pasangan tiket kereta 22:45 dan kancing manset "J.C." berlumpur kapur membuktikan Dr. Corvus berbohong soal waktu kedatangannya pukul 23:25.',
    analysisText:
      'Ia masuk lewat gerbang dermaga, memetik Aconitum di rumah kaca, lalu naik ke ruang kerja sekitar pukul 22:55 — tepat sebelum bel 23:03 dan jam berhenti 23:05.',
    tags: ['alibi', 'kunci_utama'],
    craftableOnly: true,
  },
  berkas_motif: {
    id: 'berkas_motif',
    name: 'Dossier Motif Lengkap',
    shortLabel: 'berkas_motif',
    description:
      'Keterkaitan antara nota apotek C-409 dan berkas skandal sertifikat palsu membuktikan motif pembunuhan berencana tanpa keraguan sedikit pun.',
    analysisText:
      'Lord Vance hendak menyerahkan seluruh bukti kepada Scotland Yard pagi berikutnya. Hanya Dr. Corvus yang akan kehilangan kebebasan dan nyawanya jika Vance tetap hidup.',
    tags: ['motif', 'kunci_utama'],
    craftableOnly: true,
  },
};

export const COMBINATION_RECIPES: CombinationRecipe[] = [
  {
    itemA: 'botol_kaca',
    itemB: 'cangkir_teh',
    resultId: 'residu_aconitum',
    message:
      'Anda mengendapkan tetesan dari botol_kaca bersama kerak biru di cangkir_teh. Reaksi warna identik: kedua residu berasal dari ekstrak Aconitum (Monkshood) dosis mematikan.',
    grantsHiddenClueId: 'clue_racun_aconitum',
  },
  {
    itemA: 'kawat_halus',
    itemB: 'lilin_segel',
    resultId: 'rekonstruksi_kunci',
    message:
      'Anda melapisi capit kawat_halus dengan lilin_segel hangat. Alurnya cocok persis dengan jejak di kunci_kerangka — misteri ruang terkunci dari dalam telah terpatahkan!',
    grantsHiddenClueId: 'clue_trik_ruang_terkunci',
  },
  {
    itemA: 'silinder_sandi',
    itemB: 'telegram_sobek',
    resultId: 'sandi_terbaca',
    message:
      'Anda memutar cincin silinder_sandi mundur tiga langkah (-3) di atas baris telegram_sobek. Huruf-huruf acak menyatu menjadi kalimat jelas: "KODE BRANKAS TUJUH TIGA DELAPAN" (738).',
  },
  {
    itemA: 'tiket_kereta',
    itemB: 'cufflink_perak',
    resultId: 'jejak_kedatangan',
    message:
      'Anda menyandingkan tiket_kereta 22:45 dengan cufflink_perak "J.C." yang berkerak kapur. Jalur pergerakan pelaku dari dermaga → rumah kaca → ruang kerja kini tak terbantahkan.',
  },
  {
    itemA: 'dokumen_skandal',
    itemB: 'nota_apotek',
    resultId: 'berkas_motif',
    message:
      'Anda menyatukan berkas skandal sertifikat palsu dengan nota apotek C-409. Seluruh rantai motif, alat, dan waktu kini terkunci rapat bak mekanisme jam Swiss.',
  },
];

export const LOCATIONS: Record<LocationId, LocationDef> = {
  ruang_kerja: {
    id: 'ruang_kerja',
    name: 'Ruang Kerja Lord Vance (TKP)',
    shortName: 'Ruang Kerja',
    intro:
      'Aroma kayu ek basah bercampur udara dingin. Pintu masuk tadi ditemukan terkunci dari dalam, sementara kabut London menempel di kaca jendela barat.',
    atmosphere:
      'Cahaya lampu minyak menyorot tengah ruangan. Terlihat meja mahoni besar, sebuah nampan perak di sampingnya, perapian dingin, pintu ek berat, serta lemari besi tertutup di sudut. Sisi timur menuju perpustakaan, koridor bawah menuju ruang pelayan.',
    exits: ['perpustakaan', 'ruang_pelayan', 'beranda_kaca'],
    witnesses: ['dr_corvus'],
    objects: [
      {
        id: 'meja',
        aliases: ['meja', 'meja_mahoni', 'jam', 'jam_saku'],
        label: 'Meja mahoni',
        examineText:
          'Di atas meja mahoni Anda melihat dan mengamankan jam saku kuningan milik Lord Vance yang berhenti pada pukul 23:17. Di samping meja juga terdapat sebuah nampan perak yang layak diperiksa.',
        grantsItemId: 'jam_saku',
      },
      {
        id: 'nampan',
        aliases: ['nampan', 'perak', 'nampan_perak', 'teh', 'cangkir'],
        label: 'Nampan perak',
        examineText:
          'Di atas nampan perak berdiri poci teh dingin dan cangkir porselen berkerak kristal biru pucat yang tak lazim. Anda mengamankan cangkir_teh sebagai bukti.',
        grantsItemId: 'cangkir_teh',
      },
      {
        id: 'perapian',
        aliases: ['perapian', 'abu', 'botol', 'botol_kaca', 'laudanum'],
        label: 'Perapian dingin',
        examineText:
          'Di balik kaki kursi dekat perapian tersembunyi botol_kaca cokelat berlabel "Laudanum". Tutup gabusnya baru saja dibuka dan menyisakan bau pahit tajam.',
        grantsItemId: 'botol_kaca',
      },
      {
        id: 'pintu',
        aliases: ['pintu', 'kunci', 'kunci_kerangka', 'ventilasi', 'lubang_kunci'],
        label: 'Pintu ek',
        examineText:
          'Tepat di balik daun pintu tergeletak kunci_kerangka kuningan. Menariknya, kisi ventilasi kecil tepat di atas kusen tampak baru saja tersentuh debu jari. Anda mengambil kunci_kerangka.',
        grantsItemId: 'kunci_kerangka',
      },
      {
        id: 'brankas',
        aliases: ['brankas', 'peti', 'lemari_besi'],
        label: 'Lemari besi sudut',
        examineText:
          'Brankas besi mahoni terkunci rapat dengan tiga roda angka (0-9).',
      },
    ],
  },
  perpustakaan: {
    id: 'perpustakaan',
    name: 'Perpustakaan Timur',
    shortName: 'Perpustakaan',
    intro:
      'Rak-rak tinggi penuh atlas laut, jurnal botani, dan kronometer tua menjulang ke langit-langit. Lampu minyak berdesis pelan di meja baca Lady Elena.',
    atmosphere:
      'Sebuah rak buku tinggi memenuhi dinding timur. Di sudut ruangan berdiri meja catur kayu tua di bawah cahaya lampu minyak.',
    exits: ['ruang_kerja', 'ruang_pelayan'],
    witnesses: ['elena'],
    objects: [
      {
        id: 'rak_buku',
        aliases: ['rak', 'rak_buku', 'buku', 'atlas', 'silinder', 'silinder_sandi'],
        label: 'Rak buku tinggi',
        examineText:
          'Di balik jilid buku navigasi "Arus Pasang Selat 1882" Anda menemukan sebuah silinder_sandi kuningan dengan cincin huruf berputar yang masih dingin.',
        grantsItemId: 'silinder_sandi',
      },
      {
        id: 'meja_catur',
        aliases: ['catur', 'meja_catur', 'telegram', 'telegram_sobek', 'sobekan'],
        label: 'Meja catur',
        examineText: `Terselip di bawah bidak kuda hitam terdapat telegram_sobek berbunyi: "${CIPHER_TEXT}". Tinta stempelnya masih berbau karbon segar.`,
        grantsItemId: 'telegram_sobek',
      },
    ],
  },
  beranda_kaca: {
    id: 'beranda_kaca',
    name: 'Rumah Kaca (Konservatori)',
    shortName: 'Rumah Kaca',
    intro:
      'Udara lembap beraroma tanah basah dan daun remuk. Uap kabut menempel pada kubah kaca besar yang menghadap langsung ke taman selatan dan dermaga.',
    atmosphere:
      'Barisan pot tanaman berjajar di sepanjang lantai batu lembap. Di dekat pintu samping tampak sebuah keranjang perkakas kebun.',
    exits: ['ruang_kerja', 'ruang_pelayan', 'dermaga_kabut'],
    witnesses: ['clara'],
    objects: [
      {
        id: 'pot_aconitum',
        aliases: ['pot', 'tanaman', 'aconitum', 'monkshood', 'cufflink', 'cufflink_perak', 'lumpur'],
        label: 'Deretan pot tanaman',
        examineText:
          'Tiga tangkai tanaman beracun Aconitum baru dipangkas malam ini. Saat membungkuk memeriksa tanah kapur putih di dekat pot, kilatan logam menarik mata Anda: sebuah cufflink_perak terbenam di lumpur!',
        grantsItemId: 'cufflink_perak',
        unlocksLocation: 'dermaga_kabut',
      },
      {
        id: 'keranjang',
        aliases: ['keranjang', 'perkakas', 'kawat', 'kawat_halus'],
        label: 'Keranjang perkakas',
        examineText:
          'Di antara gunting pangkas terdapat gulungan kawat_halus kuningan yang sebagian sudah dipotong dan dibentuk seperti capit kecil. Jejaknya mengarah keluar ke dermaga_kabut.',
        grantsItemId: 'kawat_halus',
        unlocksLocation: 'dermaga_kabut',
      },
    ],
  },
  ruang_pelayan: {
    id: 'ruang_pelayan',
    name: 'Koridor & Ruang Pelayan',
    shortName: 'Ruang Pelayan',
    intro:
      'Dinding kayu sederhana berderet dengan papan lonceng panggilan tembaga dari seluruh kamar atas. Bara kecil masih memerah di tungku pemanas.',
    atmosphere:
      'Papan lonceng tua menempel di samping pintu, sementara tungku pemanas di sudut ruangan menyisakan kotak abu besi.',
    exits: ['ruang_kerja', 'perpustakaan', 'beranda_kaca'],
    witnesses: ['marcus'],
    objects: [
      {
        id: 'papan_bel',
        aliases: ['bel', 'papan_bel', 'log', 'log_bel', 'buku_log'],
        label: 'Papan bel dinding',
        examineText:
          'Di samping papan lonceng terbuka buku catatan mekanik. Menurut jam dinding ruang pelayan yang terkalibrasi dengan stasiun, lonceng ruang kerja berdering singkat pada 23:03 — bukan 23:17. Anda menyalin log_bel.',
        grantsItemId: 'log_bel',
      },
      {
        id: 'tungku',
        aliases: ['tungku', 'abu', 'lilin', 'lilin_segel'],
        label: 'Tungku pemanas',
        examineText:
          'Setengah terbakar di tepi kotak abu, Anda menyelamatkan cakram lilin_segel merah gelap yang menyisakan alur cetakan kawat logam tipis.',
        grantsItemId: 'lilin_segel',
      },
    ],
  },
  dermaga_kabut: {
    id: 'dermaga_kabut',
    name: 'Taman Selatan & Dermaga Kabut',
    shortName: 'Dermaga Kabut',
    intro:
      'Air sungai hitam menepuk tiang dermaga kayu dalam diam. Kabut tebal menyembunyikan lampu seberang, hanya suara peluit kereta kejauhan yang sesekali terdengar.',
    atmosphere:
      'Jejak kaki basah berakhir di dekat bangku batu lembap dan sebuah pos jaga tua yang pintunya setengah terbuka.',
    exits: ['beranda_kaca'],
    witnesses: [],
    lockedByFlag: 'dock_unlocked',
    lockedMessage:
      'Jalan taman selatan terlalu gelap dan penuh jejak kabur. Periksa pot tanaman atau keranjang perkakas di beranda_kaca terlebih dahulu untuk menelusuri arah jejak kapur.',
    objects: [
      {
        id: 'bangku',
        aliases: ['bangku', 'tiket', 'tiket_kereta', 'karcis'],
        label: 'Bangku batu',
        examineText:
          'Di bawah celah bangku batu terjepit tiket_kereta kelas satu rute Kota–Blackwood bertanggal malam ini. Tinta bagian depannya buram, tetapi sisi sebaliknya tampak bertulisan.',
        grantsItemId: 'tiket_kereta',
      },
      {
        id: 'pos_jaga',
        aliases: ['pos', 'pos_jaga', 'telegraf', 'nota', 'nota_apotek', 'faktur'],
        label: 'Pos jaga tua',
        examineText:
          'Terselip di balik kotak isolasi kayu di meja dalam pos jaga ada nota_apotek dari Apotek St. Jude bernomor lot C-409 untuk pembelian ekstrak aconitine dan digitalis.',
        grantsItemId: 'nota_apotek',
      },
    ],
  },
};

export const WITNESSES: Record<WitnessId, WitnessDef> = {
  dr_corvus: {
    id: 'dr_corvus',
    name: 'Dr. Julian Corvus',
    role: 'Dokter pribadi keluarga Vance',
    location: 'ruang_kerja',
    intro:
      'Seorang pria tinggi bermantel wol gelap. Kacamata berbingkai emasnya memantulkan cahaya lampu meja tanpa memperlihatkan gerak mata gelisah.',
    alibiSummary: 'Mengklaim tiba dari klinik pukul 23:25 saat kabut tebal.',
    dialogue: {
      alibi:
        '"Saya meninggalkan klinik kota dengan kereta paling malam dan baru menjejakkan kaki di rumah ini pukul 23:25, Tuan Detektif. Lord Vance sudah tiada — jam sakunya sendiri berhenti di 23:17."',
      korban:
        '"Alistair keras kepala dan jantungnya kian rapuh. Tidak mengherankan bila dosis Laudanum yang terlalu kuat ditambah kegelisahan malam membuatnya kolaps."',
      malam:
        '"Pintu terkunci dari dalam. Sebagai seorang ilmuwan, kesimpulan paling sederhana biasanya yang paling benar: kelelahan atau keputusan tragis beliau sendiri."',
      defaultReply:
        '"Maaf, saya seorang dokter, bukan pendongeng. Jika Anda memiliki bukti konkret, tunjukkan saja."',
      evidenceReplies: {
        jam_saku: {
          text: '"Hanya jam tua yang berhenti di 23:17... Tunggu, mengapa Anda menatap bagian belakang pelatnya begitu lama?" Jarinya mengetuk pelan gagang tas kulitnya.',
          pressureLevel: 1,
        },
        tiket_kereta: {
          text: '"Tiket? Banyak penumpang turun di Blackwood malam ini." Namun jakunnya turun berat ketika mata Anda mengarah ke catatan waktu 22:45 di sisi balik tiket.',
          pressureLevel: 2,
        },
        cufflink_perak: {
          text: '"Kancing perak biasa. Milik saya? Saya... mungkin menjatuhkannya kemarin." Warna wajahnya memucat ketika Anda menyebut kapur putih rumah kaca.',
          pressureLevel: 2,
        },
        botol_kaca: {
          text: '"Laudanum standar apotek." Bibirnya mengatup rapat saat Anda menyinggung kode pabrik di bagian bawah botol kaca itu.',
          pressureLevel: 1,
        },
        nota_apotek: {
          text: '"Siapa yang mengizinkan Anda membongkar arsip pengiriman medis saya?!" Untuk pertama kalinya, suara tenangnya retak tajam.',
          grantsHiddenClueId: 'clue_skandal_corvus',
          pressureLevel: 3,
        },
        dokumen_skandal: {
          text: 'Keheningan pekat jatuh di ruang kerja. Dr. Corvus memandang amplop hitam itu seolah melihat bayangan tiang gantungan. "Alistair tak pernah mengerti biaya riset..."',
          pressureLevel: 4,
        },
        rekonstruksi_kunci: {
          text: '"Kawat berlapis lilin? Sungguh imajinasi teatrikal!" Namun ia tak berani menatap lubang ventilasi di atas pintu ek.',
          pressureLevel: 3,
        },
      },
    },
  },
  elena: {
    id: 'elena',
    name: 'Lady Elena Vance',
    role: 'Keponakan & ahli waris utama',
    location: 'perpustakaan',
    intro:
      'Berdiri di dekat perapian perpustakaan sambil menggenggam buku catatan bersampul kulit hijau tua. Sorot matanya tajam sekaligus letih.',
    alibiSummary: 'Membaca di perpustakaan dari 22:30 hingga 23:30.',
    dialogue: {
      alibi:
        '"Saya di perpustakaan sejak setengah sebelas malam. Marcus bisa mengonfirmasi lampu ruangan ini tak pernah padam. Saya mendengar langkah cepat menuruni tangga belakang sekitar pukul 23:10 waktu stasiun."',
      korban:
        '"Paman Alistair memang eksentrik — ia selalu menyetel seluruh jam sakunya dua belas menit lebih cepat dari jam stasiun agar tak pernah terlambat naik kereta."',
      malam:
        '"Ia tidak pernah percaya Dr. Corvus belakangan ini. Seminggu lalu ia mengunci dokumen panti rawat di dalam brankas besi."',
      defaultReply:
        '"Tanyakan hal yang membantu menemukan siapa yang merenggut paman saya. Saya takkan menyembunyikan apa pun mengenai beliau."',
      evidenceReplies: {
        jam_saku: {
          text: '"Ah, itu jam kesayangannya! Paman selalu membanggakan selisih dua belas menit itu — menurut beliau dunia modern bergerak terlalu lambat."',
          grantsHiddenClueId: 'clue_jam_cepat',
          pressureLevel: 0,
        },
        dokumen_skandal: {
          text: '"Astaga... nama ayah saya ada di daftar pasien panti rawat itu! Dr. Corvus bilang jantung ayah saya lemah..." Tangannya gemetar menahan amarah.',
          pressureLevel: 1,
        },
        telegram_sobek: {
          text: '"Itu bukan tulisan Paman. Sekretaris beliau, Clara, memegang sandi telegraf keluarga — mungkin silinder kuningan di rak navigasi bisa membukanya."',
          pressureLevel: 0,
        },
      },
    },
  },
  marcus: {
    id: 'marcus',
    name: 'Marcus Thorne',
    role: 'Kepala pelayan (22 tahun mengabdi)',
    location: 'ruang_pelayan',
    intro:
      'Bahu tegak dengan rompi hitam rapi, namun kedua tangannya bergetar samar ketika merapikan kunci cadangan di atas meja.',
    alibiSummary: 'Mengunci pintu utama pukul 22:00 & berjaga di ruang pelayan.',
    dialogue: {
      alibi:
        '"Pintu depan sudah saya kunci sejak pukul sepuluh. Tetapi... saya melihat seseorang berkacamata emas melintas di dekat pintu belakang rumah kaca sebelum pukul sebelas malam. Saya mengira itu halusinasi kabut."',
      korban:
        '"Tuan Besar baik kepada kami semua. Tadi sore beliau menyerahkan lilin segel merah dan berpesan jangan ada yang mengganggu hingga besok pagi."',
      malam:
        '"Bel ruang kerja berdering sekali pada pukul 23:03 waktu stasiun — pendek dan terputus, seperti disentak tergesa."',
      defaultReply:
        '"Saya hanya tahu jadwal rumah ini, Tuan. Tapi log papan bel tidak pernah berbohong."',
      evidenceReplies: {
        lilin_segel: {
          text: '"Ya, itu lilin dari meja kerja Tuan Besar. Namun anehnya, Dr. Corvus sempat meminta sedikit lilin hangat dari tungku sekitar pukul sebelas lebih lima."',
          setsFlag: 'marcus_saw_wax',
          pressureLevel: 1,
        },
        dokumen_skandal: {
          text: '"Demi Tuhan... saya kira rumor di kota hanya isapan jempol! Apakah saya harus memperingatkan Inspektur Lestrade sekarang juga, atau kita diam agar pelaku tidak kabur?"',
          setsFlag: 'dilemma_inspector_ready',
          pressureLevel: 2,
        },
        cufflink_perak: {
          text: '"Kancing perak itu milik Dr. Corvus! Beliau mengenakannya setiap kali datang makan malam sejak 1885."',
          pressureLevel: 1,
        },
      },
    },
  },
  clara: {
    id: 'clara',
    name: 'Clara Ashford',
    role: 'Sekretaris & kriptografer ekspedisi',
    location: 'beranda_kaca',
    intro:
      'Duduk di bangku besi rumah kaca dengan mantel tipis. Jari telunjuknya bernoda tinta biru tua.',
    alibiSummary: 'Menyelesaikan inventaris di lantai bawah sampai 23:30.',
    dialogue: {
      alibi:
        '"Saya menyalin daftar barang di lantai bawah, lalu mampir ke rumah kaca untuk menutup jendela angin. Saya tidak masuk ke ruang kerja malam ini."',
      korban:
        '"Lord Vance sedang bersiap mengirim berkas penting ke Scotland Yard. Ia menyembunyikan sandi brankasnya di dalam telegram tersandi dengan metode Caesar."',
      malam:
        '"Saya... tidak berani bertanya mengapa ada orang lain meminta saya mengetik pesan pengalihan perhatian sore tadi."',
      defaultReply:
        '"Suasana rumah ini membuat saya sesak. Tolong bicaralah langsung pada intinya."',
      evidenceReplies: {
        telegram_sobek: {
          text: 'Wajahnya menegang. "Baiklah... Dr. Corvus melunasi utang pengobatan adik saya dan memaksa saya menyalin pesan itu. Saya tidak tahu ia akan membunuh Lord Vance! Tolong... apakah Anda akan melaporkan saya atau melindungi saya agar saya bisa bersaksi penuh?"',
          setsFlag: 'dilemma_clara_ready',
          pressureLevel: 2,
        },
        sandi_terbaca: {
          text: '"Anda sudah memecahkan kodenya... 738. Buka brankas di ruang kerja sebelum Dr. Corvus sempat menghancurkan isinya! Dan putuskan nasib saya: lindungi atau laporkan."',
          setsFlag: 'dilemma_clara_ready',
          pressureLevel: 3,
        },
        kawat_halus: {
          text: '"Kawat anggrek itu hilang dari keranjang sekitar pukul sepuluh malam. Dr. Corvus sempat menanyakan tempat penyimpanan kawat lentur saat lewat di koridor."',
          pressureLevel: 1,
        },
      },
    },
  },
};

export const INITIAL_LOCATION: LocationId = 'ruang_kerja';
export const LOCATION_ORDER: LocationId[] = [
  'ruang_kerja',
  'perpustakaan',
  'ruang_pelayan',
  'beranda_kaca',
  'dermaga_kabut',
];
export const WITNESS_LIST: WitnessId[] = ['dr_corvus', 'elena', 'marcus', 'clara'];
