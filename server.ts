import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

function createGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const dreamSchema = {
  type: Type.OBJECT,
  properties: {
    title: {
      type: Type.STRING,
      description: 'Titolo poetico ed evocativo del sogno in italiano (3-6 parole).',
    },
    archetype: {
      type: Type.STRING,
      description: 'Archetipo junghiano dominante (es. L’Ombra, L’Anima, Il Sé, Il Vecchio Saggio, La Soglia, La Grande Madre, L’Eroe, Il Trickster).',
    },
    emotionalTone: {
      type: Type.STRING,
      description: 'Tonalità emotiva prevalente del sogno in 1-2 parole italiane (es. Meraviglia sospesa, Inquietudine lucida, Nostalgia luminosa).',
    },
    summary: {
      type: Type.STRING,
      description: 'Sintesi evocativa in 2 frasi del nucleo simbolico del sogno.',
    },
    jungianReading: {
      type: Type.STRING,
      description: 'Lettura junghiana approfondita e personale del sogno in italiano (2-3 paragrafi ben scritti, tono colto, empatico ed evocativo).',
    },
    symbols: {
      type: Type.ARRAY,
      description: 'Da 3 a 5 simboli chiave emersi nel sogno con la loro lettura simbolica.',
      items: {
        type: Type.OBJECT,
        properties: {
          symbol: { type: Type.STRING, description: 'Nome del simbolo (1-2 parole).' },
          meaning: { type: Type.STRING, description: 'Significato archetipico nel contesto di questo sogno (1-2 frasi).' },
        },
        required: ['symbol', 'meaning'],
      },
    },
    themes: {
      type: Type.ARRAY,
      description: 'Da 2 a 4 temi psicologici ricorrenti (es. Trasformazione, Ricerca di identità, Soglia interiore, Riconciliazione).',
      items: { type: Type.STRING },
    },
    reflectionQuestion: {
      type: Type.STRING,
      description: 'Una domanda finale delicata e incisiva per aiutare il sognatore a dialogare con l’inconscio nella vita di veglia.',
    },
    visualMotif: {
      type: Type.STRING,
      description: 'Scegli esattamente uno tra: observatory, ocean, forest, eclipse, labyrinth.',
    },
  },
  required: [
    'title',
    'archetype',
    'emotionalTone',
    'summary',
    'jungianReading',
    'symbols',
    'themes',
    'reflectionQuestion',
    'visualMotif',
  ],
};

const SYSTEM_INSTRUCTION =
  'Sei un analista onirico di orientamento junghiano per "Dreams by Ray D — Il Linguaggio dei Sogni". ' +
  'Interpreti i sogni in italiano con profondità psicologica, finezza letteraria ed empatia, senza mai essere fatalista o banale. ' +
  'Esplora gli archetipi (Ombra, Anima/Animus, Sé, Soglia, Persona, Vecchio Saggio, Grande Madre), i simboli personali e collettivi, e il movimento di individuazione. ' +
  'Restituisci esclusivamente JSON conforme allo schema richiesto.';

async function callDreamModel(ai: GoogleGenAI, model: string, contents: string) {
  const config: Record<string, unknown> = {
    systemInstruction: SYSTEM_INSTRUCTION,
    responseMimeType: 'application/json',
    responseSchema: dreamSchema,
  };
  if (model === 'gemini-4-hydrogen') {
    config.thinkingConfig = { thinkingLevel: ThinkingLevel.LOW };
  }

  const response = await ai.models.generateContent({
    model,
    contents,
    config,
  });

  const raw = (response.text ?? '')
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/, '');
  if (!raw) {
    throw new Error('Risposta vuota dal modello.');
  }
  return JSON.parse(raw);
}

async function interpretWithRetry(ai: GoogleGenAI, dreamText: string, mood?: string, lucid?: boolean) {
  const contextLines = [
    `Racconto del sogno:\n${dreamText}`,
    mood ? `Stato d'animo al risveglio: ${mood}` : null,
    lucid ? 'Il sognatore ha percepito tratti di sogno lucido.' : null,
  ]
    .filter(Boolean)
    .join('\n\n');

  const attempts: { model: string; delayMs: number }[] = [
    { model: 'gemini-4-hydrogen', delayMs: 0 },
    { model: 'gemini-4-hydrogen', delayMs: 800 },
    { model: 'gemini-3.1-flash-lite', delayMs: 300 },
    { model: 'gemini-3.1-flash-lite', delayMs: 900 },
  ];

  let lastError: unknown;
  for (const step of attempts) {
    if (step.delayMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, step.delayMs));
    }
    try {
      return await callDreamModel(ai, step.model, contextLines);
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isTransient = /503|429|UNAVAILABLE|high demand|overloaded|temporarily/i.test(msg);
      if (!isTransient && step.model === 'gemini-3.1-flash-lite') {
        throw err;
      }
    }
  }
  throw lastError;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, app: 'Dreams by Ray D' });
  });

  app.post('/api/dreams/interpret', async (req, res) => {
    try {
      const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
      const mood = typeof req.body?.mood === 'string' ? req.body.mood.trim() : undefined;
      const lucid = Boolean(req.body?.lucid);

      if (text.length < 5) {
        res.status(400).json({ error: 'Descrivi il tuo sogno con almeno 5 caratteri.' });
        return;
      }

      if (text.length > 6000) {
        res.status(400).json({ error: 'Il testo del sogno supera il limite di 6000 caratteri.' });
        return;
      }

      const ai = createGeminiClient();
      if (!ai) {
        res.status(503).json({
          error:
            'Chiave Gemini API non configurata sul server. Controlla la sezione Settings > Secrets per abilitare l’interpretazione AI.',
        });
        return;
      }

      const parsed = await interpretWithRetry(ai, text, mood, lucid);
      res.json(parsed);
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'Errore imprevisto durante l’interpretazione del sogno.';
      console.error('Error interpreting dream:', error);
      res.status(500).json({
        error: `Impossibile completare l’interpretazione: ${message}`,
      });
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Dreams by Ray D server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Dreams by Ray D server:', err);
  process.exit(1);
});
