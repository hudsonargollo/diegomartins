import { Router, Request, Response } from 'express';
import { getDatabase, now } from '../db';

const router = Router();

// ── Helpers ────────────────────────────────────────────────────────────────

function getAllSettings(db: ReturnType<typeof getDatabase>): Record<string, string> {
  const rows = db.prepare('SELECT key, value FROM settings').all();
  const s: Record<string, string> = {};
  for (const row of rows) s[(row as any).key] = (row as any).value;
  return s;
}

function upsertSettings(db: ReturnType<typeof getDatabase>, entries: Record<string, any>): void {
  const stmt = db.prepare(`
    INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?)
    ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at
  `);
  for (const [key, val] of Object.entries(entries)) {
    if (val !== undefined) stmt.run(key, String(val), now());
  }
}

function businessShape(s: Record<string, string>) {
  return {
    business_name:   s.business_name   || '',
    timezone:        s.timezone        || 'America/La_Paz',
    currency:        s.currency        || 'BOB',
    country:         s.country         || 'BO',
    gstin:           s.gstin           || '',
    state_code:      s.state_code      || '',
    business_address: s.business_address || '',
    business_phone:  s.business_phone  || '',
    bill_show_name:    s.bill_show_name    !== 'false',
    bill_show_address: s.bill_show_address !== 'false',
    bill_show_phone:   s.bill_show_phone   !== 'false',
    bill_show_gstn:    s.bill_show_gstn    === 'true',
  };
}

function taxShape(s: Record<string, string>) {
  return {
    tax_registered:       s.tax_registered === 'true',
    gstin:                s.gstin           || '',
    state_code:           s.state_code      || '',
    tax_scheme:           s.tax_scheme      || 'regular',
    country:              s.country         || 'BO',
    loyalty_enabled:      s.loyalty_enabled === 'true',
    loyalty_expiry_days:  parseInt(s.loyalty_expiry_days  || '365'),
    loyalty_points_per_rs: parseFloat(s.loyalty_points_per_rs || '1'),
    loyalty_redeem_value: parseFloat(s.loyalty_redeem_value || '0.25'),
  };
}

// ── Specific routes (must come BEFORE /:key wildcard) ─────────────────────

router.get('/business', (req: Request, res: Response) => {
  try {
    const s = getAllSettings(getDatabase());
    res.json(businessShape(s));
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.put('/business', (req: Request, res: Response) => {
  try {
    const { business_name, timezone, currency, country, gstin, state_code,
      business_address, business_phone,
      bill_show_name, bill_show_address, bill_show_phone, bill_show_gstn } = req.body;

    const db = getDatabase();
    upsertSettings(db, {
      business_name, timezone, currency, country, gstin, state_code,
      business_address, business_phone,
      bill_show_name, bill_show_address, bill_show_phone, bill_show_gstn,
    });

    res.json(businessShape(getAllSettings(db)));
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

function bookingShape(s: Record<string, string>) {
  return {
    enabled: s.booking_enabled !== 'false',
    openTime: s.booking_open_time || '09:00',
    closeTime: s.booking_close_time || '19:00',
    slotTimes: (s.booking_slot_times || '')
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean),
    slotInterval: Math.max(5, parseInt(s.booking_slot_interval || '30', 10) || 30),
    openDays: (s.booking_open_days || '1,2,3,4,5,6')
      .split(',')
      .map((d) => parseInt(d.trim(), 10))
      .filter((d) => !Number.isNaN(d)),
    advanceDays: parseInt(s.booking_advance_days || '45', 10) || 45,
    leadMinutes: parseInt(s.booking_lead_minutes || '120', 10) || 0,
  };
}

// ── Specific routes (must come BEFORE /:key wildcard) ─────────────────────

router.get('/booking', (req: Request, res: Response) => {
  try {
    const s = getAllSettings(getDatabase());
    res.json(bookingShape(s));
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.put('/booking', (req: Request, res: Response) => {
  try {
    const { enabled, openTime, closeTime, slotTimes, slotInterval, openDays, advanceDays, leadMinutes } = req.body;
    const times = Array.isArray(slotTimes)
      ? slotTimes.map((t: unknown) => String(t).trim()).filter((t: string) => /^\d{2}:\d{2}$/.test(t))
      : [];

    if (times.length === 0) {
      return res.status(400).json({ error: 'Marque pelo menos um horário disponível' });
    }

    const db = getDatabase();
    upsertSettings(db, {
      booking_enabled: enabled === undefined ? undefined : (enabled ? 'true' : 'false'),
      booking_open_time: openTime || undefined,
      booking_close_time: closeTime || undefined,
      booking_slot_times: times.join(','),
      booking_slot_interval: slotInterval === undefined ? undefined : String(slotInterval),
      booking_open_days: openDays === undefined ? undefined : String(openDays),
      booking_advance_days: advanceDays === undefined ? undefined : String(advanceDays),
      booking_lead_minutes: leadMinutes === undefined ? undefined : String(leadMinutes),
    });

    res.json(bookingShape(getAllSettings(db)));
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/tax', (req: Request, res: Response) => {
  try {
    const s = getAllSettings(getDatabase());
    res.json(taxShape(s));
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.put('/tax', (req: Request, res: Response) => {
  try {
    const { tax_registered, gstin, state_code, tax_scheme, country } = req.body;
    const db = getDatabase();
    upsertSettings(db, { tax_registered, gstin, state_code, tax_scheme, country });
    res.json(taxShape(getAllSettings(db)));
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/loyalty', (req: Request, res: Response) => {
  try {
    const s = getAllSettings(getDatabase());
    res.json({
      loyalty_enabled:       s.loyalty_enabled === 'true',
      loyalty_expiry_days:   parseInt(s.loyalty_expiry_days  || '365'),
      loyalty_points_per_rs: parseFloat(s.loyalty_points_per_rs || '1'),
      loyalty_redeem_value:  parseFloat(s.loyalty_redeem_value || '0.25'),
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.put('/loyalty', (req: Request, res: Response) => {
  try {
    const { loyalty_enabled, loyalty_expiry_days, loyalty_points_per_rs, loyalty_redeem_value } = req.body;
    const db = getDatabase();
    upsertSettings(db, { loyalty_enabled, loyalty_expiry_days, loyalty_points_per_rs, loyalty_redeem_value });
    const s = getAllSettings(db);
    res.json({
      loyalty_enabled:       s.loyalty_enabled === 'true',
      loyalty_expiry_days:   parseInt(s.loyalty_expiry_days  || '365'),
      loyalty_points_per_rs: parseFloat(s.loyalty_points_per_rs || '1'),
      loyalty_redeem_value:  parseFloat(s.loyalty_redeem_value || '0.25'),
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// ── Generic key-value routes ───────────────────────────────────────────────

router.get('/', (req: Request, res: Response) => {
  try {
    const s = getAllSettings(getDatabase());
    res.json({ settings: s });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/:key', (req: Request, res: Response) => {
  try {
    const db = getDatabase();
    const setting = db.prepare('SELECT * FROM settings WHERE key = ?').get(req.params.key);
    if (!setting) {
      return res.status(404).json({ error: 'Setting not found' });
    }
    res.json({ setting });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.put('/:key', (req: Request, res: Response) => {
  try {
    const { value } = req.body;
    if (value === undefined) {
      return res.status(400).json({ error: 'Value is required' });
    }
    const db = getDatabase();
    db.prepare(`
      INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?)
      ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at
    `).run(req.params.key, value, now());

    const setting = db.prepare('SELECT * FROM settings WHERE key = ?').get(req.params.key);
    res.json({ setting });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export const settingsRoutes = router;
