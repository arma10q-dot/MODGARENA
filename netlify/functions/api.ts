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

function maskKey(key: string): string {
  if (!key) return '';
  if (key.length <= 8) return '••••••••';
  return `${key.slice(0, 4)}••••••••${key.slice(-4)}`;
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

export default async function handler(req: Request): Promise<Response> {
  const url = new URL(req.url);
  const path = url.pathname
    .replace(/^\/\.netlify\/functions\/api/, '')
    .replace(/^\/api/, '');

  const host =
    process.env.RAPIDAPI_HOST?.trim() || 'check-id-game1.p.rapidapi.com';
  const overrideKey = req.headers.get('x-control-api-key')?.trim() || '';
  const apiKey = overrideKey || process.env.RAPIDAPI_KEY?.trim() || '';

  if (path === '/config/api-key-status' && req.method === 'GET') {
    return Response.json({
      configured: Boolean(apiKey),
      maskedKey: maskKey(apiKey),
      host,
    });
  }

  if (path === '/config/api-key' && req.method === 'POST') {
    const body = (await req.json().catch(() => ({}))) as { apiKey?: string };
    const nextKey = typeof body.apiKey === 'string' ? body.apiKey.trim() : '';
    if (!nextKey) {
      return Response.json(
        { ok: false, message: 'La clave API no puede estar vacía.' },
        { status: 400 }
      );
    }
    return Response.json({
      ok: true,
      maskedKey: maskKey(nextKey),
      host,
    });
  }

  if (path === '/player-lookup' && req.method === 'POST') {
    const body = (await req.json().catch(() => ({}))) as { id?: string };
    const rawId = typeof body.id === 'string' ? body.id : '';
    const sanitizedId = rawId.replace(/\D/g, '');

    if (!/^\d{7,12}$/.test(sanitizedId)) {
      return Response.json(
        {
          status: false,
          code: 400,
          message: 'El ID de jugador debe contener entre 7 y 12 números.',
        },
        { status: 400 }
      );
    }

    if (!apiKey) {
      return Response.json(
        {
          status: false,
          code: 500,
          message: 'RapidAPI key not configured on server',
        },
        { status: 500 }
      );
    }

    const endpoints = [
      '/api/game/free-fire-global',
      '/api/game/free-fire-us',
    ];

    for (const endpoint of endpoints) {
      const playerData = await queryRapidApiEndpoint(
        endpoint,
        sanitizedId,
        host,
        apiKey
      );
      if (playerData) {
        return Response.json({
          status: true,
          code: 200,
          message: 'ID Found',
          data: playerData,
        });
      }
    }

    return Response.json(
      {
        status: false,
        code: 404,
        message: 'ID Not Found',
      },
      { status: 404 }
    );
  }

  return Response.json({ message: 'Not found' }, { status: 404 });
}
