<div align="center">

```text
 █████╗ ██████╗ ███████╗██╗██████╗     ██████╗ ███████╗████████╗███████╗██╗  ██╗████████╗██╗███████╗
██╔══██╗██╔══██╗██╔════╝██║██╔══██╗    ██╔══██╗██╔════╝╚══██╔══╝██╔════╝██║ ██╔╝╚══██╔══╝██║██╔════╝
███████║██████╔╝███████╗██║██████╔╝    ██║  ██║█████╗     ██║   █████╗  █████╔╝    ██║   ██║█████╗  
██╔══██║██╔══██╗╚════██║██║██╔═══╝     ██║  ██║██╔══╝     ██║   ██╔══╝  ██╔═██╗    ██║   ██║██╔══╝  
██║  ██║██║  ██║███████║██║██║         ██████╔╝███████╗   ██║   ███████╗██║  ██╗   ██║   ██║██║     
╚═╝  ╚═╝╚═╝  ╚═╝╚══════╝╚═╝╚═╝         ╚═════╝ ╚══════╝   ╚═╝   ╚══════╝╚═╝  ╚═╝   ╚═╝   ╚═╝╚═╝     
                                       — 1 8 8 9 —
```

# Arsip Detektif 1889

**Game detektif interaktif bergaya terminal CRT era 1980-an** dengan teka-teki logika, penyelidikan bebas spoiler, percakapan dinamis bersama klien & saksi, papan analisis bertali elastis, catatan pribadi berenkripsi, inspeksi barang bukti 3D, dan musik latar *lo-fi noir*.

