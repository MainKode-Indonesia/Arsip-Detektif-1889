/**
 * Real cipher engine for:
 * 1. Terminal Caesar cipher puzzle (`sandi <teks> [geser]`).
 * 2. Player personal notepad encryption/decryption with password verification.
 */

const MAGIC_PREFIX = 'ARSIP1889::';

export function caesarShift(text: string, shift: number): string {
  const norm = ((shift % 26) + 26) % 26;
  let out = '';
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (code >= 65 && code <= 90) {
      out += String.fromCharCode(((code - 65 + norm) % 26) + 65);
    } else if (code >= 97 && code <= 122) {
      out += String.fromCharCode(((code - 97 + norm) % 26) + 97);
    } else {
      out += text[i];
    }
  }
  return out;
}

export function atbashCipher(text: string): string {
  let out = '';
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (code >= 65 && code <= 90) {
      out += String.fromCharCode(90 - (code - 65));
    } else if (code >= 97 && code <= 122) {
      out += String.fromCharCode(122 - (code - 97));
    } else {
      out += text[i];
    }
  }
  return out;
}

function deriveKeyBytes(passphrase: string): number[] {
  const clean = passphrase.trim() || '1889';
  const bytes: number[] = [];
  for (let i = 0; i < clean.length; i++) {
    bytes.push(clean.charCodeAt(i) & 0xff);
  }
  // Simple deterministic diffusion so short keys still vary well
  let acc = 0x5a;
  for (let i = 0; i < bytes.length; i++) {
    acc = (acc * 31 + bytes[i]) & 0xff;
    bytes[i] = (bytes[i] ^ acc) & 0xff;
  }
  return bytes;
}

export function encryptNoteText(plainText: string, passphrase: string): string {
  const key = deriveKeyBytes(passphrase);
  const payload = MAGIC_PREFIX + plainText;
  const encoder = new TextEncoder();
  const data = encoder.encode(payload);
  let hex = '';
  for (let i = 0; i < data.length; i++) {
    const k = key[i % key.length] ^ ((i * 17) & 0xff);
    const enc = data[i] ^ k;
    hex += enc.toString(16).toUpperCase().padStart(2, '0');
  }
  // Group in 8-char cipher blocks for authentic retro telegram appearance
  const chunks: string[] = [];
  for (let i = 0; i < hex.length; i += 8) {
    chunks.push(hex.slice(i, i + 8));
  }
  return chunks.join(' ');
}

export function decryptNoteText(
  cipherText: string,
  passphrase: string,
): { ok: true; text: string } | { ok: false; error: string } {
  const hex = cipherText.replace(/\s+/g, '').trim();
  if (!hex || hex.length % 2 !== 0 || !/^[0-9A-Fa-f]+$/.test(hex)) {
    return { ok: false, error: 'Format sandi tidak valid atau rusak.' };
  }
  const key = deriveKeyBytes(passphrase);
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    const enc = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
    const k = key[i % key.length] ^ ((i * 17) & 0xff);
    bytes[i] = enc ^ k;
  }
  try {
    const decoder = new TextDecoder('utf-8', { fatal: false });
    const decoded = decoder.decode(bytes);
    if (!decoded.startsWith(MAGIC_PREFIX)) {
      return { ok: false, error: 'Kunci dekripsi salah. Isi catatan tidak dapat dibuka.' };
    }
    return { ok: true, text: decoded.slice(MAGIC_PREFIX.length) };
  } catch {
    return { ok: false, error: 'Gagal mendekripsi catatan dengan kunci tersebut.' };
  }
}
