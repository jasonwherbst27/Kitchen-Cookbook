import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const MAX_IMAGES = 8;
const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);

const BUILT_IN_SPICE_CATALOG: readonly string[] = [
  // Dried & Fresh Herbs
  'basil', 'bay leaf', 'chervil', 'chives', 'cilantro', 'curry leaf', 'dill',
  'epazote', 'lemon balm', 'lemongrass', 'marjoram', 'mint', 'oregano',
  'parsley', 'rosemary', 'sage', 'savory', 'tarragon', 'thyme',
  // Warm & Baking Spices
  'allspice', 'anise', 'caraway', 'cardamom', 'cinnamon', 'cloves', 'coriander',
  'fennel seed', 'ginger', 'mace', 'mahlab', 'nutmeg', 'poppy seed', 'saffron',
  'star anise', 'vanilla',
  // Peppers & Ground Heat
  'aleppo pepper', 'black pepper', 'cayenne', 'chili powder', 'crushed red pepper',
  'green peppercorn', 'mustard seed', 'paprika', 'pink peppercorn',
  'smoked paprika', 'urfa biber', 'white pepper',
  // Mexican & Latin Chiles
  'ají amarillo', 'ancho chile', 'california chile', 'cascabel', 'chilaca',
  'chile de árbol', 'chilhuacle', 'chiltepin', 'chipotle', 'costeño chile',
  'guajillo', 'güero chile', 'habanero', 'jalapeño', 'manzano chile',
  'morita chile', 'mulato chile', 'new mexico chile', 'pasilla', 'pequin chile',
  'poblano', 'puya chile', 'rocoto', 'scotch bonnet', 'serrano', 'tajín',
  // Asian Hot Peppers & Pastes
  "bird's eye chili", 'byadgi chili', 'cheongyang chili', 'chili crisp',
  'doubanjiang', 'erjingtiao chili', 'facing heaven chili', 'ghost pepper',
  'gochugaru', 'gochujang', 'guntur chili', 'ichimi togarashi',
  'indian green chili', 'kashmiri chili', 'prik kee noo', 'sambal oelek',
  'shichimi togarashi', 'shishito', 'siling labuyo', 'sriracha',
  'szechuan peppercorn', 'tien tsin chili', 'yuzu kosho',
  // Earthy, Savory & Global
  'annatto', 'asafoetida', 'celery salt', 'celery seed', 'cumin', 'fenugreek',
  'garlic powder', 'garlic salt', 'juniper berry', 'lavender', 'nigella seed',
  'nutritional yeast', 'onion powder', 'sea salt', 'sesame seed', 'smoked salt',
  'sumac', 'turmeric',
  // Blends & Seasonings
  'apple pie spice', 'berbere', 'cajun seasoning', 'chinese five-spice',
  'curry powder', 'everything bagel', 'furikake', 'garam masala',
  'herbes de provence', 'italian seasoning', 'lemon pepper', 'old bay',
  'poultry seasoning', 'pumpkin pie spice', 'ras el hanout', 'taco seasoning',
  "za'atar",
];

function foldText(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ');
}

const CATALOG_BY_FOLDED = new Map<string, string>();
for (const item of BUILT_IN_SPICE_CATALOG) {
  CATALOG_BY_FOLDED.set(foldText(item), item);
}

const SCAN_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    matchedBuiltIn: {
      type: 'array',
      description:
        'Exact lowercase canonical strings copied verbatim from the provided built-in catalog for every spice, herb, seasoning blend, dried chile, hot pepper, or chili paste visible in the photos.',
      items: { type: 'string' },
    },
    customItems: {
      type: 'array',
      description:
        'Any real spices, herbs, seasoning blends, peppers, or chiles clearly visible in the photos that are NOT in the built-in catalog. Do not include generic brand names alone or non-spice pantry items.',
      items: {
        type: 'object',
        properties: {
          name: {
            type: 'string',
            description: 'Clean, concise spice or pepper name (e.g. "adobo seasoning", "hatch chile", "black garlic powder").',
          },
          kind: {
            type: 'string',
            enum: ['spice', 'pepper'],
            description: '"pepper" for hot peppers, dried chiles, chile powders, chili pastes, or peppercorns; "spice" for herbs, spices, salts, and seasoning blends.',
          },
        },
        required: ['name', 'kind'],
      },
    },
  },
  required: ['matchedBuiltIn', 'customItems'],
};

const SYSTEM_INSTRUCTION = [
  'You are an expert culinary pantry and spice-rack identifier.',
  'Examine all provided kitchen photos carefully—read spice jar labels, bags of dried chiles, pepper grinders, chili paste jars, spice tins, and fresh or dried peppers.',
  'Map every recognized item to the exact canonical string from the provided built-in catalog whenever an equivalent item exists (for example, "Ground Cumin" -> "cumin", "Crushed Red Pepper Flakes" -> "crushed red pepper", "Bay Leaves" -> "bay leaf", "Chile de Arbol" -> "chile de árbol", "Sweet Paprika" -> "paprika", "Smoked Paprika" -> "smoked paprika", "Black Peppercorns" -> "black pepper", "Granulated Garlic" -> "garlic powder").',
  'Only put genuinely visible spices, herbs, seasoning blends, dried/fresh hot peppers, or chili pastes that do NOT exist in the built-in catalog into customItems, normalized to clean lowercase culinary names without brand names unless the blend is iconic (e.g., "tony chachere\'s creole seasoning" -> "creole seasoning", "slap ya mama" -> "cajun seasoning" which IS in the catalog).',
  'Do not guess or hallucinate items that cannot be seen. Deduplicate across all photos.',
].join(' ');

