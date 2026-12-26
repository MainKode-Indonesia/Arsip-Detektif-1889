interface CommandLegendProps {
  open: boolean;
  onToggle: () => void;
  onInsertCommand: (cmd: string) => void;
  vaultKeyword: string;
}

const COMMAND_GROUPS = (vaultKeyword: string) => [
  {
    title: 'Navigasi & Observasi',
    items: [
      { cmd: 'lihat', desc: 'Amati sekitar & objek terlihat' },
      { cmd: 'periksa ', desc: 'Periksa objek atau bukti' },
      { cmd: 'pergi ', desc: 'Pindah ke lokasi terbuka' },
      { cmd: 'peta', desc: 'Tampilkan peta ASCII' },
    ],
  },
  {
    title: 'Saksi & Percakapan',
    items: [
      { cmd: 'npc', desc: 'Buka menu tanya NPC bebas' },
      { cmd: 'saksi', desc: 'Daftar orang yang ditemui' },
      { cmd: 'interogasi ', desc: 'Tanya topik / tunjukkan bukti' },
    ],
  },
  {
    title: 'Bukti & Deduksi',
    items: [
      { cmd: 'papan', desc: 'Papan analisis, tali & catatan' },
      { cmd: 'tas', desc: 'Lihat bukti terkumpul' },
      { cmd: 'analisis ', desc: 'Uji forensik mendalam' },
      { cmd: '3d ', desc: 'Inspeksi bukti 3D' },
      { cmd: 'gabung ', desc: 'Kombinasikan dua bukti' },
      { cmd: 'petunjuk', desc: 'Catatan temuan Anda' },
      { cmd: `buka ${vaultKeyword} `, desc: 'Coba kode kombinasi 3 angka' },
      { cmd: 'sandi ', desc: 'Dekripsi Caesar Cipher' },
      { cmd: 'dakwa ', desc: 'Ajukan dakwaan akhir' },
    ],
  },
  {
    title: 'Kasus & Tampilan',
    items: [
      { cmd: 'episode', desc: 'Judul, lokasi, objektif & progress' },
      { cmd: 'lanjut', desc: 'Buka area berikutnya' },
      { cmd: 'pilih ', desc: 'Putuskan dilema cerita' },
      { cmd: 'crt kedip 10', desc: 'Atur kedip CRT (0-100)' },
      { cmd: 'crt warna hijau', desc: 'amber / hijau / putih' },
      { cmd: 'musik off', desc: 'Atur musik latar' },
      { cmd: 'sfx off', desc: 'Atur efek suara' },
      { cmd: 'menu', desc: 'Kembali ke daftar kasus' },
    ],
  },
];

export function CommandLegend({
  open,
  onToggle,
  onInsertCommand,
  vaultKeyword,
}: CommandLegendProps) {
  if (!open) {
    return (
      <div
        className="border-r shrink-0 flex flex-col items-center py-3 px-1.5 bg-[#090704]/80"
        style={{ borderColor: 'var(--crt-border)' }}
      >
        <button
          type="button"
          onClick={onToggle}
          title="Tampilkan legenda perintah"
          className="border px-2 py-1 text-[11px] leading-tight hover:opacity-85 cursor-pointer whitespace-nowrap [writing-mode:vertical-rl] rotate-180 tracking-wider"
          style={{
            borderColor: 'var(--crt-border-strong)',
            color: 'var(--crt-fg-bright)',
          }}
        >
          Legenda Perintah
        </button>
      </div>
    );
  }

  const groups = COMMAND_GROUPS(vaultKeyword);

  return (
    <aside
      className="w-60 xl:w-64 shrink-0 border-r flex flex-col min-h-0 bg-[#090704]/85"
      style={{ borderColor: 'var(--crt-border)' }}
    >
      <div
        className="flex items-center justify-between gap-2 px-3.5 py-2.5 border-b shrink-0"
        style={{ borderColor: 'var(--crt-border)' }}
      >
        <span
          className="text-xs font-semibold tracking-wider uppercase"
          style={{ color: 'var(--crt-fg-bright)' }}
        >
          Legenda Perintah
        </span>
        <button
          type="button"
          onClick={onToggle}
          className="border px-2 py-0.5 text-[11px] hover:opacity-85 cursor-pointer whitespace-nowrap"
          style={{
            borderColor: 'var(--crt-border-strong)',
            color: 'var(--crt-fg)',
          }}
        >
          Sembunyikan
        </button>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto px-3 py-3 space-y-4 crt-scroll">
        {groups.map((grp) => (
          <div key={grp.title} className="space-y-1.5">
            <div
              className="text-[10px] font-semibold tracking-wider uppercase pb-1 border-b"
              style={{
                borderColor: 'var(--crt-border)',
                color: 'var(--crt-accent)',
              }}
            >
              {grp.title}
            </div>
            <div className="space-y-1">
              {grp.items.map((item) => (
                <button
                  key={item.cmd}
                  type="button"
                  onClick={() => onInsertCommand(item.cmd)}
                  className="w-full text-left px-1.5 py-1 hover:bg-[#ffffff0b] transition-colors cursor-pointer block"
                >
                  <div
                    className="text-xs font-medium leading-tight truncate"
                    style={{ color: 'var(--crt-fg-bright)' }}
                  >
                    {item.cmd.trim()}
                  </div>
                  <div
                    className="text-[11px] leading-snug"
                    style={{ color: 'var(--crt-fg-dim)' }}
                  >
                    {item.desc}
                  </div>
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div
        className="px-3.5 py-2 border-t text-[10px] leading-snug shrink-0"
        style={{ borderColor: 'var(--crt-border)', color: 'var(--crt-fg-muted)' }}
      >
        Klik salah satu perintah untuk memasukkannya ke baris ketik.
      </div>
    </aside>
  );
}
