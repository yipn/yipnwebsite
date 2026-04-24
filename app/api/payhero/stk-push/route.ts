import { NextResponse } from 'next/server';
import { FieldValue } from 'firebase-admin/firestore';
import { getAdminDb } from '@/lib/firebase/admin';
import { getPayHeroCallbackUrl, getPayHeroChannelId, payHeroFetch } from '@/lib/payhero';

function extractPayHeroErrorMessage(payload: any): string {
  if (!payload || typeof payload !== 'object') return 'Payment initiation failed';
  return (
    payload.error_message ||
    payload.message ||
    payload.error ||
    payload.detail ||
    'Payment initiation failed'
  );
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { amount, phone, type, meta } = body;

    if (!amount || !phone) {
      return NextResponse.json({ success: false, message: 'Amount and phone are required' }, { status: 400 });
    }

    const channelId = getPayHeroChannelId();
    if (!channelId || Number.isNaN(channelId)) {
      return NextResponse.json({ success: false, message: 'Payment gateway configuration missing' }, { status: 500 });
    }

    const externalReference = `YIPN-${Date.now().toString(36).toUpperCase()}-${Math.floor(Math.random() * 1000)}`;

    const callbackUrl = getPayHeroCallbackUrl();
    if (!callbackUrl) {
      return NextResponse.json(
        { success: false, message: 'Missing PayHero callback URL configuration' },
        { status: 500 }
      );
    }

    // PayHero cannot reach local callback URLs from its servers.
    if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/i.test(callbackUrl)) {
      return NextResponse.json(
        {
          success: false,
          message:
            'Invalid PayHero callback URL. Use a public HTTPS endpoint (for local testing use ngrok/cloudflared).',
        },
        { status: 500 }
      );
    }

    const payheroPayload = {
      amount: Number(amount),
      phone_number: phone,
      channel_id: Number(channelId),
      provider: 'm-pesa',
      external_reference: externalReference,
      callback_url: callbackUrl,
    };

    console.log('Initiating PayHero STK Push:', payheroPayload.external_reference);

    let promptSuccess = false;
    let payHeroMessage = '';
    let responseData = null;

    try {
      const response = await payHeroFetch('/payments', {
        method: 'POST',
        body: JSON.stringify(payheroPayload),
      });
      responseData = await response.json();

      if (!response.ok) {
        console.error('PayHero API Error:', responseData);
        payHeroMessage = extractPayHeroErrorMessage(responseData);
        const errorCode = responseData?.error_code ? ` (${responseData.error_code})` : '';
        payHeroMessage += errorCode;
      } else {
        promptSuccess = true;
      }
    } catch (err: any) {
      console.error('PayHero Network Error:', err);
      payHeroMessage = err.message || 'Network error';
    }

    // Save transaction state as pending in Firestore regardless of STK Push success
    const adminDb = getAdminDb();
    await adminDb.collection('transactions').doc(externalReference).set({
      reference: externalReference,
      amount: Number(amount),
      phone,
      type: type || 'ticket',
      meta: meta || {},
      status: 'pending',
      provider: 'payhero',
      pushSuccess: promptSuccess,
      pushError: payHeroMessage,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });

    return NextResponse.json({
      success: true, // Mark success to allow manual flow to proceed
      reference: externalReference,
      promptSuccess: promptSuccess,
      message: promptSuccess ? 'M-Pesa STK push initiated successfully' : `STK Push unavailable (${payHeroMessage}). Please pay manually.`,
      data: responseData,
    });
  } catch (error: any) {
    console.error('STK Push Error:', error);
    return NextResponse.json(
      { success: false, message: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}
