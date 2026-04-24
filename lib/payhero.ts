const PAYHERO_BASE_URL = 'https://backend.payhero.co.ke/api/v2';

export function getPayHeroAuthHeader() {
  const token = process.env.PAYHERO_BASIC_AUTH_TOKEN;
  if (token?.trim()) return token.trim();

  const username = process.env.PAYHERO_API_USERNAME;
  const password = process.env.PAYHERO_API_PASSWORD;
  if (!username || !password) return null;
  return `Basic ${Buffer.from(`${username}:${password}`).toString('base64')}`;
}

export function getPayHeroChannelId() {
  return Number(process.env.PAYHERO_CHANNEL_ID || process.env.PAYHERO_ACCOUNT_ID || '');
}

export function getPayHeroCallbackUrl() {
  const directCallbackUrl = process.env.PAYHERO_CALLBACK_URL?.trim();
  if (directCallbackUrl) return directCallbackUrl;

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
  return `${siteUrl}/api/payhero/callback`;
}

export async function payHeroFetch(path: string, init: RequestInit = {}) {
  const authHeader = getPayHeroAuthHeader();
  if (!authHeader) throw new Error('Missing Pay Hero credentials');

  const headers = {
    Authorization: authHeader,
    'Content-Type': 'application/json',
    ...(init.headers || {}),
  };

  return fetch(`${PAYHERO_BASE_URL}${path}`, {
    ...init,
    headers,
    cache: 'no-store',
  });
}

/**
 * Normalises the many different PayHero / Safaricom response shapes into a
 * simple 'success' | 'failed' | 'pending' string.
 */
export function resolvePayHeroStatus(phData: any): 'success' | 'failed' | 'pending' {
  const norm = (s: string | undefined) => {
    if (!s) return null;
    const low = s.toLowerCase();
    if (low === 'success' || low === 'successful' || low === 'completed') return 'success';
    if (low === 'failed'  || low === 'failure'   || low === 'cancelled' || low === 'canceled') return 'failed';
    return 'pending';
  };

  const top = norm(phData?.status);
  if (top === 'success' || top === 'failed') return top;

  const resBlock = phData?.response || phData?.Response;
  if (resBlock) {
    const rc = resBlock.ResultCode ?? resBlock.resultCode;
    if (rc === 0 || rc === '0') return 'success';
    if (typeof rc === 'number' && rc !== 0) return 'failed';
    const rs = norm(resBlock.status || resBlock.Status);
    if (rs === 'success' || rs === 'failed') return rs;
  }

  const paymentList: any[] =
    phData?.data?.payments ??
    phData?.payments ??
    (phData?.data ? [phData.data] : []);

  for (const p of paymentList) {
    const ps = norm(p?.status || p?.Status);
    if (ps === 'success' || ps === 'failed') return ps;
    const rc2 = p?.ResultCode ?? p?.resultCode;
    if (rc2 === 0 || rc2 === '0') return 'success';
    if (typeof rc2 === 'number' && rc2 !== 0) return 'failed';
  }

  return 'pending';
}
