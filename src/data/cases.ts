import {
  CASE_SUBTITLE,
  CASE_TITLE,
  CIPHER_SHIFT,
  CIPHER_TEXT,
  COMBINATION_RECIPES,
  EVIDENCE_ITEMS,
  HIDDEN_CLUES,
  INITIAL_LOCATION,
  LOCATION_ORDER,
  LOCATIONS,
  SAFE_CODE,
  WITNESS_LIST,
  WITNESSES,
} from './mystery';
import { CaseDef, CaseId, GameState } from '../types/game';

const CASE_1_JAM_2317: CaseDef = {
  id: 'jam_2317',
  number: 1,
  title: CASE_TITLE,
  subtitle: CASE_SUBTITLE,
  difficulty: 'Menantang',
  shortPremise:
    'Lord Alistair Vance tewas di ruang kerja terkunci dari dalam. Jam saku kuningan berhenti di 23:17.',
  asciiEmblem: `
┌───────────────────┐
│    .---.   12     │
│   /  |  \\         │
│ 9 |  o---+-- 3    │
│   \\     /         │
│    '---'   6      │
│   [ 23 : 17 ]     │
└───────────────────┘`.trim(),
  initialLocation: INITIAL_LOCATION,
  initialUnlockedLocations: ['ruang_kerja', 'ruang_pelayan'],
  initialInventory: [],
  introParagraph:
    'Malam berkabut, 14 November 1889. Lord Alistair Vance ditemukan tak bernyawa di dalam ruang kerja lantai dua yang terkunci dari dalam. Jam saku kuningan miliknya berhenti pada pukul 23:17.',
  finalObjective:
    'Ungkap kebenaran di balik kematian Lord Alistair Vance dan dakwa pelakunya.',
  prologue: {
    visitorName: 'Lady Elena Vance',
    visitorRole: 'Keponakan almarhum Lord Alistair Vance',
    locationLabel: 'Kantor Detektif Pribadi · London, 14 November 1889',
    arrivalNarration:
      'Hujan gerimis membasahi kaca jendela kantor Anda ketika seorang wanita bermantel hitam mengetuk pintu dengan tergesa-gesa. Wajahnya pucat, sarung tangannya masih lembap oleh kabut sungai Thames. Ia memperkenalkan diri sebagai Lady Elena Vance, keponakan Lord Alistair Vance.',
    openingLine:
      '"Maafkan saya datang selarut ini, Tuan Detektif. Paman saya... Lord Alistair Vance ditemukan tewas malam ini di ruang kerja lantai dua kediaman Blackwood. Pintu itu terkunci dari dalam, polisi menganggapnya wajar, tetapi saya yakin ada yang janggal. Jam sakunya berhenti pada pukul 23:17. Tolong bantu saya."',
    aiContext: [
      'Nama Anda: Lady Elena Vance, keponakan almarhum Lord Alistair Vance dari kediaman Blackwood.',
      'Waktu & tempat: Malam berkabut 14 November 1889. Anda datang langsung ke kantor detektif swasta ini setelah meninggalkan polisi di Blackwood.',
      'Yang Anda ketahui secara nyata:',
      '- Lord Alistair Vance ditemukan tewas di ruang kerja lantai dua yang pintunya terkunci dari dalam.',
      '- Jam saku kuningan milik paman Anda berhenti pada pukul 23:17.',
      '- Malam itu di rumah Blackwood ada Dr. Julian Corvus (dokter pribadi paman yang katanya tiba lewat jam 23:25), Marcus (kepala pelayan yang melayani rumah bertahun-tahun), dan Clara Ashford (sekretaris pribadi paman).',
      '- Inspektur Lestrade dari Scotland Yard sudah dihubungi, tetapi Anda merasa polisi terlalu cepat ingin menutup perkara sebagai serangan jantung biasa.',
      '- Paman Anda sempat tampak gelisah sejak dua hari terakhir mengenai urusan berkas penting di ruang kerjanya, namun tidak menjelaskan rinciannya kepada Anda.',
      '- Ada ruang kerja, perpustakaan, ruang pelayan, beranda kaca, dan dermaga kabut di area Blackwood.',
      'Yang TIDAK Anda ketahui: Anda sama sekali tidak tahu siapa pembunuhnya, tidak tahu apakah ada racun, tidak tahu kode brankas, tidak tahu isi telegram/sandi, dan tidak tahu detail barang bukti tersembunyi.',
      'Sikap Anda: Cemas, sopan, berduka tetapi teguh ingin kebenaran terungkap. Kereta kuda Anda menunggu di luar untuk mengantar detektif ke Blackwood.',
    ].join('\n'),
  },
  cipherText: CIPHER_TEXT,
  cipherShift: CIPHER_SHIFT,
  cipherSolutionKeyword: 'TUJUH TIGA DELAPAN',
  cipherResultItemId: 'sandi_terbaca',
  vault: {
    locationId: 'ruang_kerja',
    label: 'Brankas besi tiga angka',
    keyword: 'brankas',
    code: SAFE_CODE,
    openTitle: '[BRANKAS TERBUKA — KODE 738]',
    openText:
      'Mekanisme kuningan berdetak berat. Di dalamnya tersimpan amplop kulit hitam bersegel Lord Vance berisi bukti pemalsuan sertifikat kematian dan draf surat wasiat asli!',
    grantsItemId: 'dokumen_skandal',
    grantsHiddenClueId: 'clue_skandal_corvus',
    wrongHint: 'Roda angka tidak bergerak. Mekanisme tetap terkunci.',
  },
  locationOrder: LOCATION_ORDER,
  witnessOrder: WITNESS_LIST,
  locations: LOCATIONS,
  witnesses: WITNESSES,
  evidence: EVIDENCE_ITEMS,
  hiddenClues: HIDDEN_CLUES,
  recipes: COMBINATION_RECIPES,
  dilemmas: {
    dilemma_clara_ready: {
      id: 'dilemma_clara_ready',
      prompt: '[PERISTIWA BERCABANG] Tentukan sikap Anda terhadap Clara Ashford:',
      options: [
        {
          keyword: 'lindungi',
          label: 'Amankan kesaksian sukarelanya untuk menjerat pelaku utama.',
          resultLog:
            '[CABANG TERPILIH] Anda berjanji melindungi Clara. Ia menghela napas lega dan menyerahkan kunci sandi yang mengunci posisi Dr. Corvus.',
          setsFlag: 'clara_ally',
          grantsHiddenClueId: 'clue_petunjuk_sandi',
          mood: 'noir',
          sound: 'discovery',
        },
        {
          keyword: 'laporkan',
          label: 'Serahkan ia ke Inspektur Lestrade sekarang juga.',
          resultLog:
            '[CABANG TERPILIH] Anda mencatat pengakuan Clara untuk Inspektur Lestrade. Clara membisu rapat dan suasana Blackwood kian mencekam.',
          setsFlag: 'clara_reported',
          mood: 'tegang',
          sound: 'sting_bad',
        },
      ],
    },
    dilemma_inspector_ready: {
      id: 'dilemma_inspector_ready',
      prompt: '[PERISTIWA BERCABANG] Haruskah Anda memperingatkan Inspektur Lestrade sekarang?',
      options: [
        {
          keyword: 'peringatkan',
          label: 'Polisi mengepung gerbang, ketegangan meningkat.',
          resultLog:
            '[CABANG TERPILIH] Marcus mengirim pelayan cepat ke pos Lestrade. Kereta kuda polisi kini menunggu di luar kabut dermaga.',
          mood: 'tegang',
          sound: 'discovery',
        },
        {
          keyword: 'rahasiakan',
          label: 'Jaga rahasia agar pelaku tak sempat menghapus bukti.',
          resultLog:
            '[CABANG TERPILIH] Anda menahan laporan dini agar Dr. Corvus merasa aman. Seluruh pergerakannya kini dalam genggaman logika Anda.',
          sound: 'discovery',
        },
      ],
    },
  },
  episodes: [
    {
      number: 1,
      title: 'Penyelidikan Awal',
      briefing: '',
      objectiveLabel:
        'Ungkap kebenaran di balik kematian Lord Alistair Vance dan dakwa pelakunya.',
      unlocksLocations: ['ruang_kerja', 'ruang_pelayan'],
      mood: 'noir',
      completionCheck: {
        minInventoryCount: 3,
        minHiddenClues: 1,
      },
      readyMessage: 'Akses area berikutnya kini dapat dibuka.',
    },
    {
      number: 2,
      title: 'Penelusuran Lanjutan',
      briefing: '',
      objectiveLabel:
        'Ungkap kebenaran di balik kematian Lord Alistair Vance dan dakwa pelakunya.',
      unlocksLocations: ['perpustakaan', 'beranda_kaca'],
      mood: 'noir',
      completionCheck: {
        requiredFlags: ['safe_opened'],
      },
      readyMessage: 'Akses area berikutnya kini dapat dibuka.',
    },
    {
      number: 3,
      title: 'Tahap Akhir',
      briefing: '',
      objectiveLabel:
        'Ungkap kebenaran di balik kematian Lord Alistair Vance dan dakwa pelakunya.',
      unlocksLocations: ['dermaga_kabut'],
      mood: 'tegang',
      completionCheck: {
        requiredFlags: ['__final_only__'],
      },
      readyMessage: '',
    },
  ],
  mapLines: (state: GameState) => {
    const mark = (id: string) =>
      state.location === id ? '*' : state.unlockedLocations.includes(id) ? ' ' : '#';
    return [
      '  ┌──────────────────┐     ┌──────────────────┐',
      `  │ [${mark('ruang_kerja')}] ruang_kerja   │────▶│ [${mark('perpustakaan')}] perpustakaan  │`,
      '  └────────┬─────────┘     └────────┬─────────┘',
      '           │                        │',
      '  ┌────────▼─────────┐     ┌────────▼─────────┐',
      `  │ [${mark('beranda_kaca')}] beranda_kaca  │◀───▶│ [${mark('ruang_pelayan')}] ruang_pelayan │`,
      '  └────────┬─────────┘     └──────────────────┘',
      '           │',
      '  ┌────────▼─────────┐',
      `  │ [${mark('dermaga_kabut')}] dermaga_kabut │   [*] posisi · [#] terkunci`,
      '  └──────────────────┘',
    ].join('\n');
  },
  culpritId: 'dr_corvus',
  keyEvidenceGroups: [
    ['residu_aconitum', 'botol_kaca', 'nota_apotek'],
    ['rekonstruksi_kunci', 'kunci_kerangka', 'kawat_halus'],
    ['jejak_kedatangan', 'tiket_kereta', 'cufflink_perak', 'jam_saku'],
    ['berkas_motif', 'dokumen_skandal'],
  ],
  motifRegex: /skandal|sertifikat|palsu|obat|apotek|alkaloid|penipuan|rahasia|scotland|lapor|bocor/i,
  solutionSummary:
    'Dr. Julian Corvus membunuh Lord Vance dengan racun Aconitum lot C-409, memutar kunci dari luar dengan kawat berlapis lilin, dan berbohong soal waktu kedatangan 23:25 padahal jam saku Vance 12 menit lebih cepat (23:05 nyata).',
  perfectTitle: 'DEDUKSI SEMPURNA — BAK 221B BAKER STREET',
  perfectEpilogue: [
    'Ketika fajar menyibak kabut Blackwood, Inspektur Lestrade mengakui tak ada penyelidik di Scotland Yard yang mampu memecahkan ilusi ruang terkunci itu secepat Anda.',
    'Lady Elena Vance mewarisi kediaman sesuai wasiat asli, sementara surat kabar pagi memuat tajuk: "Skandal Panti Rawat Blackwood Terbongkar".',
  ],
  partialTitle: 'KEADILAN TERBURU-BURU',
  partialEpilogue: [
    'Dr. Corvus akhirnya ditahan setelah penyelidikan tambahan polisi memverifikasi kode lot apotek C-409 dua hari kemudian.',
    'Anda berhasil menyelamatkan keadilan, meski beberapa rahasia kelam kediaman Blackwood masih bisa digali lebih dalam.',
  ],
  compromiseTitle: 'JEJAK RETAK — KEADILAN YANG TERHAMBAT',
  compromiseEpilogue: [
    'Pengacara Dr. Corvus menunda sidang berbulan-bulan akibat kurangnya pembuktian trik ruang terkunci dan motif finansial.',
    'Masih ada detail perkara yang belum Anda ungkap untuk meraih putusan sempurna.',
  ],
  wrongTitle: 'KAMBING HITAM DI BALIK KABUT',
  wrongEpilogue: (accusedName: string) => [
    `Saat perhatian polisi teralihkan kepada ${accusedName}, Dr. Corvus membakar nota apotek terakhirnya dan menghilang bersama kabut dini hari menuju pelabuhan.`,
    'Berkas Perkara No. 1889-B ditutup secara tragis. Anda selalu dapat membuka ulang kasus ini dari Episode 1.',
  ],
  branchNoteBuilder: (branchChoices) => {
    const parts: string[] = [];
    if (branchChoices.clara_secret === 'lindungi') {
      parts.push('Anda melindungi Clara Ashford; kesaksian sukarelanya memperkuat dakwaan.');
    } else if (branchChoices.clara_secret === 'laporkan') {
      parts.push('Anda melaporkan Clara lebih awal; ia ditahan singkat atas surat pengalihan.');
    }
    if (branchChoices.warn_inspector === 'peringatkan') {
      parts.push('Inspektur Lestrade sudah berjaga di luar gerbang.');
    } else if (branchChoices.warn_inspector === 'rahasiakan') {
      parts.push('Operasi senyap Anda membuat pelaku tak sempat menghancurkan bukti.');
    }
    return parts.join(' ') || 'Diselesaikan tanpa memicu cabang laporan dini.';
  },
};

