import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface PlayerLookupData {
  game: string;
  username: string;
  user_id: string;
  zone: string | null;
  region: string;
  level: number;
  last_login: string;
  credit_score: number;
}

interface PlayerLookupResponse {
  status: boolean;
  code: number;
  message: string;
  data?: PlayerLookupData;
}

// Runtime mutable API key (initialized from process.env, updatable from Control Panel)
let activeRapidApiHost =
  process.env.RAPIDAPI_HOST?.trim() || 'check-id-game1.p.rapidapi.com';
let activeRapidApiKey = process.env.RAPIDAPI_KEY?.trim() || '';

function maskKey(key: string): string {
  if (!key) return '';
  if (key.length <= 8) return '••••••••';
  return `${key.slice(0, 4)}••••••••${key.slice(-4)}`;
}

function persistEnvKey(newHost: string, newKey: string) {
  try {
    const envPath = path.resolve(__dirname, '.env');
    const content = `RAPIDAPI_HOST="${newHost.replace(/"/g, '')}"\nRAPIDAPI_KEY="${newKey.replace(/"/g, '')}"\n`;
    fs.writeFileSync(envPath, content, 'utf8');
  } catch {
    // Ignore read-only filesystem errors in production containers
  }
}

function normalizeRapidApiPayload(
  raw: Record<string, unknown>,
  playerId: string
): PlayerLookupData | null {
  if (raw.status === false) return null;

  const dataObj = (
    raw.data && typeof raw.data === 'object' ? raw.data : raw
  ) as Record<string, unknown>;

  const usernameCandidate = dataObj.username ?? dataObj.nickname;
  if (typeof usernameCandidate !== 'string' || !usernameCandidate.trim()) {
    return null;
  }

  const levelRaw = dataObj.level ?? 0;
  const levelNum =
    typeof levelRaw === 'number'
      ? levelRaw
      : Number.parseInt(String(levelRaw), 10) || 0;

  return {
    game:
      typeof dataObj.game === 'string' && dataObj.game
        ? dataObj.game
        : 'Free Fire Global Region',
    username: usernameCandidate.trim(),
    user_id: String(dataObj.user_id ?? dataObj.uid ?? playerId),
    zone: typeof dataObj.zone === 'string' ? dataObj.zone : null,
    region:
      typeof dataObj.region === 'string' && dataObj.region
        ? dataObj.region
        : 'GLOBAL',
    level: levelNum,
    last_login: String(dataObj.last_login ?? ''),
    credit_score: Number(dataObj.credit_score) || 0,
  };
}

async function queryRapidApiEndpoint(
  endpointPath: string,
  playerId: string,
  host: string,
  apiKey: string
): Promise<PlayerLookupData | null> {
  const url = `https://${host}${endpointPath}?id=${encodeURIComponent(playerId)}`;
  try {
    const res = await fetch(url, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        'x-rapidapi-host': host,
        'x-rapidapi-key': apiKey,
      },
      signal: AbortSignal.timeout(5500),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as Record<string, unknown>;
    return normalizeRapidApiPayload(json, playerId);
  } catch {
    return null;
  }
}

async function lookupPlayerById(
  playerId: string,
  overrideKey?: string
): Promise<PlayerLookupResponse> {
  const keyToUse = overrideKey?.trim() || activeRapidApiKey;
  if (!keyToUse) {
    return {
      status: false,
      code: 500,
      message: 'RapidAPI key not configured on server',
    };
  }

  const endpoints = [
    '/api/game/free-fire-global',
    '/api/game/free-fire-us',
  ];

  for (const endpoint of endpoints) {
    const playerData = await queryRapidApiEndpoint(
      endpoint,
      playerId,
      activeRapidApiHost,
      keyToUse
    );
    if (playerData) {
      return {
        status: true,
        code: 200,
        message: 'ID Found',
        data: playerData,
      };
    }
  }

  return {
    status: false,
    code: 404,
    message: 'ID Not Found',
  };
}

async function startServer() {
  const app = express();
  app.use(express.json());

  // Hidden server-side proxy for RapidAPI Check ID Game
  app.post('/api/player-lookup', async (req, res) => {
    const rawId = typeof req.body?.id === 'string' ? req.body.id : '';
    const sanitizedId = rawId.replace(/\D/g, '');

    if (!/^\d{7,12}$/.test(sanitizedId)) {
      res.status(400).json({
        status: false,
        code: 400,
        message: 'El ID de jugador debe contener entre 7 y 12 números.',
      });
      return;
    }

    const overrideKey = req.header('x-control-api-key');
    const result = await lookupPlayerById(sanitizedId, overrideKey);
    res.status(result.code).json(result);
  });

  // Control Panel endpoints to inspect status & update API key on server
  app.get('/api/config/api-key-status', (req, res) => {
    const overrideKey = req.header('x-control-api-key')?.trim();
    const effectiveKey = overrideKey || activeRapidApiKey;
    res.json({
      configured: Boolean(effectiveKey),
      maskedKey: maskKey(effectiveKey),
      host: activeRapidApiHost,
    });
  });

  app.post('/api/config/api-key', (req, res) => {
    const nextKey =
      typeof req.body?.apiKey === 'string' ? req.body.apiKey.trim() : '';
    const nextHost =
      typeof req.body?.host === 'string' && req.body.host.trim()
        ? req.body.host.trim()
        : activeRapidApiHost;

    if (!nextKey) {
      res.status(400).json({ ok: false, message: 'La clave API no puede estar vacía.' });
      return;
    }

    activeRapidApiKey = nextKey;
    activeRapidApiHost = nextHost;
    persistEnvKey(activeRapidApiHost, activeRapidApiKey);

    res.json({
      ok: true,
      maskedKey: maskKey(activeRapidApiKey),
      host: activeRapidApiHost,
    });
  });

  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Not found');
      }
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${port}`);
  });
}

startServer();
