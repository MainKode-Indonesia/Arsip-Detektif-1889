import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

interface ChatHistoryMessage {
  role: 'visitor' | 'player' | 'system' | 'error';
  text: string;
}

interface PrologueChatBody {
  caseId?: unknown;
  caseTitle?: unknown;
  visitorName?: unknown;
  visitorRole?: unknown;
  aiContext?: unknown;
  messages?: unknown;
  userMessage?: unknown;
}

function getGenAIClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function extractSafeString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function buildSystemInstruction(params: {
  caseTitle: string;
  visitorName: string;
  visitorRole: string;
  aiContext: string;
}): string {
  return [
    `Anda memerankan ${params.visitorName}, ${params.visitorRole}, dalam game detektif klasik bergaya London akhir abad ke-19 (era Sherlock Holmes) berjudul "${params.caseTitle}".`,
    `Latar adegan: Anda baru saja tiba di kantor detektif swasta milik pemain (sang detektif) untuk meminta bantuan sebelum penyelidikan dimulai. Pemain belum datang ke TKP dan belum tahu apa pun di luar keterangan Anda.`,
    '',
    'KONTEKS KASUS (HANYA INFORMASI YANG ANDA KETAHUI — JANGAN MENAMBAH FAKTA YANG BERTENTANGAN):',
    params.aiContext,
    '',
    'ATURAN PERAN WAJIB:',
    '1. Selalu balas dalam Bahasa Indonesia yang alami, ekspresif, atmosferik, dan sesuai era 1889–1893.',
    '2. Tetap berada dalam karakter 100%. Jangan pernah menyebut diri sebagai AI, asisten, model, atau menyebut istilah game/terminal/kode.',
    '3. ANTI-SPOILER MUTLAK: Anda TIDAK tahu siapa pelaku sebenarnya, TIDAK tahu kode brankas/kotak/koper, TIDAK tahu sandi Caesar atau hasil dekripsinya, dan TIDAK tahu petunjuk rahasia pada barang bukti 3D. Jika pemain mendesak atau menebak, jawablah secara realistis sebagai orang yang memang cemas dan hanya tahu apa yang ia dengar/saksikan sebelum datang.',
    '4. Jawaban harus singkat dan tajam: 2 hingga 4 kalimat saja (sekitar 40–95 kata) agar nyaman dibaca di layar terminal retro.',
    '5. Tanggapi langsung pertanyaan atau komentar spesifik dari detektif (pemain). Bila percakapan sudah terasa cukup atau pemain berniat segera pergi ke lokasi kejadian, Anda boleh mempersilakannya berangkat (tanpa menulis perintah kode seperti "/berangkat"; cukup secara alami seperti "Kereta kuda saya menunggu di luar jika Anda siap berangkat.").',
  ].join('\n');
}

