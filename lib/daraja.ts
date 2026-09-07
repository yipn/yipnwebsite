/**
 * Safaricom Daraja API (M-Pesa) — Server-side utility
 *
 * Handles OAuth token generation, STK Push initiation,
 * and phone number formatting for Kenyan numbers.
 *
 * All secrets are read from environment variables and
 * never exposed to the client.
 */

const DARAJA_HOSTS = {
  sandbox: 'https://sandbox.safaricom.co.ke',
  production: 'https://api.safaricom.co.ke',
} as const;

function getDarajaHost(): string {
  const env = (process.env.DARAJA_ENVIRONMENT || 'sandbox').toLowerCase();
  if (env === 'production' || env === 'live') return DARAJA_HOSTS.production;
  return DARAJA_HOSTS.sandbox;
}

const getDarajaAuthUrl = () => `${getDarajaHost()}/oauth/v1/generate?grant_type=client_credentials`;
const getDarajaStkUrl = () => `${getDarajaHost()}/mpesa/stkpush/v1/processrequest`;

// ─── Token Cache ──────────────────────────────────────────────────────────────
let cachedToken: string | null = null;
let tokenExpiresAt = 0;

/**
 * Fetch an OAuth access token from Safaricom Daraja.
 * Tokens are cached in-memory until they expire.
 */
export async function getDarajaAccessToken(): Promise<string> {
  const now = Date.now();

  if (cachedToken && now < tokenExpiresAt) {
    return cachedToken;
  }

  const consumerKey = process.env.DARAJA_CONSUMER_KEY;
  const consumerSecret = process.env.DARAJA_CONSUMER_SECRET;

  if (!consumerKey || !consumerSecret) {
    throw new Error('Missing DARAJA_CONSUMER_KEY or DARAJA_CONSUMER_SECRET');
  }

  const credentials = Buffer.from(`${consumerKey}:${consumerSecret}`).toString('base64');

  const res = await fetch(getDarajaAuthUrl(), {
    method: 'GET',
    headers: {
      Authorization: `Basic ${credentials}`,
    },
    cache: 'no-store',
  });

  if (!res.ok) {
    const text = await res.text();
    console.error('Daraja OAuth error:', text);
    throw new Error(`Failed to get Daraja access token: ${res.status}`);
  }

  const data = await res.json();
  cachedToken = data.access_token;
  // Safaricom tokens expire in 3599 seconds; refresh 60s early
  tokenExpiresAt = now + (Number(data.expires_in || 3599) - 60) * 1000;

  return cachedToken!;
}

// ─── Phone Number Formatting ──────────────────────────────────────────────────

/**
 * Normalize a Kenyan phone number to the 254XXXXXXXXX format
 * that Safaricom requires for STK Push.
 *
 * Accepts: 0712345678, 712345678, +254712345678, 254712345678
 */
export function formatPhoneNumber(phone: string): string {
  let num = phone.replace(/[\s\-+]/g, '');

  // Strip leading country code variants
  if (num.startsWith('254')) {
    num = num.slice(3);
  } else if (num.startsWith('0')) {
    num = num.slice(1);
  }

  // Must be 9 digits after prefix removal (7XXXXXXXX or 1XXXXXXXX)
  if (!/^\d{9}$/.test(num)) {
    throw new Error(`Invalid phone number: ${phone}`);
  }

  return `254${num}`;
}

// ─── STK Push ─────────────────────────────────────────────────────────────────

export interface StkPushParams {
  phone: string;       // Will be formatted automatically
  amount: number;
  reference: string;   // AccountReference shown on customer's phone
  description?: string;
}

export interface StkPushResult {
  success: boolean;
  checkoutRequestId?: string;
  merchantRequestId?: string;
  responseDescription?: string;
  errorMessage?: string;
}

/**
 * Initiate an M-Pesa STK Push via the Daraja API.
 */
export async function initiateStkPush(params: StkPushParams): Promise<StkPushResult> {
  const shortcode = process.env.DARAJA_SHORTCODE;
  const passkey = process.env.DARAJA_PASSKEY;
  const callbackUrl = process.env.DARAJA_CALLBACK_URL;

  if (!shortcode || !passkey || !callbackUrl) {
    throw new Error('Missing Daraja STK Push configuration (DARAJA_SHORTCODE, DARAJA_PASSKEY, or DARAJA_CALLBACK_URL)');
  }

  // Safaricom requires a timestamp in format YYYYMMDDHHmmss (EAT)
  const timestamp = new Date().toLocaleString('en-GB', {
    timeZone: 'Africa/Nairobi',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).replace(/(\d{2})\/(\d{2})\/(\d{4}), (\d{2}):(\d{2}):(\d{2})/, '$3$2$1$4$5$6');

  const password = Buffer.from(`${shortcode}${passkey}${timestamp}`).toString('base64');
  const formattedPhone = formatPhoneNumber(params.phone);
  const accessToken = await getDarajaAccessToken();

  const payload = {
    BusinessShortCode: shortcode,
    Password: password,
    Timestamp: timestamp,
    TransactionType: 'CustomerPayBillOnline',
    Amount: Math.ceil(params.amount), // Daraja requires whole numbers
    PartyA: formattedPhone,
    PartyB: shortcode,
    PhoneNumber: formattedPhone,
    CallBackURL: callbackUrl,
    AccountReference: params.reference,
    TransactionDesc: params.description || 'YIPN Payment',
  };

  console.log('Daraja STK Push →', params.reference, formattedPhone, `KSh ${params.amount}`);

  const res = await fetch(getDarajaStkUrl(), {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
    cache: 'no-store',
  });

  const data = await res.json();

  if (!res.ok || data.ResponseCode !== '0') {
    console.error('Daraja STK Push failed:', data);
    return {
      success: false,
      errorMessage: data.errorMessage || data.ResponseDescription || 'STK Push failed',
    };
  }

  return {
    success: true,
    checkoutRequestId: data.CheckoutRequestID,
    merchantRequestId: data.MerchantRequestID,
    responseDescription: data.ResponseDescription || data.CustomerMessage,
  };
}