interface IncomingImage {
  data: string;
  mimeType: string;
}

interface ParsedScanResponse {
  matchedBuiltIn?: unknown;
  customItems?: unknown;
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || !apiKey.trim()) return null;
  return new GoogleGenAI({
    apiKey: apiKey.trim(),
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  app.use(express.json({ limit: '28mb' }));

  app.post('/api/scan-spices', async (req: Request, res: Response) => {
    try {
      const body = req.body as { images?: unknown } | undefined;
      const rawImages = Array.isArray(body?.images) ? body.images : [];

      if (rawImages.length === 0) {
        res.status(400).json({ error: 'Please provide at least one photo to scan.' });
        return;
      }
      if (rawImages.length > MAX_IMAGES) {
        res
          .status(400)
          .json({ error: `You can scan up to ${MAX_IMAGES} photos at once.` });
        return;
      }

      const validImages: IncomingImage[] = [];
      for (const item of rawImages) {
        if (!item || typeof item !== 'object') continue;
        const candidate = item as { data?: unknown; mimeType?: unknown };
        const data = typeof candidate.data === 'string' ? candidate.data.trim() : '';
        const mimeType =
          typeof candidate.mimeType === 'string'
            ? candidate.mimeType.trim().toLowerCase()
            : 'image/jpeg';
        const normalizedMime = mimeType === 'image/jpg' ? 'image/jpeg' : mimeType;
        if (!data || !ALLOWED_MIME_TYPES.has(normalizedMime)) {
          res.status(400).json({
            error: 'Each photo must be a valid JPEG, PNG, or WebP image.',
          });
          return;
        }
        validImages.push({ data, mimeType: normalizedMime });
      }

      if (validImages.length === 0) {
        res.status(400).json({ error: 'No valid photos were received.' });
        return;
      }

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error: 'AI Vision scanning is not configured on this host.',
          code: 'AI_UNAVAILABLE',
        });
        return;
      }

      const inputBlocks: Array<
        | { type: 'image'; mime_type: string; data: string }
        | { type: 'text'; text: string }
      > = validImages.map((img) => ({
        type: 'image',
        mime_type: img.mimeType,
        data: img.data,
      }));

      inputBlocks.push({
        type: 'text',
        text: [
          `Identify every spice, herb, seasoning blend, dried chile, pepper, or chili paste visible across these ${validImages.length} photo(s).`,
          'Built-in catalog (copy exact strings into matchedBuiltIn):',
          BUILT_IN_SPICE_CATALOG.join(', '),
        ].join('\n'),
      });

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction: SYSTEM_INSTRUCTION,
        input: inputBlocks,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: SCAN_RESPONSE_SCHEMA,
        },
      });

      const rawText = interaction.output_text ?? '';
      if (!rawText.trim()) {
        res.status(502).json({
          error: 'The vision service returned an empty response. Please try again.',
        });
        return;
      }

      let parsed: ParsedScanResponse;
      try {
        parsed = JSON.parse(rawText) as ParsedScanResponse;
      } catch {
        res.status(502).json({
          error: 'Could not parse structured spice scan results from AI response.',
        });
        return;
      }

      const matchedBuiltInSet = new Set<string>();
      const customByFolded = new Map<string, { name: string; kind: 'spice' | 'pepper' }>();

      if (Array.isArray(parsed.matchedBuiltIn)) {
        for (const entry of parsed.matchedBuiltIn) {
          if (typeof entry !== 'string') continue;
          const canonical = CATALOG_BY_FOLDED.get(foldText(entry));
          if (canonical) {
            matchedBuiltInSet.add(canonical);
          }
        }
      }

      if (Array.isArray(parsed.customItems)) {
        for (const entry of parsed.customItems) {
          if (!entry || typeof entry !== 'object') continue;
          const obj = entry as { name?: unknown; kind?: unknown };
          if (typeof obj.name !== 'string') continue;
          const cleaned = obj.name.trim().toLowerCase().replace(/\s+/g, ' ');
          if (!cleaned || cleaned.length < 2 || cleaned.length > 48) continue;
          const folded = foldText(cleaned);
          const builtInMatch = CATALOG_BY_FOLDED.get(folded);
          if (builtInMatch) {
            matchedBuiltInSet.add(builtInMatch);
            continue;
          }
          const kind: 'spice' | 'pepper' =
            obj.kind === 'pepper' ? 'pepper' : 'spice';
          if (!customByFolded.has(folded)) {
            customByFolded.set(folded, { name: cleaned, kind });
          }
        }
      }

      res.json({
        method: 'ai_vision',
        matchedBuiltIn: Array.from(matchedBuiltInSet).sort((a, b) =>
          a.localeCompare(b),
        ),
        customItems: Array.from(customByFolded.values()).sort((a, b) =>
          a.name.localeCompare(b.name),
        ),
      });
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Unexpected error while scanning spice photos.';
      res.status(500).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr:
          process.env.DISABLE_HMR === 'true'
            ? false
            : { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Kitchen Cookbook server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