function sanitizeHistory(raw: unknown): ChatHistoryMessage[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item) => {
      const role = item.role;
      const text = typeof item.text === 'string' ? item.text.trim().slice(0, 800) : '';
      if (
        (role === 'visitor' || role === 'player' || role === 'system' || role === 'error') &&
        text
      ) {
        return { role, text };
      }
      return null;
    })
    .filter((item): item is ChatHistoryMessage => item !== null)
    .slice(-14);
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '256kb' }));

  app.post('/api/prologue-chat', async (req: Request, res: Response) => {
    const body = (req.body ?? {}) as PrologueChatBody;
    const caseTitle = extractSafeString(body.caseTitle, 160);
    const visitorName = extractSafeString(body.visitorName, 120);
    const visitorRole = extractSafeString(body.visitorRole, 180);
    const aiContext = extractSafeString(body.aiContext, 2500);
    const userMessage = extractSafeString(body.userMessage, 600);
    const history = sanitizeHistory(body.messages);

    if (!visitorName || !aiContext || !userMessage) {
      res.status(400).json({ error: 'Data percakapan atau pesan tidak lengkap.' });
      return;
    }

    const ai = getGenAIClient();
    if (!ai) {
      res.status(500).json({
        error:
          'GEMINI_API_KEY belum tersedia di server. Silakan atur GEMINI_API_KEY pada Settings > Secrets, atau ketik "berangkat" untuk langsung menuju TKP.',
      });
      return;
    }

    const transcriptLines = history
      .filter((m) => m.role === 'visitor' || m.role === 'player')
      .map((m) => `${m.role === 'player' ? 'Detektif' : visitorName}: ${m.text}`);

    const promptInput = [
      transcriptLines.length > 0
        ? `Riwayat percakapan di kantor detektif:\n${transcriptLines.join('\n')}`
        : 'Percakapan baru dimulai di kantor detektif.',
      '',
      `Detektif: ${userMessage}`,
      `${visitorName}:`,
    ].join('\n');

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: promptInput,
        system_instruction: buildSystemInstruction({
          caseTitle: caseTitle || 'Kasus Misteri London',
          visitorName,
          visitorRole: visitorRole || 'Klien',
          aiContext,
        }),
        generation_config: {
          thinking_level: 'low',
        },
        store: false,
      });

      const replyText = (interaction.output_text ?? '').trim();
      if (!replyText) {
        res.status(502).json({
          error: 'Respon kosong dari layanan percakapan. Silakan coba kirim ulang pertanyaan Anda.',
        });
        return;
      }

      res.json({ reply: replyText });
    } catch (err: unknown) {
      const e = err as { status?: number; message?: string };
      const status = typeof e?.status === 'number' && e.status >= 400 && e.status < 600 ? e.status : 500;
      const message =
        typeof e?.message === 'string' && e.message.trim()
          ? e.message.trim()
          : 'Gagal menghubungi layanan percakapan.';
      console.error('[/api/prologue-chat] Error:', status, message);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/npc-chat', async (req: Request, res: Response) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const caseTitle = extractSafeString(body.caseTitle, 160);
    const npcName = extractSafeString(body.npcName, 120);
    const npcRole = extractSafeString(body.npcRole, 180);
    const npcPersona = extractSafeString(body.npcPersona, 2200);
    const locationName = extractSafeString(body.locationName, 120);
    const pressure =
      typeof body.pressure === 'number' && Number.isFinite(body.pressure)
        ? Math.max(0, Math.min(10, Math.round(body.pressure)))
        : 0;
    const userMessage = extractSafeString(body.userMessage, 600);
    const history = sanitizeHistory(body.messages);
    const knownEvidence = Array.isArray(body.knownEvidence)
      ? body.knownEvidence
          .filter((v): v is string => typeof v === 'string')
          .map((v) => v.trim().slice(0, 120))
          .filter(Boolean)
          .slice(0, 20)
      : [];

    if (!npcName || !npcPersona || !userMessage) {
      res.status(400).json({ error: 'Data NPC atau pertanyaan tidak lengkap.' });
      return;
    }

    const ai = getGenAIClient();
    if (!ai) {
      res.status(500).json({
        error:
          'GEMINI_API_KEY belum tersedia di server. Silakan atur GEMINI_API_KEY pada Settings > Secrets, atau gunakan perintah "interogasi <saksi> <alibi|korban|malam>" di terminal.',
      });
      return;
    }

    const systemInstruction = [
      `Anda memerankan ${npcName}, ${npcRole}, dalam game detektif klasik London era akhir abad ke-19 berjudul "${caseTitle || 'Kasus Misteri London'}".`,
      `Lokasi percakapan saat ini: ${locationName || 'lokasi kejadian'}.`,
      `Tingkat tekanan saat ini (0 tenang – 5+ terdesak): ${pressure}.`,
      '',
      'PROFIL & PENGETAHUAN KARAKTER:',
      npcPersona,
      '',
      knownEvidence.length > 0
        ? `Barang bukti yang SUDAH ditemukan & mungkin ditunjukkan detektif:\n- ${knownEvidence.join('\n- ')}`
        : 'Detektif belum menunjukkan barang bukti khusus kepada Anda.',
      '',
      'ATURAN PERAN WAJIB:',
      '1. Balas selalu dalam Bahasa Indonesia alami sesuai era 1889–1893, singkat dan tajam (2–4 kalimat).',
      '2. Tetap 100% dalam karakter. Jangan pernah menyebut diri sebagai AI, model, atau istilah game.',
      '3. Jika Anda bukan pelaku, jawablah jujur sesuai alibi dan rasa cemas Anda. Jika Anda memang mencurigakan atau menyembunyikan sesuatu, bersikaplah defensif dan jangan mengaku terang-terangan kecuali benar-benar terpojok oleh bukti kuat — namun JANGAN PERNAH membocorkan kode brankas/kotak/koper, sandi Caesar, atau jawaban akhir secara cuma-cuma.',
      '4. Jangan menyebutkan item atau ruangan tersembunyi yang belum ada pada daftar barang bukti yang ditemukan detektif.',
      '5. Tanggapi langsung pertanyaan atau bukti spesifik yang diajukan detektif.',
    ].join('\n');

    const transcriptLines = history
      .filter((m) => m.role === 'visitor' || m.role === 'player')
      .map((m) => `${m.role === 'player' ? 'Detektif' : npcName}: ${m.text}`);

    const promptInput = [
      transcriptLines.length > 0
        ? `Riwayat percakapan dengan ${npcName}:\n${transcriptLines.join('\n')}`
        : `Detektif baru saja menghampiri ${npcName} untuk bertanya.`,
      '',
      `Detektif: ${userMessage}`,
      `${npcName}:`,
    ].join('\n');

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: promptInput,
        system_instruction: systemInstruction,
        generation_config: {
          thinking_level: 'low',
        },
        store: false,
      });

      const replyText = (interaction.output_text ?? '').trim();
      if (!replyText) {
        res.status(502).json({
          error: 'Respon kosong dari layanan percakapan NPC. Silakan coba kirim ulang pertanyaan Anda.',
        });
        return;
      }

      res.json({ reply: replyText });
    } catch (err: unknown) {
      const e = err as { status?: number; message?: string };
      const status = typeof e?.status === 'number' && e.status >= 400 && e.status < 600 ? e.status : 500;
      const message =
        typeof e?.message === 'string' && e.message.trim()
          ? e.message.trim()
          : 'Gagal menghubungi layanan percakapan NPC.';
      console.error('[/api/npc-chat] Error:', status, message);
      res.status(status).json({ error: message });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, HOST, () => {
    console.log(`Server berjalan di http://${HOST}:${PORT} (${isProd ? 'production' : 'development'})`);
  });
}

startServer().catch((err) => {
  console.error('Gagal memulai server:', err);
  process.exit(1);
});
