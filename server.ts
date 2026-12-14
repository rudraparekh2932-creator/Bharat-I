import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface ServerStorePack {
  title: string;
  subtitle: string;
  priceInr: number;
}

const SERVER_STORE_CATALOG: Record<string, ServerStorePack> = {
  vip_gold_pass: {
    title: 'Bharat Gold VIP Pass',
    subtitle: 'Permanent Account Upgrade — 2x Stamina Regen, +25% Cash, Full Armor',
    priceInr: 299,
  },
  starter_mumbai: {
    title: 'Streets of Bharat Starter Pack',
    subtitle: 'Mumbai Launch Bundle — Street Cash, Coins, Full Armor & Ammo',
    priceInr: 89,
  },
  cash_pocket: {
    title: 'Bazaar Cash Pouch',
    subtitle: '15,000 Street Cash + 60 Bharat Coins',
    priceInr: 49,
  },
  cash_vault: {
    title: 'Marine Drive Vault Chest',
    subtitle: '65,000 Street Cash + 220 Bharat Coins',
    priceInr: 149,
  },
  cash_kingpin: {
    title: 'Kingpin Treasury Crate',
    subtitle: '2,50,000 Street Cash + 750 Bharat Coins',
    priceInr: 449,
  },
  drop_armory: {
    title: 'Kingpin Armory Drop',
    subtitle: 'Full Health, Armor, Stamina & Tactical Ammo',
    priceInr: 59,
  },
  drop_bribe: {
    title: 'Commissioner Clean Slate',
    subtitle: 'Instant Wanted Clearance & Health Restore',
    priceInr: 39,
  },
  drop_bullet: {
    title: 'Royal Bullet 350 Drop',
    subtitle: 'Instant Motorcycle Delivery in Mumbai',
    priceInr: 69,
  },
  drop_suv: {
    title: 'Desi Scorpio SUV Drop',
    subtitle: 'Instant Armored SUV Delivery in Mumbai',
    priceInr: 99,
  },
  drop_chopper: {
    title: 'Garuda Chopper Air-Drop',
    subtitle: 'Instant Helicopter Delivery in Mumbai',
    priceInr: 179,
  },
};

const redeemedSessionIds = new Set<string>();

function resolveSafeOrigin(req: express.Request): string | null {
  const envUrl = process.env.APP_URL?.trim();
  if (envUrl && envUrl !== 'MY_APP_URL') {
    try {
      const parsed = new URL(envUrl);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        return parsed.origin;
      }
    } catch {
      // fall through to request headers
    }
  }

  const originHeader = req.get('origin');
  if (originHeader) {
    try {
      const parsed = new URL(originHeader);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        return parsed.origin;
      }
    } catch {
      // fall through
    }
  }

  const forwardedHost = req.get('x-forwarded-host') || req.get('host');
  if (forwardedHost && /^[a-zA-Z0-9.-]+(:\d{1,5})?$/.test(forwardedHost)) {
    const protoHeader = (req.get('x-forwarded-proto') || req.protocol || 'https').split(',')[0].trim();
    const proto = protoHeader === 'http' ? 'http' : 'https';
    return `${proto}://${forwardedHost}`;
  }
  return null;
}