const CASE_2_TEATER_KABUT: CaseDef = {
  id: 'teater_kabut',
  number: 2,
  title: 'LAKON TERAKHIR DI TEATER BELLINI',
  subtitle: 'Berkas Perkara No. 1891-S · Grand Opera Bellini, Soho',
  difficulty: 'Sulit',
  shortPremise:
    'Prima donna Isabella Moretti roboh di ruang rias tepat saat lampu gas babak kedua meredup tiga detik.',
  asciiEmblem: `
┌───────────────────┐
│   /|\\       /|\\   │
│  / | \\_____/ | \\  │
│  |  (  O  O  )  | │
│  |   \\  --  /   | │
│  '---'======'---' │
│   [ BABAK  II ]   │
└───────────────────┘`.trim(),
  initialLocation: 'ruang_rias',
  initialUnlockedLocations: ['ruang_rias', 'panggung_utama'],
  initialInventory: [],
  introParagraph:
    'Malam perdana di Grand Opera Bellini, 2 Oktober 1891. Prima donna Isabella Moretti ditemukan tak bernyawa di ruang rias yang terkunci saat jeda babak kedua, dengan segel kontrak robek di lantai.',
  finalObjective:
    'Ungkap kebenaran di balik kematian Isabella Moretti dan dakwa pelakunya.',
  prologue: {
    visitorName: 'Inspektur Arthur Lestrade',
    visitorRole: 'Inspektur Senior Scotland Yard',
    locationLabel: 'Kantor Detektif Pribadi · London, 2 Oktober 1891',
    arrivalNarration:
      'Suara langkah sepatu bot yang cepat menggema di tangga kayu sebelum pintu kantor Anda terbuka. Inspektur Arthur Lestrade berdiri di ambang pintu sambil menggenggam topi dan buku catatan basah beraroma minyak lampu gas teater.',
    openingLine:
      '"Saya benci mengakui ini, Kawan, tetapi Scotland Yard butuh kepala dingin Anda malam ini. Prima donna Isabella Moretti roboh dan tewas di ruang rias terkunci Grand Opera Bellini tepat ketika lampu gas babak kedua meredup tiga detik. Pihak dewan teater panik — saya belum mengizinkan siapa pun menyentuh ruang rias sebelum Anda tiba."',
    aiContext: [
      'Nama Anda: Inspektur Arthur Lestrade dari Scotland Yard.',
      'Waktu & tempat: Malam perdana 2 Oktober 1891. Anda datang ke kantor detektif swasta ini langsung dari Grand Opera Bellini di Soho.',
      'Yang Anda ketahui secara nyata:',
      '- Korban adalah prima donna ternama Isabella Moretti, ditemukan tewas di ruang rias terkunci saat jeda babak kedua.',
      '- Tepat saat kejadian, lampu gas panggung sempat meredup sekitar tiga detik.',
      '- Di lantai dekat pintu ruang rias ditemukan segel lilin kontrak yang robek.',
      '- Orang yang berada di sekitar teater malam itu: Henrik Lindqvist (konduktor kepala), Sofia Rossi (pemeran pengganti / understudy), dan Bruno Conti (teknisi lampu gas).',
      '- Pihak manajemen opera sangat khawatir skandal ini merusak reputasi panggung dan meminta penyelidikan dilakukan diam-diam sebelum pagi.',
      '- Anda sudah mengamankan akses ruang rias dan panggung utama; area balkon lampu serta gudang kostum belum sempat disisir tuntas.',
      'Yang TIDAK Anda ketahui: Anda belum tahu penyebab pasti kematian (belum tahu jenis racun), belum tahu siapa pelakunya, belum tahu isi kotak properti, tidak tahu kode angka, dan tidak tahu soal sandi partitur maupun plagiarisme.',
      'Sikap Anda: Tegas, sedikit kewalahan, menghormati logika detektif swasta ini meski agak skeptis pada awalnya. Anda siap membawa detektif kembali ke Bellini.',
    ].join('\n'),
  },
  cipherText: 'PTIJ PTYFP JRUFY XFYZ XJRGNQFS',
  cipherShift: -5,
  cipherSolutionKeyword: 'EMPAT SATU SEMBILAN',
  cipherResultItemId: 'sandi_naskah_terbaca',
  vault: {
    locationId: 'ruang_lampu',
    label: 'Kotak properti berkode tiga angka',
    keyword: 'kotak',
    code: '419',
    openTitle: '[KOTAK PROPERTI TERBUKA — KODE 419]',
    openText:
      'Kait kuningan terbuka! Di dalam kotak tersembunyi manuskrip simfoni asli bertanda tangan mendiang guru Henrik Lindqvist — bukti plagiarisme yang hendak dibeberkan Isabella malam ini!',
    grantsItemId: 'partitur_asli',
    grantsHiddenClueId: 't_clue_plagiarisme',
    wrongHint: 'Kunci kotak 3 angka tidak bergeser.',
  },
  locationOrder: ['ruang_rias', 'panggung_utama', 'ruang_lampu', 'gudang_kostum'],
  witnessOrder: ['henrik', 'sofia', 'bruno'],
  hiddenClues: {
    t_clue_segel_palsu: {
      id: 't_clue_segel_palsu',
      title: 'Cekungan Kawat di Lilin Segel',
      summary:
        'Alur melintang di lilin segel ruang rias bukan bekas stempel teater, melainkan tekanan tali logam katrol lampu panggung.',
      source: 'Inspeksi 3D: lilin_segel',
      angleHint: 'Amati permukaan atas cakram lilin',
    },
    t_clue_racun_mawar: {
      id: 't_clue_racun_mawar',
      title: 'Sirup Mawar Beracun',
      summary:
        'Uji silang cangkir teh/sirup dan botol apotek menunjukkan jejak arsenik panggung yang dilarutkan dalam minuman hangat sebelum babak kedua.',
      source: 'Kombinasi: cangkir_teh + botol_kaca',
    },
    t_clue_kunci_cadangan: {
      id: 't_clue_kunci_cadangan',
      title: 'Kunci Ruang Rias Berminyak Katrol',
      summary:
        'Sisi gerigi kunci cadangan dipenuhi jelaga minyak lampu gas dan lilin merah — hanya pengatur panggung atau konduktor yang punya akses.',
      source: 'Inspeksi 3D: kunci_kerangka',
      angleHint: 'Putar ke sisi kanan gerigi kunci',
    },
    t_clue_sandi_lima: {
      id: 't_clue_sandi_lima',
      title: 'Sandi Konduktor -5',
      summary:
        'Silinder sandi panggung menunjukkan penanda "-5" di sisi belakang untuk mengurai catatan partitur tersembunyi.',
      source: 'Inspeksi 3D: silinder_sandi',
      angleHint: 'Putar ke bagian belakang silinder',
    },
    t_clue_plagiarisme: {
      id: 't_clue_plagiarisme',
      title: 'Motif Plagiarisme Partitur',
      summary:
        'Simfoni tersohor milik Henrik Lindqvist sebenarnya curian. Isabella mengancam mengumumkannya tepat saat tepuk tangan penutup.',
      source: 'Kotak Properti (Kode 419)',
    },
  },
  evidence: {
    lilin_segel: {
      id: 'lilin_segel',
      name: 'Segel Kontrak Teater Merah',
      shortLabel: 'lilin_segel',
      description:
        'Cakram lilin segel merah dari kontrak eksklusif Isabella yang tergeletak dekat pintu ruang rias. Ada alur kawat melintang aneh di permukaannya.',
      analysisText:
        'Lilin ini memiliki tekanan serat kawat halus yang tidak berasal dari stempel biasa.',
      hiddenClueId: 't_clue_segel_palsu',
      artifact3d: 'lilin_segel',
      hotspotNormal: [0, 1, 0],
      tags: ['kunci', 'panggung'],
    },
    cangkir_teh: {
      id: 'cangkir_teh',
      name: 'Cangkir Sirup Mawar Hangat',
      shortLabel: 'cangkir_teh',
      description:
        'Cangkir porselen bertepi emas yang biasa diminum Isabella saat jeda babak untuk menjaga pita suara.',
      analysisText:
        'Di pinggiran cangkir terdapat kilau kebiruan tipis berbau logam tajam yang tidak wajar untuk sirup biasa.',
      artifact3d: 'cangkir_teh',
      tags: ['racun'],
    },
    botol_kaca: {
      id: 'botol_kaca',
      name: 'Botol Pelarut Apotek Retak',
      shortLabel: 'botol_kaca',
      description:
        'Botol kaca cokelat tersembunyi di bawah mimbar konduktor. Baunya tajam seperti kombinasi almond dan pelarut tinta partitur.',
      analysisText:
        'Isinya bukan obat tenggorokan biasa, melainkan cairan penenang keras yang dicampur arsenik putih.',
      hiddenClueId: 't_clue_kunci_cadangan',
      artifact3d: 'botol_kaca',
      hotspotNormal: [0, -1, 0],
      tags: ['racun', 'konduktor'],
    },
    kunci_kerangka: {
      id: 'kunci_kerangka',
      name: 'Kunci Cadangan Panggung',
      shortLabel: 'kunci_kerangka',
      description:
        'Kunci kuningan bengkok yang ditemukan tergantung pada kait besi tirai belakang.',
      analysisText:
        'Leher kunci tampak baru digunakan dan meninggalkan bau minyak lampu gas.',
      hiddenClueId: 't_clue_kunci_cadangan',
      artifact3d: 'kunci_kerangka',
      hotspotNormal: [1, 0, 0],
      tags: ['kunci'],
    },
    silinder_sandi: {
      id: 'silinder_sandi',
      name: 'Silinder Metronom Sandi',
      shortLabel: 'silinder_sandi',
      description:
        'Tabung kuningan kecil milik konduktor yang menyelipkan cincin alfabet rahasia di balik rak kostum.',
      analysisText:
        'Cincin hurufnya dapat diputar dengan mekanisme geser yang tampak sudah sering dipakai.',
      hiddenClueId: 't_clue_sandi_lima',
      artifact3d: 'silinder_sandi',
      hotspotNormal: [0, 0, -1],
      tags: ['sandi'],
    },
    catatan_sandi: {
      id: 'catatan_sandi',
      name: 'Sobekan Partitur Tersandi',
      shortLabel: 'catatan_sandi',
      description: 'Halaman akhir partitur berisi deretan huruf aneh: "PTIJ PTYFP JRUFY XFYZ XJRGNQFS".',
      analysisText:
        'Susunan hurufnya menunjukkan pola substitusi alfabet klasik.',
      tags: ['sandi'],
    },
    partitur_asli: {
      id: 'partitur_asli',
      name: 'Manuskrip Simfoni Asli',
      shortLabel: 'partitur_asli',
      description:
        'Partitur kuno dengan tanda tangan asli komposer mendiang Maestro Valeri — membuktikan karya Henrik Lindqvist adalah hasil plagiarisme.',
      analysisText:
        'Catatan pinggir tulisan Isabella berbunyi: "Jika ia tidak mundur malam ini, bukti ini naik ke surat kabar besok pagi."',
      hiddenClueId: 't_clue_plagiarisme',
      tags: ['motif', 'kunci_utama'],
      craftableOnly: true,
    },
    bukti_racun_mawar: {
      id: 'bukti_racun_mawar',
      name: 'Hasil Uji Sirup Beracun',
      shortLabel: 'bukti_racun_mawar',
      description:
        'Uji silang cangkir sirup mawar dengan botol bawah mimbar memastikan keduanya mengandung racun kimia identik.',
      analysisText: 'Racun ini hanya diletakkan beberapa menit sebelum lampu gas padam di babak kedua.',
      hiddenClueId: 't_clue_racun_mawar',
      tags: ['racun', 'kunci_utama'],
      craftableOnly: true,
    },
    sandi_naskah_terbaca: {
      id: 'sandi_naskah_terbaca',
      name: 'Dekripsi Kode Kotak Properti',
      shortLabel: 'sandi_naskah_terbaca',
      description:
        'Teks terurai menjadi: "KODE KOTAK EMPAT SATU SEMBILAN" (419).',
      analysisText: 'Isi dekripsi merujuk pada sebuah kotak berkode tiga angka.',
      tags: ['sandi', 'kotak'],
      craftableOnly: true,
    },
  },
  recipes: [
    {
      itemA: 'cangkir_teh',
      itemB: 'botol_kaca',
      resultId: 'bukti_racun_mawar',
      message:
        'Anda mencocokkan residu sirup mawar dengan cairan di botol mimbar konduktor. Keduanya positif mengandung racun arsenik berbau logam tajam!',
      grantsHiddenClueId: 't_clue_racun_mawar',
    },
    {
      itemA: 'silinder_sandi',
      itemB: 'catatan_sandi',
      resultId: 'sandi_naskah_terbaca',
      message:
        'Pergeseran -5 pada silinder mengungkap pesan rahasia: "KODE KOTAK EMPAT SATU SEMBILAN" (419).',
    },
  ],
  locations: {
    ruang_rias: {
      id: 'ruang_rias',
      name: 'Ruang Rias Prima Donna',
      shortName: 'Ruang Rias',
      intro:
        'Cermin besar dikelilingi bohlam gas yang redup. Aroma mawar dingin mengambang pelan di dalam ruangan sunyi ini.',
      atmosphere:
        'Terlihat sebuah meja rias di depan cermin, tirai beludru di sisi belakang, dan pintu kayu ruang rias yang baru dibuka polisi.',
      exits: ['panggung_utama', 'gudang_kostum'],
      witnesses: ['sofia'],
      objects: [
        {
          id: 'meja_rias',
          aliases: ['meja', 'meja_rias', 'cangkir', 'sirup', 'cangkir_teh'],
          label: 'Meja rias',
          examineText:
            'Di samping bedak panggung tergeletak cangkir_teh berisi sisa sirup mawar yang menyisakan kilau kebiruan tipis di tepinya.',
          grantsItemId: 'cangkir_teh',
        },
        {
          id: 'tirai',
          aliases: ['tirai', 'kunci', 'kunci_kerangka'],
          label: 'Tirai belakang',
          examineText:
            'Di balik kain beludru tergantung kunci_kerangka panggung yang ujungnya dipenuhi jelaga lampu gas dan noda lilin merah.',
          grantsItemId: 'kunci_kerangka',
        },
        {
          id: 'pintu',
          aliases: ['pintu', 'segel', 'lilin', 'lilin_segel', 'lantai'],
          label: 'Pintu ruang rias',
          examineText:
            'Di lantai dekat kusen pintu tergeletak lilin_segel merah dari kontrak eksklusif Isabella. Ada alur kawat melintang aneh di permukaannya.',
          grantsItemId: 'lilin_segel',
        },
      ],
    },
    panggung_utama: {
      id: 'panggung_utama',
      name: 'Panggung Utama & Mimbar Konduktor',
      shortName: 'Panggung Utama',
      intro:
        'Kursi beludru kosong menghadap tirai berat berwarna merah anggur. Di area orkestra terdengar detak lembut pipa uap.',
      atmosphere:
        'Di tengah area orkestra berdiri mimbar konduktor besar yang masih diterangi lampu berdiri redup.',
      exits: ['ruang_rias', 'ruang_lampu'],
      witnesses: ['henrik'],
      objects: [
        {
          id: 'mimbar',
          aliases: ['mimbar', 'konduktor', 'laci', 'botol', 'botol_kaca'],
          label: 'Mimbar konduktor',
          examineText:
            'Terselip di bawah tumpukan tongkat aba-aba di laci bawah mimbar terdapat botol_kaca cokelat yang baru saja dikosongkan sebagian.',
          grantsItemId: 'botol_kaca',
        },
      ],
    },
    ruang_lampu: {
      id: 'ruang_lampu',
      name: 'Balkon Kontrol Lampu Gas',
      shortName: 'Ruang Lampu',
      intro:
        'Dari balkon sempit ini seluruh panggung tampak seperti lukisan hitam-putih. Bau minyak tanah dan jelaga terasa pekat.',
      atmosphere:
        'Di sudut dinding terdapat sebuah kotak besi tertutup rapat di samping tuas pengatur lampu gas.',
      exits: ['panggung_utama', 'gudang_kostum'],
      witnesses: ['bruno'],
      objects: [
        {
          id: 'kotak',
          aliases: ['kotak', 'kotak_properti', 'peti'],
          label: 'Kotak besi sudut',
          examineText:
            'Kotak terkunci rapat dengan kunci kombinasi tiga angka.',
        },
      ],
    },
    gudang_kostum: {
      id: 'gudang_kostum',
      name: 'Gudang Kostum & Arsip Musik',
      shortName: 'Gudang Kostum',
      intro:
        'Deretan gaun opera tua berayun pelan tertiup angin dari jendela loteng.',
      atmosphere:
        'Ruangan pengap ini dipenuhi peti kayu penyimpanan kostum dan sebuah meja arsip berantakan.',
      exits: ['ruang_rias', 'ruang_lampu'],
      witnesses: [],
      objects: [
        {
          id: 'peti_kostum',
          aliases: ['peti', 'silinder', 'silinder_sandi', 'rak'],
          label: 'Peti kayu kostum',
          examineText:
            'Di bawah selempang sutra tersembunyi silinder_sandi berukir cincin huruf dan penunjuk pergeseran rahasia.',
          grantsItemId: 'silinder_sandi',
        },
        {
          id: 'partitur',
          aliases: ['partitur', 'catatan', 'catatan_sandi', 'kertas', 'naskah', 'meja'],
          label: 'Meja arsip kertas',
          examineText:
            'Di balik tumpukan lembaran musik Anda mengambil catatan_sandi bertuliskan: "PTIJ PTYFP JRUFY XFYZ XJRGNQFS".',
          grantsItemId: 'catatan_sandi',
        },
      ],
    },
  },
  witnesses: {
    henrik: {
      id: 'henrik',
      name: 'Henrik Lindqvist',
      role: 'Konduktor kepala Teater Bellini',
      location: 'panggung_utama',
      intro: 'Jas ekornya masih terpasang rapi, namun ujung jari tangannya bernoda minyak jelaga.',
      alibiSummary: 'Mengklaim terus berdiri di mimbar orkestra selama jeda babak.',
      dialogue: {
        alibi: '"Ratusan penonton melihat saya memimpin gladi bisu di orkestra! Mana mungkin saya naik ke ruang rias?"',
        korban: '"Isabella brilian namun emosional. Ia selalu membuat drama tentang kontraknya sendiri."',
        malam: '"Lampu gas memang sempat turun tiga detik — mungkin katup uapnya macet."',
        defaultReply: '"Waktu saya berharga, Tuan Detektif. Tunjukkan bukti jika Anda berani menuding."',
        evidenceReplies: {
          botol_kaca: {
            text: '"Hanya pelarut tinta untuk partitur lama saya!" Suaranya bergetar keras ketika Anda menyebut bau arsenik.',
            pressureLevel: 2,
          },
          partitur_asli: {
            text: 'Wajah Henrik seketika pucat. "Dari mana... kotak itu seharusnya hanya saya yang tahu kodenya!"',
            pressureLevel: 4,
          },
          bukti_racun_mawar: {
            text: '"Mustahil! Saya tak pernah menyentuh cangkir sirup mawar itu..." Tatapannya lari ke arah pintu belakang.',
            pressureLevel: 3,
          },
        },
      },
    },
    sofia: {
      id: 'sofia',
      name: 'Sofia Rossi',
      role: 'Pemeran pengganti (understudy)',
      location: 'ruang_rias',
      intro: 'Menggenggam saputangan renda dengan cemas, mata sembab.',
      alibiSummary: 'Menunggu di sayap kiri panggung sambil melatih dialog.',
      dialogue: {
        alibi: '"Saya tidak pernah masuk ke ruang rias saat jeda. Memang saya ingin peran utama, tapi tidak dengan membunuh!"',
        korban: '"Isabella justru memberi tahu saya malam ini bahwa ia akan membongkar rahasia Maestro Henrik."',
        malam: '"Saya mendengar langkah cepat dari balkon lampu gas saat semua lampu meredup."',
        defaultReply: '"Saya hanya ingin menyelamatkan karier saya tanpa terjebak fitnah."',
        evidenceReplies: {
          catatan_sandi: {
            text: '"Astaga... itu tulisan Henrik! Tolong, saya juga sempat meminjam uang kepadanya — apakah Anda akan melindungi saya sebagai saksi atau melaporkan saya?"',
            setsFlag: 'dilemma_sofia_ready',
            pressureLevel: 2,
          },
        },
      },
    },
    bruno: {
      id: 'bruno',
      name: 'Bruno Conti',
      role: 'Teknisi lampu gas panggung',
      location: 'ruang_lampu',
      intro: 'Mengenakan celemek kulit penuh noda minyak tanah.',
      alibiSummary: 'Turun mengambil minyak cadangan di gudang selama 4 menit saat jeda.',
      dialogue: {
        alibi: '"Saat saya kembali, katup utama sudah diputar seseorang — dan saya melihat bayangan jas ekor meninggalkan balkon."',
        korban: '"Nona Isabella baik, sering memberi saya teh hangat saat latihan malam."',
        malam: '"Tiga detik gelap sudah cukup bagi seseorang yang hafal posisi katrol."',
        defaultReply: '"Saya hanya mengurus api gas, bukan rahasia petinggi teater."',
        evidenceReplies: {
          kunci_kerangka: {
            text: '"Itu kunci cadangan yang hilang dari meja saya sore tadi! Hanya konduktor yang tadi lewat dekat sini."',
            pressureLevel: 1,
          },
        },
      },
    },
  },
  dilemmas: {
    dilemma_sofia_ready: {
      id: 'dilemma_sofia_ready',
      prompt: '[PERISTIWA BERCABANG] Bagaimana sikap Anda terhadap Sofia Rossi?',
      options: [
        {
          keyword: 'lindungi',
          label: 'Lindungi agar ia bersaksi melawan Henrik Lindqvist.',
          resultLog:
            '[CABANG TERPILIH] Sofia lega dan menyerahkan rincian waktu saat Henrik meninggalkan mimbar orkestra.',
          setsFlag: 'sofia_ally',
          mood: 'noir',
          sound: 'discovery',
        },
        {
          keyword: 'laporkan',
          label: 'Catat hubungannya dengan Henrik ke dalam berkas polisi.',
          resultLog:
            '[CABANG TERPILIH] Sofia memilih bungkam ketakutan. Tekanan panggung malam ini memuncak.',
          setsFlag: 'sofia_reported',
          mood: 'tegang',
          sound: 'sting_bad',
        },
      ],
    },
  },
  episodes: [
    {
      number: 1,
      title: 'Penyelidikan Awal',
      briefing: '',
      objectiveLabel:
        'Ungkap kebenaran di balik kematian Isabella Moretti dan dakwa pelakunya.',
      unlocksLocations: ['ruang_rias', 'panggung_utama'],
      mood: 'noir',
      completionCheck: {
        minInventoryCount: 3,
        minHiddenClues: 1,
      },
      readyMessage: 'Akses area berikutnya kini dapat dibuka.',
    },
    {
      number: 2,
      title: 'Penelusuran Lanjutan',
      briefing: '',
      objectiveLabel:
        'Ungkap kebenaran di balik kematian Isabella Moretti dan dakwa pelakunya.',
      unlocksLocations: ['ruang_lampu', 'gudang_kostum'],
      mood: 'noir',
      completionCheck: {
        requiredFlags: ['safe_opened'],
      },
      readyMessage: 'Akses area berikutnya kini dapat dibuka.',
    },
    {
      number: 3,
      title: 'Tahap Akhir',
      briefing: '',
      objectiveLabel:
        'Ungkap kebenaran di balik kematian Isabella Moretti dan dakwa pelakunya.',
      unlocksLocations: [],
      mood: 'tegang',
      completionCheck: {
        requiredFlags: ['__final_only__'],
      },
      readyMessage: '',
    },
  ],
  mapLines: (state: GameState) => {
    const mark = (id: string) =>
      state.location === id ? '*' : state.unlockedLocations.includes(id) ? ' ' : '#';
    return [
      '  ┌──────────────────┐     ┌──────────────────┐',
      `  │ [${mark('ruang_rias')}] ruang_rias    │────▶│ [${mark('panggung_utama')}] panggung_utama│`,
      '  └────────┬─────────┘     └────────┬─────────┘',
      '           │                        │',
      '  ┌────────▼─────────┐     ┌────────▼─────────┐',
      `  │ [${mark('gudang_kostum')}] gudang_kostum │◀───▶│ [${mark('ruang_lampu')}] ruang_lampu   │`,
      '  └──────────────────┘     └──────────────────┘',
    ].join('\n');
  },
  culpritId: 'henrik',
  keyEvidenceGroups: [
    ['bukti_racun_mawar', 'botol_kaca', 'cangkir_teh'],
    ['partitur_asli'],
    ['kunci_kerangka', 'lilin_segel'],
  ],
  motifRegex: /plagiar|partitur|simfoni|curi|tiruan|skandal|rahasia|reputasi/i,
  solutionSummary:
    'Henrik Lindqvist meracuni sirup mawar Isabella dan meredupkan lampu gas untuk mengunci ruangan dari luar demi menutupi plagiarisme partitur Maestro Valeri.',
  perfectTitle: 'BRAVO — TIRAI KEBENARAN TERBUKA',
  perfectEpilogue: [
    'Tepuk tangan terakhir bergema tanpa musik: manuskrip asli Maestro Valeri dikembalikan ke arsip kota dan Henrik Lindqvist digiring keluar di hadapan para musisi.',
    'Nama Isabella Moretti dikenang selamanya sebagai penjaga kejujuran panggung Bellini.',
  ],
  partialTitle: 'LAKON DITUTUP TERBURU-BURU',
  partialEpilogue: [
    'Anda berhasil menangkap Henrik Lindqvist, namun sebagian jejak kimia dan saksi panggung masih memerlukan pemeriksaan lanjutan.',
  ],
  compromiseTitle: 'OVASI YANG TERPUTUS',
  compromiseEpilogue: [
    'Dakwaan terlalu lemah sehingga dewan teater mencoba menutup berita demi reputasi Grand Opera.',
  ],
  wrongTitle: 'TERJEBAK DALAM DRAMA PALSU',
  wrongEpilogue: (accusedName: string) => [
    `Saat ${accusedName} diseret dari panggung, Henrik Lindqvist membakar partitur asli di balik tungku ruang lampu.`,
  ],
  branchNoteBuilder: (b) =>
    b.sofia_ally
      ? 'Sofia Rossi bersaksi penuh keberanian demi membela kebenaran.'
      : b.sofia_reported
        ? 'Sofia Rossi bungkam setelah laporan awal Anda.'
        : 'Kasus ditutup tanpa cabang saksi tambahan.',
};