![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-7-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=flat-square&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![Three.js](https://img.shields.io/badge/Three.js-0.187-000000?style=flat-square&logo=three.js&logoColor=white)
![Express](https://img.shields.io/badge/Express-4-000000?style=flat-square&logo=express&logoColor=white)

</div>

---

## Tentang Permainan

Di **Arsip Detektif 1889**, Anda berperan sebagai detektif swasta di London abad ke-19 yang menangani tiga berkas perkara misterius melalui sebuah terminal arsip kuno tahun 1980-an.

Setiap penyelidikan dirancang **tanpa petunjuk instan (zero-spoiler)**: misi hanya menampilkan **judul kasus**, **lokasi saat ini**, **satu objektif akhir tunggal**, serta **persentase progres**. Untuk memecahkan perkara, Anda harus mengamati lokasi secara cermat, memeriksa benda satu per satu, menginterogasi saksi, menganalisis barang bukti 3D, memecahkan sandi, dan merangkai sendiri hipotesis Anda di Papan Analisis.

---

## Fitur Utama

- **Antarmuka Terminal CRT 1980-an yang Dapat Diatur**
  - Tema warna fosfor: `amber`, `hijau`, dan `putih` (monokrom).
  - Pengaturan intensitas efek kedap-kedip (`flicker`), `scanline`, dan pendaran fosfor (`glow`) dari `0–100%`.
  - Mendukung input baris perintah interaktif (lengkap dengan riwayat `↑/↓` dan *autocomplete* `Tab`) maupun tombol aksi cepat.
  - **Legenda Perintah** di sisi kiri yang dapat disembunyikan/dimunculkan dan diklik untuk langsung menyisipkan perintah.

- **Prolog Cerita & Percakapan Interaktif Real-Time**
  - Setiap kasus dibuka di kantor detektif pribadi bersama klien atau aparat kepolisian yang datang meminta bantuan.
  - Didukung percakapan bebas yang kontekstual dan anti-spoiler melalui server backend.
  - Dilengkapi animasi teks muncul huruf demi huruf (*typewriter*) beserta efek suara mesin ketik mekanis.

- **Ponsel Chat NPC Bergaya WhatsApp**
  - Tombol ponsel mengambang di pojok kanan bawah layar saat penyelidikan berlangsung.
  - Hanya menampilkan **NPC/saksi yang sudah Anda temui dan aktif** pada kasus tersebut.
  - Mendukung penyebutan barang bukti dari inventaris langsung di dalam percakapan.

- **Papan Analisis Penuh (Full-Canvas) & Modal Catatan Berenkripsi**
  - Seluruh kartu di papan ditambahkan, disunting, dan dihapus secara manual oleh pemain (*tidak otomatis*).
  - Pilihan jenis kartu: **Bukti**, **Saksi**, **Lokasi**, **Dugaan**, dan **Kebenaran**.
  - **Tali elastis berbasis fisika pegas**: tarik atau klik pin kartu untuk menghubungkan antar kartu, seret lengkungan tali, klik dua kali untuk meluruskan, dan klik kanan untuk memutus.
  - Mendukung **Zoom In / Zoom Out** (`40%–180%`) melalui tombol `−` / `%` / `+` maupun `Ctrl` + scroll.
  - **Modal Catatan Pribadi**: klik tombol **Catatan** di bagian atas papan untuk menulis kronologi & kesimpulan tanpa menghalangi ruang kerja papan, lengkap dengan fitur **enkripsi & dekripsi kata sandi**.

- **Inspektor Barang Bukti 3D Interaktif**
  - Dibangun dengan **Three.js**: putar, zoom, dan amati artefak bukti fisik secara menyeluruh dari berbagai sudut untuk menemukan detail tersembunyi.

- **Teka-Teki Logika, Sandi & Alur Bercabang**
  - Eksplorasi ruangan berlapis dengan pembukaan akses bertahap berdasarkan progres.
  - Sistem kombinasi dua barang bukti (`gabung`), dekoder sandi klasik **Caesar Cipher** & **Atbash** (`sandi`), brankas/gembok kombinasi 3 angka, serta dilema cerita bercabang yang memengaruhi catatan akhir perkara.

- **Audio Noir Prosedural (Web Audio API)**
  - Musik latar *lo-fi* detektif yang dapat diatur volumenya, dimatikan, atau diganti suasananya (`noir`, `tegang`, `sunyi`).
  - Efek suara retro untuk ketikan tombol, mesin ketik percakapan, penemuan bukti, kesalahan, dan putusan akhir.

- **Penyimpanan Lokal Otomatis**
  - Progres setiap kasus, susunan kartu & tali pada Papan Analisis, catatan pribadi (beserta status enkripsinya), dan preferensi CRT/audio tersimpan otomatis di `localStorage` peramban.

---

## Berkas Kasus

| No | Judul Kasus | Tingkat | Premis Singkat | Objektif Akhir |
| :-: | :--- | :---: | :--- | :--- |
| **1** | **Misteri Lingkaran Jam 23:17** | Menantang | Lord Alistair Vance tewas di ruang kerja terkunci dari dalam. Jam saku kuningan berhenti di 23:17. | Ungkap kebenaran di balik kematian Lord Alistair Vance dan dakwa pelakunya. |
| **2** | **Lakon Terakhir di Teater Bellini** | Sulit | Prima donna Isabella Moretti roboh di ruang rias tepat saat lampu gas babak kedua meredup tiga detik. | Ungkap kebenaran di balik kematian Isabella Moretti dan dakwa pelakunya. |
| **3** | **Jejak Emas di Kereta Ekspres Utara** | Master | Diplomat Sir Arthur Pendelton lenyap di atas jembatan besi tengah malam. Koper rahasianya tinggal cangkang kosong. | Ungkap kebenaran di balik hilangnya Sir Arthur Pendelton dan dakwa pelakunya. |

---

## Referensi Perintah Terminal

### Navigasi & Investigasi
| Perintah | Fungsi |
| :--- | :--- |
| `lihat` / `l` | Mengamati lingkungan sekitar dan objek yang terlihat dari jauh |
| `periksa <objek>` | Memeriksa objek atau detail barang bukti di inventaris |
| `pergi <lokasi>` | Berpindah ke lokasi lain yang sudah terbuka |
| `peta` | Menampilkan peta ASCII lokasi kasus |
| `episode` / `misi` | Menampilkan judul kasus, lokasi, objektif akhir, dan progres |
| `lanjut` | Membuka area berikutnya jika progres mencukupi |

### Saksi & Interogasi
| Perintah | Fungsi |
| :--- | :--- |
| `saksi` | Daftar orang yang sudah Anda temui |
| `npc [id]` / `chat [id]` | Membuka percakapan langsung melalui ponsel |
| `interogasi <id> [topik\|bukti]` | Menanyakan `alibi`, `korban`, `malam`, atau menunjukkan bukti |
| `pilih <opsi>` | Mengambil keputusan pada peristiwa bercabang |

### Bukti, Deduksi & Sidang Akhir
| Perintah | Fungsi |
| :--- | :--- |
| `papan` / `analisis` | Membuka Papan Analisis penuh |
| `catatan` | Membuka menu Catatan Pribadi (dukungan `lihat`, `tulis`, `enkripsi`, `dekripsi`, `hapus`) |
| `tas` / `inv` | Daftar barang bukti yang telah terkumpul |
| `analisis <bukti>` | Uji forensik atau pemeriksaan mendalam pada bukti |
| `3d [bukti]` | Membuka Inspektor Barang Bukti 3D |
| `gabung <bukti1> <bukti2>` | Mengombinasikan dua barang bukti |
| `petunjuk` / `deduksi` | Menampilkan daftar temuan khusus yang sudah tercatat |
| `buka <objek> <kode>` | Mencoba kombinasi 3 angka pada brankas, kotak, atau koper |
| `sandi <teks> <geser>` | Dekoder **Caesar Cipher** (atau `sandi atbash <teks>`) |
| `dakwa <saksi> <b1> <b2> [motif]` | Mengajukan dakwaan akhir untuk menutup kasus |

### Tampilan, Audio & Sistem
| Perintah | Fungsi |
| :--- | :--- |
| `crt kedip\|scanline\|kilau <0-100>` | Mengatur intensitas efek visual CRT |
| `crt warna <amber\|hijau\|putih>` | Mengganti tema warna fosfor CRT |
| `musik <on\|off\|0-100\|tema noir/tegang/sunyi>` | Mengatur musik latar lo-fi |
| `sfx <on\|off>` | Mengaktifkan atau mematikan efek suara retro |
| `kasus [1\|2\|3]` | Melihat daftar kasus atau berpindah kasus |
| `simpan` / `bersih` / `menu` / `ulang` | Menyimpan, membersihkan layar, ke menu utama, atau mengulang kasus |

---

## Teknologi yang Digunakan

- **Frontend**: React 19, TypeScript, Vite 8, Tailwind CSS v4, Lucide React
- **Visualisasi 3D**: Three.js
- **Audio**: Web Audio API (sintesis musik latar *lo-fi* & SFX prosedural)
- **Backend**: Node.js, Express 4 (`server.ts`)
- **Percakapan Dinamis**: `@google/genai` (dipanggil melalui endpoint server-side)

---

## Struktur Proyek

```text
├── server.ts                      # Server Express + integrasi Vite & API percakapan
├── index.html                     # Entry point HTML & metadata halaman
├── package.json                   # Skrip & dependensi proyek
├── .env.example                   # Contoh konfigurasi variabel lingkungan
└── src/
    ├── App.tsx                    # Orkestrasi layar (Menu, Prolog, Terminal, Analisis, Ending)
    ├── index.css                  # Styling Tailwind & efek visual CRT
    ├── main.tsx                   # Mount point React
    ├── components/
    │   ├── BootMenu.tsx           # Menu utama pemilihan 3 kasus bergaya CRT 80-an
    │   ├── PrologueChat.tsx       # Layar prolog interaktif di kantor detektif
    │   ├── PhoneChatWidget.tsx    # Widget ponsel chat NPC bergaya WhatsApp
    │   ├── AnalysisBoardMenu.tsx  # Papan analisis zoomable, tali elastis & modal catatan
    │   ├── CommandLegend.tsx      # Panel legenda perintah yang dapat disembunyikan
    │   ├── EvidenceViewer3D.tsx   # Antarmuka inspeksi barang bukti 3D
    │   └── TypewriterText.tsx     # Animasi teks mesin ketik beserta efek suara
    ├── data/
    │   ├── cases.ts               # Definisi lengkap 3 kasus, saksi, lokasi, dan dilema
    │   └── mystery.ts             # Data lokasi, bukti, sandi, dan saksi Kasus 1
    ├── engine/
    │   ├── commandParser.ts       # Parser perintah terminal, evaluasi dakwaan & autocomplete
    │   ├── audio.ts               # Engine musik latar lo-fi & SFX Web Audio API
    │   ├── cipher.ts              # Utilitas Caesar, Atbash & enkripsi catatan pribadi
    │   └── progress.ts            # Perhitungan persentase progres kasus
    ├── three/
    │   └── evidenceArtifacts.ts   # Model 3D prosedural barang bukti (Three.js)
    └── types/
        └── game.ts                # Definisi tipe TypeScript seluruh state & kasus
```

---

## Endpoint Server

| Method | Endpoint | Deskripsi |
| :---: | :--- | :--- |
| `POST` | `/api/prologue-chat` | Menangani percakapan prolog dengan klien/polisi di kantor detektif sesuai konteks kasus (anti-spoiler). |
| `POST` | `/api/npc-chat` | Menangani percakapan bebas dengan saksi/NPC yang sudah ditemui berdasarkan informasi yang diketahui pemain. |

---

## Memulai Secara Lokal

### Prasyarat
- **Node.js** v20 atau lebih baru
- **npm**
- **API Key Gemini** (dibutuhkan untuk fitur percakapan interaktif pada `/api/prologue-chat` dan `/api/npc-chat`)

### Instalasi

1. **Pasang dependensi**
   ```bash
   npm install
   ```

2. **Atur variabel lingkungan**
   Salin `.env.example` menjadi `.env`, lalu isi nilainya:
   ```env
   GEMINI_API_KEY="MASUKKAN_API_KEY_ANDA"
   APP_URL="http://localhost:3000"
   ```

3. **Jalankan server pengembangan**
   ```bash
   npm run dev
   ```
   Aplikasi berjalan di `http://localhost:3000`.

### Skrip Lainnya

```bash
# Memeriksa tipe TypeScript
npm run lint

# Membangun bundle produksi
npm run build

# Menjalankan server produksi
npm start

# Membersihkan hasil build
npm run clean
```

---

<div align="center">
  <sub>Selamat menyelidiki, Detektif. Setiap detail kecil selalu menyimpan sebuah jejak.</sub>
</div>