async function startServer(): Promise<void> {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '16kb' }));

  app.get('/api/payments/status', (_req, res) => {
    const configured = Boolean(process.env.STRIPE_SECRET_KEY?.trim());
    res.json({
      cardGatewayConfigured: configured,
      provider: 'Stripe Card Checkout (Visa · Mastercard · RuPay · Amex)',
      currency: 'INR',
    });
  });

  app.post('/api/payments/create-checkout-session', async (req, res) => {
    const stripeKey = process.env.STRIPE_SECRET_KEY?.trim();
    if (!stripeKey) {
      res.status(503).json({
        error:
          'Real credit/debit card processing requires STRIPE_SECRET_KEY in server environment secrets.',
        cardGatewayConfigured: false,
      });
      return;
    }

    const packId = typeof req.body?.packId === 'string' ? req.body.packId.trim() : '';
    const pack = Object.prototype.hasOwnProperty.call(SERVER_STORE_CATALOG, packId)
      ? SERVER_STORE_CATALOG[packId]
      : null;

    if (!pack) {
      res.status(400).json({ error: 'Invalid store pack requested.' });
      return;
    }

    const origin = resolveSafeOrigin(req);
    if (!origin) {
      res.status(400).json({ error: 'Unable to determine a valid return URL origin.' });
      return;
    }

    const successUrl = `${origin}/?checkout_status=success&session_id={CHECKOUT_SESSION_ID}`;
    const cancelUrl = `${origin}/?checkout_status=cancelled`;

    const params = new URLSearchParams();
    params.set('mode', 'payment');
    params.append('payment_method_types[]', 'card');
    params.set('line_items[0][price_data][currency]', 'inr');
    params.set('line_items[0][price_data][unit_amount]', String(pack.priceInr * 100));
    params.set('line_items[0][price_data][product_data][name]', `Mumbai: Maximum City — ${pack.title}`);
    params.set('line_items[0][price_data][product_data][description]', pack.subtitle);
    params.set('line_items[0][quantity]', '1');
    params.set('success_url', successUrl);
    params.set('cancel_url', cancelUrl);
    params.set('metadata[packId]', packId);
    params.set('metadata[priceInr]', String(pack.priceInr));

    try {
      const stripeRes = await fetch('https://api.stripe.com/v1/checkout/sessions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${stripeKey}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: params.toString(),
      });

      const data = (await stripeRes.json()) as {
        id?: string;
        url?: string;
        error?: { message?: string };
      };

      if (!stripeRes.ok || !data.id || !data.url) {
        res.status(502).json({
          error: data.error?.message || 'Payment gateway failed to create checkout session.',
        });
        return;
      }

      res.json({
        sessionId: data.id,
        checkoutUrl: data.url,
        amountInr: pack.priceInr,
      });
    } catch {
      res.status(502).json({ error: 'Unable to reach card payment gateway right now.' });
    }
  });

  app.get('/api/payments/verify-session', async (req, res) => {
    const stripeKey = process.env.STRIPE_SECRET_KEY?.trim();
    if (!stripeKey) {
      res.status(503).json({ error: 'Card payment gateway is not configured on the server.' });
      return;
    }

    const sessionId = typeof req.query.session_id === 'string' ? req.query.session_id.trim() : '';
    if (!/^cs_(test|live)_[a-zA-Z0-9_]{8,128}$/.test(sessionId)) {
      res.status(400).json({ error: 'Invalid payment session identifier.' });
      return;
    }

    if (redeemedSessionIds.has(sessionId)) {
      res.status(409).json({ error: 'This payment session has already been claimed.' });
      return;
    }

    try {
      const stripeRes = await fetch(
        `https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(sessionId)}`,
        {
          headers: {
            Authorization: `Bearer ${stripeKey}`,
          },
        },
      );

      const session = (await stripeRes.json()) as {
        id?: string;
        payment_status?: string;
        amount_total?: number;
        currency?: string;
        metadata?: Record<string, string>;
        error?: { message?: string };
      };

      if (!stripeRes.ok || !session.id) {
        res.status(400).json({ error: session.error?.message || 'Unable to verify payment session.' });
        return;
      }

      if (session.payment_status !== 'paid') {
        res.status(402).json({
          verified: false,
          paymentStatus: session.payment_status ?? 'unpaid',
          error: 'Card payment has not been completed.',
        });
        return;
      }

      const packId = session.metadata?.packId ?? '';
      const pack = Object.prototype.hasOwnProperty.call(SERVER_STORE_CATALOG, packId)
        ? SERVER_STORE_CATALOG[packId]
        : null;

      if (!pack) {
        res.status(400).json({ error: 'Verified payment has an unrecognized store pack.' });
        return;
      }

      const expectedPaise = pack.priceInr * 100;
      if (typeof session.amount_total !== 'number' || session.amount_total < expectedPaise) {
        res.status(400).json({ error: 'Payment amount mismatch.' });
        return;
      }

      redeemedSessionIds.add(sessionId);
      res.json({
        verified: true,
        packId,
        sessionId,
        amountPaidInr: Math.round(session.amount_total / 100),
        title: pack.title,
      });
    } catch {
      res.status(502).json({ error: 'Failed to verify payment with card gateway.' });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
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
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  const port = Number(process.env.PORT || 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`Mumbai: Maximum City server running on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