const CASE_3_EKSPRES_MALAM: CaseDef = {
  id: 'ekspres_tengah_malam',
  number: 3,
  title: 'JEJAK EMAS DI KERETA EKSPRES UTARA',
  subtitle: 'Berkas Perkara No. 1893-E · Ekspres Malam London–Edinburgh',
  difficulty: 'Master',
  shortPremise:
    'Diplomat Sir Arthur Pendelton lenyap di atas jembatan besi tengah malam. Koper rahasianya tinggal cangkang kosong.',
  asciiEmblem: `
┌───────────────────┐
│   ____  __        │
│  |####||  |___    │
│  |====||======|=> │
│  '(O)=''(O)-(O)'  │
│  ~~~~~~~~~~~~~~~  │
│   [ GERBONG 4 ]   │
└───────────────────┘`.trim(),
  initialLocation: 'kompartemen_4',
  initialUnlockedLocations: ['kompartemen_4', 'gerbong_makan'],
  initialInventory: [],
  introParagraph:
    'Badai salju, 19 Desember 1893. Saat Kereta Ekspres Utara melintasi jembatan Forth di tengah kegelapan, diplomat Sir Arthur Pendelton menghilang tanpa jejak dari kompartemen nomor 4.',
  finalObjective:
    'Ungkap kebenaran di balik hilangnya Sir Arthur Pendelton dan dakwa pelakunya.',
  prologue: {
    visitorName: 'Sir Richard Pemberton',
    visitorRole: 'Pejabat Kementerian Luar Negeri & Sahabat Korban',
    locationLabel: 'Kantor Detektif Pribadi · London, 19 Desember 1893',
    arrivalNarration:
      'Angin musim dingin menderu di balik celah jendela ketika seorang pria bermantel wol tebal melangkah masuk bersama hembusan salju. Ia menunjukkan surat jalan kementerian sebelum duduk tegak di seberang meja kerja Anda.',
    openingLine:
      '"Waktu kita sangat sempit, Detektif. Kereta Ekspres Utara menuju Edinburgh akan kembali diberangkatkan dari peron jalur pemeriksaan setelah laporan telegraf darurat tadi. Sahabat saya, diplomat Sir Arthur Pendelton, lenyap dari kompartemen nomor 4 saat kereta melintasi jembatan Forth — dan koper rahasianya hilang isinya. Saya mohon bantuan Anda secara diam-diam."',
    aiContext: [
      'Nama Anda: Sir Richard Pemberton, pejabat Kementerian Luar Negeri sekaligus sahabat Sir Arthur Pendelton.',
      'Waktu & tempat: Malam badai salju 19 Desember 1893. Anda mendatangi kantor detektif swasta ini tepat setelah menerima telegram darurat dari jalur utara.',
      'Yang Anda ketahui secara nyata:',
      '- Diplomat Sir Arthur Pendelton menghilang tanpa jejak dari kompartemen nomor 4 Kereta Ekspres Utara ketika melintasi jembatan Forth di tengah badai.',
      '- Ia membawa urusan diplomatik sensitif, namun Anda tidak membawa rincian dokumen itu ke kantor ini.',
      '- Menurut laporan awal masinis/kondektur, di sekitar kompartemen itu terdapat seorang penumpang bangsawan asing bernama Baroness Nadia Varga (utusan dagang Eropa Timur) dan kondektur kepala Thomas Hale.',
      '- Kementerian memerintahkan agar peristiwa ini tidak bocor ke surat kabar terlebih dahulu.',
      '- Pihak stasiun bersedia memberi Anda akses naik ke rangkaian gerbong (kompartemen 4, gerbong makan, bagasi, dan kabin telegraf) sebelum fajar.',
      'Yang TIDAK Anda ketahui: Anda sama sekali tidak tahu apakah Sir Arthur dibius atau diculik, tidak tahu siapa pelakunya, tidak tahu kode gembok koper, dan tidak tahu isi telegram tersandi.',
      'Sikap Anda: Resmi, sangat berhati-hati, gelisah memikirkan keselamatan sahabat Anda sekaligus kehormatan negara. Kereta tunggu siap mengantar detektif.',
    ].join('\n'),
  },
  cipherText: 'GKZA GKLAN ZQW AJWI HEIW',
  cipherShift: 4,
  cipherSolutionKeyword: 'DUA ENAM LIMA',
  cipherResultItemId: 'sandi_rel_terbaca',
  vault: {
    locationId: 'gerbong_bagasi',
    label: 'Koper diplomatik berkode tiga angka',
    keyword: 'koper',
    code: '265',
    openTitle: '[KOPER DIPLOMATIK TERBUKA — KODE 265]',
    openText:
      'Gembok baja terbuka! Di balik lapisan ganda koper tersimpan perjanjian rahasia tambang utara dan telegram perintah pembiusan atas nama Baroness Nadia Varga!',
    grantsItemId: 'perjanjian_rahasia',
    grantsHiddenClueId: 'e_clue_motif_dokumen',
    wrongHint: 'Gembok 3 angka tidak bergeser.',
  },
  locationOrder: ['kompartemen_4', 'gerbong_makan', 'gerbong_bagasi', 'kabin_telegraf'],
  witnessOrder: ['baroness', 'kondektur'],
  hiddenClues: {
    e_clue_tiket_palsu: {
      id: 'e_clue_tiket_palsu',
      title: 'Catatan Balik Tiket 22:45',
      summary:
        'Tinta tergesa di sisi belakang tiket membuktikan penumpang kompartemen sebelah sudah berpindah gerbong jauh sebelum badai mencapai jembatan.',
      source: 'Inspeksi 3D: tiket_kereta',
      angleHint: 'Balik tiket ke sisi belakang',
    },
    e_clue_cufflink_nv: {
      id: 'e_clue_cufflink_nv',
      title: 'Kancing Perak Berkerak Kapur Rel',
      summary:
        'Di bawah palang kancing perak ditemukan kerak debu kapur gerbong bagasi dan monogram tua.',
      source: 'Inspeksi 3D: cufflink_perak',
      angleHint: 'Lihat bagian bawah palang perak',
    },
    e_clue_sedatif: {
      id: 'e_clue_sedatif',
      title: 'Obat Bius Cepat di Teh Malam',
      summary:
        'Uji silang cangkir dan botol kaca memastikan diplomat tidak jatuh secara sadar, melainkan dibius obat tidur pekat.',
      source: 'Kombinasi: botol_kaca + cangkir_teh',
    },
    e_clue_motif_dokumen: {
      id: 'e_clue_motif_dokumen',
      title: 'Motif Pencurian Perjanjian Utara',
      summary:
        'Baroness Nadia Varga menyelundupkan dokumen perjanjian negara dengan membius diplomat dan memalsukan jejak pencurian.',
      source: 'Koper Diplomatik (Kode 265)',
    },
  },
  evidence: {
    tiket_kereta: {
      id: 'tiket_kereta',
      name: 'Tiket Kelas Satu Sobek',
      shortLabel: 'tiket_kereta',
      description:
        'Potongan tiket kereta basah ditemukan di lantai kompartemen 4. Sisi belakangnya menyimpan catatan tinta biru.',
      analysisText: 'Sisi depan karcis basah dan kabur, sedangkan bagian kertasnya cukup tebal dan berbekas tinta.',
      hiddenClueId: 'e_clue_tiket_palsu',
      artifact3d: 'tiket_kereta',
      hotspotNormal: [0, 0, -1],
      tags: ['waktu', 'alibi'],
    },
    cangkir_teh: {
      id: 'cangkir_teh',
      name: 'Cangkir Teh Gerbong Makan',
      shortLabel: 'cangkir_teh',
      description: 'Cangkir porselen berdebu putih halus di meja kompartemen 4.',
      analysisText: 'Aroma teh menyamarkan endapan putih pahit yang tidak lazim.',
      artifact3d: 'cangkir_teh',
      tags: ['bius'],
    },
    cufflink_perak: {
      id: 'cufflink_perak',
      name: 'Kancing Manset Perak Mewah',
      shortLabel: 'cufflink_perak',
      description: 'Kancing manset perak yang tersangkut di celah pintu gerbong makan.',
      analysisText: 'Bagian logamnya tampak tergores dan menyimpan residu debu halus.',
      hiddenClueId: 'e_clue_cufflink_nv',
      artifact3d: 'cufflink_perak',
      hotspotNormal: [0, -1, 0],
      tags: ['identitas'],
    },
    botol_kaca: {
      id: 'botol_kaca',
      name: 'Botol Sedatif Kaca Cokelat',
      shortLabel: 'botol_kaca',
      description: 'Botol obat tidur tanpa label apotek ditemukan di balik peti kayu gerbong bagasi.',
      analysisText: 'Cairan bening di dalamnya berbau pahit tajam dan cepat menguap.',
      artifact3d: 'botol_kaca',
      hotspotNormal: [0, -1, 0],
      tags: ['bius'],
    },
    telegram_sobek: {
      id: 'telegram_sobek',
      name: 'Telegram Rel Tersandi',
      shortLabel: 'telegram_sobek',
      description: 'Pesan telegraf darurat berbunyi: "GKZA GKLAN ZQW AJWI HEIW".',
      analysisText: 'Pesan pendek ini tampak menggunakan penyandian geser huruf.',
      tags: ['sandi'],
    },
    residu_sedatif: {
      id: 'residu_sedatif',
      name: 'Bukti Pembiusan Cepat',
      shortLabel: 'residu_sedatif',
      description: 'Campuran obat tidur dari botol cocok 100% dengan endapan cangkir teh Sir Arthur.',
      analysisText: 'Pembuktian mutlak bahwa penghilangan diplomat adalah kejahatan terencana.',
      hiddenClueId: 'e_clue_sedatif',
      tags: ['bius', 'kunci_utama'],
      craftableOnly: true,
    },
    sandi_rel_terbaca: {
      id: 'sandi_rel_terbaca',
      name: 'Dekripsi Kode Koper 265',
      shortLabel: 'sandi_rel_terbaca',
      description: 'Pesan terbaca: "KODE KOPER DUA ENAM LIMA" (265).',
      analysisText: 'Isi dekripsi merujuk pada sebuah koper berkode tiga angka.',
      tags: ['sandi', 'koper'],
      craftableOnly: true,
    },
    perjanjian_rahasia: {
      id: 'perjanjian_rahasia',
      name: 'Dokumen Perjanjian Rahasia',
      shortLabel: 'perjanjian_rahasia',
      description: 'Arsip asli tambang utara bersama nota perintah atas nama Baroness Nadia Varga.',
      analysisText: 'Motif spionase dan pencurian negara kini lengkap tak terbantahkan.',
      hiddenClueId: 'e_clue_motif_dokumen',
      tags: ['motif', 'kunci_utama'],
      craftableOnly: true,
    },
  },
  recipes: [
    {
      itemA: 'botol_kaca',
      itemB: 'cangkir_teh',
      resultId: 'residu_sedatif',
      message: 'Uji silang memastikan Sir Arthur dibius menggunakan cairan sedatif dari gerbong bagasi!',
      grantsHiddenClueId: 'e_clue_sedatif',
    },
  ],
  locations: {
    kompartemen_4: {
      id: 'kompartemen_4',
      name: 'Kompartemen Nomor 4',
      shortName: 'Kompartemen 4',
      intro: 'Jendela kaca membeku separuh. Lampu kuning redup menyorot interior kayu tua yang sunyi.',
      atmosphere: 'Di dalam kompartemen sempit ini terlihat sebuah meja lipat kecil di sisi jendela dan bangku beludru penumpang.',
      exits: ['gerbong_makan', 'gerbong_bagasi'],
      witnesses: [],
      objects: [
        {
          id: 'meja_lipat',
          aliases: ['meja', 'meja_lipat', 'cangkir', 'cangkir_teh', 'teh'],
          label: 'Meja lipat',
          examineText: 'Di atas meja lipat Anda menemukan cangkir_teh dingin yang mengandung endapan obat bius pahit.',
          grantsItemId: 'cangkir_teh',
        },
        {
          id: 'kursi',
          aliases: ['kursi', 'bangku', 'bantal', 'tiket', 'tiket_kereta', 'lantai'],
          label: 'Kursi & lantai kompartemen',
          examineText: 'Terselip di celah lantai bawah kursi penumpang terdapat tiket_kereta kelas satu basah bertanggal malam ini. Sisi belakangnya tampak bertulisan.',
          grantsItemId: 'tiket_kereta',
        },
      ],
    },
    gerbong_makan: {
      id: 'gerbong_makan',
      name: 'Gerbong Makan Ekspres',
      shortName: 'Gerbong Makan',
      intro: 'Lampu kristal bergetar halus mengikuti irama roda besi di atas rel salju.',
      atmosphere: 'Meja-meja makan berlapis taplak putih berjajar rapi menuju pintu penghubung gerbong.',
      exits: ['kompartemen_4', 'kabin_telegraf'],
      witnesses: ['baroness'],
      objects: [
        {
          id: 'pintu_makan',
          aliases: ['pintu', 'celah', 'cufflink', 'cufflink_perak', 'kancing'],
          label: 'Pintu penghubung',
          examineText: 'Tersangkut di karpet celah pintu gerbong makan Anda menemukan cufflink_perak berkerak kapur bagasi.',
          grantsItemId: 'cufflink_perak',
        },
      ],
    },
    gerbong_bagasi: {
      id: 'gerbong_bagasi',
      name: 'Gerbong Bagasi & Kargo',
      shortName: 'Gerbong Bagasi',
      intro: 'Udara dingin menusuk di antara tumpukan peti kayu berbalut salju tipis.',
      atmosphere: 'Ruang kargo dipenuhi peti-peti kayu besar serta sebuah koper baja tertutup di sudut belakang.',
      exits: ['kompartemen_4', 'kabin_telegraf'],
      witnesses: ['kondektur'],
      objects: [
        {
          id: 'peti_kargo',
          aliases: ['peti', 'botol', 'botol_kaca', 'obat'],
          label: 'Tumpukan peti kayu',
          examineText: 'Tersembunyi di antara kain pembungkus di balik peti kayu Anda menemukan botol_kaca berisi sisa cairan sedatif.',
          grantsItemId: 'botol_kaca',
        },
        {
          id: 'koper',
          aliases: ['koper', 'gembok', 'koper_diplomatik'],
          label: 'Koper baja sudut',
          examineText: 'Gembok kombinasi tiga angka masih terkunci rapat.',
        },
      ],
    },
    kabin_telegraf: {
      id: 'kabin_telegraf',
      name: 'Kabin Telegraf Belakang',
      shortName: 'Kabin Telegraf',
      intro: 'Mesin ketok Morse berderit pelan memancarkan bunyi sinyal dari stasiun salju.',
      atmosphere: 'Kabin sempit ini hanya berisi kursi kayu dan sebuah meja operator telegraf.',
      exits: ['gerbong_makan', 'gerbong_bagasi'],
      witnesses: [],
      objects: [
        {
          id: 'meja_telegraf',
          aliases: ['meja', 'telegram', 'telegram_sobek', 'telegraf', 'pesan'],
          label: 'Meja operator',
          examineText: 'Di tepi meja operator tergeletak telegram_sobek bertuliskan: "GKZA GKLAN ZQW AJWI HEIW".',
          grantsItemId: 'telegram_sobek',
        },
      ],
    },
  },
  witnesses: {
    baroness: {
      id: 'baroness',
      name: 'Baroness Nadia Varga',
      role: 'Utusan dagang Eropa Timur',
      location: 'gerbong_makan',
      intro: 'Mengenakan mantel bulu hitam dan sarung tangan sutra dengan ketenangan dingin.',
      alibiSummary: 'Mengklaim duduk di gerbong makan sejak pukul 22:30.',
      dialogue: {
        alibi: '"Saya menikmati makan malam di sini bersama puluhan penumpang. Badai salju membuat semua orang gugup."',
        korban: '"Sir Arthur terlalu percaya pada gembok tua dan teh hangat sebelum tidur."',
        malam: '"Mungkin beliau sendiri turun di stasiun perlintasan demi menghindari wartawan."',
        defaultReply: '"Jangan menuduh tanpa bukti yang layak untuk didengar, Detektif."',
        evidenceReplies: {
          cufflink_perak: {
            text: '"Kancing perak? Banyak bangsawan memiliki desain serupa." Namun ia menarik lengan mantelnya lebih rapat.',
            pressureLevel: 2,
          },
          perjanjian_rahasia: {
            text: 'Tatapan dinginnya akhirnya retak. "Anda terlalu jauh melangkah, Detektif... kereta ini takkan berhenti sebelum fajar!"',
            pressureLevel: 4,
          },
          residu_sedatif: {
            text: '"Teh berbius? Barangkali jantung diplomat itu memang lemah."',
            pressureLevel: 3,
          },
        },
      },
    },
    kondektur: {
      id: 'kondektur',
      name: 'Thomas Hale',
      role: 'Kondektur kepala kereta',
      location: 'gerbong_bagasi',
      intro: 'Membawa lentera minyak redup dan kunci induk seluruh gerbong.',
      alibiSummary: 'Memeriksa sambungan rem depan saat badai mencapai jembatan.',
      dialogue: {
        alibi: '"Saya melihat seorang wanita bermantel bulu gelap melintas menuju gerbong bagasi tepat sebelum lampu meredup."',
        korban: '"Sir Arthur meminta jangan diganggu, dan mengunci pintu kompartemennya sendiri."',
        malam: '"Haruskah saya menarik tuas rem darurat untuk memanggil polisi di pos berikutnya, atau diam agar pelaku tak membuang bukti?"',
        defaultReply: '"Saya hanya menjaga rel dan jadwal kereta malam ini."',
        evidenceReplies: {
          perjanjian_rahasia: {
            text: '"Astaga, ini dokumen negara! Putuskan sekarang: peringatkan masinis atau rahasiakan hingga stasiun akhir!"',
            setsFlag: 'dilemma_kondektur_ready',
            pressureLevel: 2,
          },
        },
      },
    },
  },
  dilemmas: {
    dilemma_kondektur_ready: {
      id: 'dilemma_kondektur_ready',
      prompt: '[PERISTIWA BERCABANG] Haruskah kondektur memperingatkan masinis sekarang?',
      options: [
        {
          keyword: 'peringatkan',
          label: 'Kereta melambat menuju pos polisi terdekat.',
          resultLog:
            '[CABANG TERPILIH] Peluit kereta meraung di tengah badai salju. Pos polisi Edinburgh bersiap di peron depan.',
          mood: 'tegang',
          sound: 'discovery',
        },
        {
          keyword: 'rahasiakan',
          label: 'Biarkan kereta melaju normal agar pelaku tak panik.',
          resultLog:
            '[CABANG TERPILIH] Anda menjaga ketenangan gerbong sehingga Baroness tak menyadari rahasianya telah terbongkar.',
          sound: 'discovery',
        },
      ],
    },
  },
  episodes: [
    {
      number: 1,
      title: 'Penyelidikan Awal',
      briefing: '',
      objectiveLabel:
        'Ungkap kebenaran di balik hilangnya Sir Arthur Pendelton dan dakwa pelakunya.',
      unlocksLocations: ['kompartemen_4', 'gerbong_makan'],
      mood: 'noir',
      completionCheck: {
        minInventoryCount: 3,
        minHiddenClues: 1,
      },
      readyMessage: 'Akses area berikutnya kini dapat dibuka.',
    },
    {
      number: 2,
      title: 'Penelusuran Lanjutan',
      briefing: '',
      objectiveLabel:
        'Ungkap kebenaran di balik hilangnya Sir Arthur Pendelton dan dakwa pelakunya.',
      unlocksLocations: ['gerbong_bagasi', 'kabin_telegraf'],
      mood: 'noir',
      completionCheck: {
        requiredFlags: ['safe_opened'],
      },
      readyMessage: 'Akses area berikutnya kini dapat dibuka.',
    },
    {
      number: 3,
      title: 'Tahap Akhir',
      briefing: '',
      objectiveLabel:
        'Ungkap kebenaran di balik hilangnya Sir Arthur Pendelton dan dakwa pelakunya.',
      unlocksLocations: [],
      mood: 'tegang',
      completionCheck: {
        requiredFlags: ['__final_only__'],
      },
      readyMessage: '',
    },
  ],
  mapLines: (state: GameState) => {
    const mark = (id: string) =>
      state.location === id ? '*' : state.unlockedLocations.includes(id) ? ' ' : '#';
    return [
      '  ┌──────────────────┐     ┌──────────────────┐',
      `  │ [${mark('kompartemen_4')}] kompartemen_4 │────▶│ [${mark('gerbong_makan')}] gerbong_makan │`,
      '  └────────┬─────────┘     └────────┬─────────┘',
      '           │                        │',
      '  ┌────────▼─────────┐     ┌────────▼─────────┐',
      `  │ [${mark('gerbong_bagasi')}] gerbong_bagasi│◀───▶│ [${mark('kabin_telegraf')}] kabin_telegraf│`,
      '  └──────────────────┘     └──────────────────┘',
    ].join('\n');
  },
  culpritId: 'baroness',
  keyEvidenceGroups: [
    ['residu_sedatif', 'botol_kaca', 'cangkir_teh'],
    ['perjanjian_rahasia'],
    ['cufflink_perak', 'tiket_kereta'],
  ],
  motifRegex: /perjanjian|spionase|dokumen|curi|negara|rahasia|tambang/i,
  solutionSummary:
    'Baroness Nadia Varga membius teh Sir Arthur Pendelton dan mencuri dokumen perjanjian tambang utara sebelum menyembunyikannya di koper gerbong bagasi.',
  perfectTitle: 'TEPAT WAKTU DI STASIUN EDINBURGH',
  perfectEpilogue: [
    'Baroness Nadia Varga dibekuk saat kereta melambat menembus salju Edinburgh. Dokumen perjanjian negara berhasil dikembalikan utuh kepada kementerian.',
  ],
  partialTitle: 'JEJAK DI ATAS SALJU',
  partialEpilogue: [
    'Baroness berhasil diamankan, walau polisi masih harus menyisir kompartemen belakang untuk melengkapi seluruh bukti pembiusan.',
  ],
  compromiseTitle: 'KABUT DI PERON UTARA',
  compromiseEpilogue: ['Bukti kurang kuat membuat diplomat asing melarikan diri di bawah jaminan kekebalan.'],
  wrongTitle: 'DOKUMEN LENYAP DI TENGAH BADAI',
  wrongEpilogue: (accusedName: string) => [
    `Saat ${accusedName} diperiksa, Baroness melempar salinan telegram palsu ke tungku uap dan menghilang bersama koper rahasia.`,
  ],
  branchNoteBuilder: (b) =>
    b.dilemma_kondektur_ready
      ? 'Keputusan Anda bersama kondektur menentukan respons polisi di peron Edinburgh.'
      : 'Diselesaikan tanpa memicu alarm dini masinis.',
};

export const CASES: Record<CaseId, CaseDef> = {
  jam_2317: CASE_1_JAM_2317,
  teater_kabut: CASE_2_TEATER_KABUT,
  ekspres_tengah_malam: CASE_3_EKSPRES_MALAM,
};

export const CASE_LIST: CaseDef[] = [
  CASE_1_JAM_2317,
  CASE_2_TEATER_KABUT,
  CASE_3_EKSPRES_MALAM,
];
