import 'dotenv/config';
import crypto from 'crypto';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { createServer as createViteServer } from 'vite';
import { INITIAL_PLATFORM_STATE, IMAGE_PATHS } from './src/data/seedData.ts';
import type {
  AdminAuthStatus,
  AdminRole,
  AdminSession,
  BeritaJenis,
  LegalCategory,
  LegalSeverity,
  PlatformState,
} from './src/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DB_FILE = '/tmp/yps_platform_state.json';
const ADMIN_AUTH_FILE = '/tmp/yps_admin_auth.json';

interface StoredAdminAuth {
  salt: string;
  hash: string;
  createdAt: string;
}

interface AdminTokenPayload {
  jti: string;
  role: AdminRole;
  advokatId?: string;
  iat: number;
  exp: number;
}

interface AuthedRequest extends express.Request {
  adminSession?: AdminTokenPayload;
}

const SESSION_TTL_MS = 30 * 60 * 1000;
const RATE_WINDOW_MS = 10 * 60 * 1000;
const LOCKOUT_MS = 15 * 60 * 1000;
const MAX_FAILED_ATTEMPTS = 5;

// Ephemeral fallback signing key when ADMIN_SESSION_SECRET is unset (never hardcoded)
const SESSION_SECRET =
  process.env.ADMIN_SESSION_SECRET?.trim() || crypto.randomBytes(32).toString('hex');

const revokedJtis = new Set<string>();
const failedLoginMap = new Map<string, { timestamps: number[]; blockedUntil?: number }>();

function loadState(): PlatformState {
  try {
    if (fs.existsSync(DB_FILE)) {
      const raw = fs.readFileSync(DB_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as PlatformState;
      if (parsed && Array.isArray(parsed.gampongs)) {
        return parsed;
      }
    }
  } catch (err) {
    console.warn('Gagal memuat state tersimpan, menggunakan data awal:', err);
  }
  const fresh = structuredClone(INITIAL_PLATFORM_STATE);
  saveState(fresh);
  return fresh;
}

function saveState(nextState: PlatformState): void {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(nextState, null, 2), 'utf-8');
  } catch (err) {
    console.error('Gagal menyimpan state:', err);
  }
}

function loadAdminAuth(): StoredAdminAuth | null {
  try {
    if (fs.existsSync(ADMIN_AUTH_FILE)) {
      const raw = fs.readFileSync(ADMIN_AUTH_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<StoredAdminAuth>;
      if (parsed && typeof parsed.salt === 'string' && typeof parsed.hash === 'string') {
        return {
          salt: parsed.salt,
          hash: parsed.hash,
          createdAt: parsed.createdAt || new Date().toISOString(),
        };
      }
    }
  } catch (err) {
    console.warn('Gagal memuat kredensial admin tersimpan:', err);
  }
  return null;
}

function getEnvPasscode(): string | null {
  const val = process.env.ADMIN_PASSCODE?.trim();
  return val && val.length > 0 ? val : null;
}

function getAuthMode(): AdminAuthStatus['mode'] {
  if (getEnvPasscode()) return 'env';
  if (loadAdminAuth()) return 'claimed';
  return 'bootstrap';
}

function sha256Buffer(value: string): Buffer {
  return crypto.createHash('sha256').update(value, 'utf8').digest();
}

function verifyPasscode(passcode: string): boolean {
  const envPass = getEnvPasscode();
  if (envPass) {
    return crypto.timingSafeEqual(sha256Buffer(passcode), sha256Buffer(envPass));
  }
  const stored = loadAdminAuth();
  if (!stored) return false;
  try {
    const derived = crypto.scryptSync(passcode, stored.salt, 64);
    const storedBuf = Buffer.from(stored.hash, 'hex');
    if (derived.length !== storedBuf.length) return false;
    return crypto.timingSafeEqual(derived, storedBuf);
  } catch {
    return false;
  }
}

function signAdminToken(role: AdminRole, advokatId?: string): AdminSession {
  const iat = Date.now();
  const exp = iat + SESSION_TTL_MS;
  const payload: AdminTokenPayload = {
    jti: crypto.randomUUID(),
    role,
    ...(advokatId ? { advokatId } : {}),
    iat,
    exp,
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encodedPayload)
    .digest('base64url');
  return {
    token: `${encodedPayload}.${signature}`,
    role,
    ...(advokatId ? { advokatId } : {}),
    issuedAt: iat,
    expiresAt: exp,
  };
}

function verifyAdminToken(authHeader?: string): AdminTokenPayload | null {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encodedPayload, signature] = parts;
  if (!encodedPayload || !signature) return null;

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encodedPayload)
    .digest('base64url');

  const sigBuf = Buffer.from(signature, 'utf8');
  const expBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encodedPayload, 'base64url').toString('utf8')
    ) as AdminTokenPayload;
    if (!parsed || !parsed.jti || !parsed.role || !parsed.exp) return null;
    if (Date.now() > parsed.exp) return null;
    if (revokedJtis.has(parsed.jti)) return null;
    if (!['admin_induk', 'admin_program', 'mitra_advokat'].includes(parsed.role)) return null;
    return parsed;
  } catch {
    return null;
  }
}

function getClientIp(req: express.Request): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) {
    return fwd.split(',')[0].trim();
  }
  return req.ip || req.socket.remoteAddress || 'unknown';
}

function requireAdminAuth(allowedRoles: AdminRole[]) {
  return (req: AuthedRequest, res: express.Response, next: express.NextFunction) => {
    const session = verifyAdminToken(req.headers.authorization);
    if (!session) {
      return res.status(401).json({
        error: 'Sesi pengelola tidak valid atau telah berakhir. Silakan autentikasi ulang.',
      });
    }
    if (!allowedRoles.includes(session.role)) {
      appendAudit(
        `Peran: ${session.role}`,
        'Sistem RBAC',
        'Akses Ditolak (Izin Tidak Mencukupi)',
        req.path,
        `Mencoba mengakses rute yang memerlukan peran: ${allowedRoles.join(' / ')}`
      );
      saveState(state);
      return res.status(403).json({
        error: `Akses ditolak. Fitur ini khusus untuk peran: ${allowedRoles.join(', ')}.`,
      });
    }
    req.adminSession = session;
    next();
  };
}

let state: PlatformState = loadState();

function nowTimestamp(): string {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd} ${hh}:${min}`;
}

function todayDate(): string {
  return new Date().toISOString().slice(0, 10);
}

function appendAudit(aktor: string, peranAktor: string, aksi: string, target: string, detail: string) {
  state.auditLogs.unshift({
    id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    waktu: nowTimestamp(),
    aktor,
    peranAktor,
    aksi,
    target,
    detail,
  });
}

function maskNik(nik: string): string {
  const clean = String(nik || '');
  if (clean.length <= 8) return '••••••••';
  return `${clean.slice(0, 4)}••••••••${clean.slice(-4)}`;
}

function maskPhone(phone: string): string {
  const clean = String(phone || '');
  if (clean.length <= 4) return '••••';
  return `••••••${clean.slice(-4)}`;
}

function sanitizeHttpUrl(raw: unknown): string | null {
  try {
    const parsed = new URL(String(raw || '').trim());
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

function escapeCsvCell(value: unknown): string {
  const str = String(value ?? '');
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

function sanitizePublicState(raw: PlatformState): PlatformState {
  const clone = structuredClone(raw);
  clone.legalCases = clone.legalCases.map((c) => ({
    ...c,
    ringkasanRahasia: '[DIRAHASIAKAN — Akses Terbatas Gampong & Advokat]',
    catatanAdvokat: [],
  }));
  clone.advokats = clone.advokats.map((a) => ({
    ...a,
    kontakWa: '[Terlindungi]',
  }));
  clone.sunatRegistrations = clone.sunatRegistrations.map((r) => ({
    ...r,
    nikAnak: maskNik(r.nikAnak),
    noWaWali: maskPhone(r.noWaWali),
  }));
  clone.scholarshipApplications = clone.scholarshipApplications.map((appItem) => ({
    ...appItem,
    kontakWa: maskPhone(appItem.kontakWa),
  }));
  clone.humanisActivities = clone.humanisActivities.map((act) => ({
    ...act,
    pendaftar: act.pendaftar.map((p) => ({ ...p, wa: maskPhone(p.wa) })),
  }));
  clone.auditLogs = [];
  return clone;
}

function buildAdminScopedState(role: AdminRole, advokatId?: string): PlatformState {
  const clone = structuredClone(state);

  if (role === 'admin_induk') {
    // Sesuai PDF Hal. 5: Admin Induk melihat nomor kasus, tingkat, advokat, dan status saja tanpa isi perkara.
    clone.legalCases = clone.legalCases.map((c) => ({
      ...c,
      ringkasanRahasia: '[DIRAHASIAKAN — Enkripsi Gampong & Advokat Penangan]',
      catatanAdvokat: [],
    }));
    return clone;
  }

  if (role === 'mitra_advokat') {
    // Mitra Advokat hanya melihat kasus yang ditugaskan kepadanya beserta rincian rahasianya.
    clone.legalCases = clone.legalCases.filter((c) => c.advokatId === advokatId);
    clone.transactions = [];
    clone.sunatRegistrations = clone.sunatRegistrations.map((r) => ({
      ...r,
      nikAnak: maskNik(r.nikAnak),
      noWaWali: maskPhone(r.noWaWali),
    }));
    clone.auditLogs = clone.auditLogs.filter(
      (l) =>
        l.peranAktor === 'Mitra Advokat' ||
        l.peranAktor === 'Sistem Otomatis' ||
        l.aksi.includes('Kasus')
    );
    return clone;
  }

  // admin_program: mengelola berita, sunat, beasiswa, kalender, humanis — tidak membuka kas pusat & isi kasus hukum
  clone.legalCases = clone.legalCases.map((c) => ({
    ...c,
    ringkasanRahasia: '[DIRAHASIAKAN — Khusus Gampong & Advokat Penangan]',
    catatanAdvokat: [],
  }));
  clone.transactions = [];
  return clone;
}

function checkCalendarConflicts(tanggal: string, gampongId?: string) {
  const conflicts = state.calendarEvents.filter(
    (ev) =>
      ev.tanggal === tanggal &&
      (ev.kategori === 'Hari Besar' ||
        ev.kategori === 'Momen Sensitif' ||
        ev.kategori === 'Agenda Yayasan' ||
        (ev.kategori === 'Acara Gampong' && ev.gampongId !== gampongId))
  );

  const suggestions: string[] = [];
  if (conflicts.length > 0) {
    const base = new Date(`${tanggal}T00:00:00`);
    for (let offset = 1; offset <= 21 && suggestions.length < 3; offset++) {
      const candidate = new Date(base);
      candidate.setDate(base.getDate() + offset);
      const iso = candidate.toISOString().slice(0, 10);
      const hasConflict = state.calendarEvents.some(
        (ev) =>
          ev.tanggal === iso &&
          (ev.kategori === 'Hari Besar' ||
            ev.kategori === 'Momen Sensitif' ||
            ev.kategori === 'Agenda Yayasan' ||
            (ev.kategori === 'Acara Gampong' && ev.gampongId !== gampongId))
      );
      if (!hasConflict) {
        suggestions.push(iso);
      }
    }
  }

  return { conflicts, suggestions };
}

function defaultCoverForNews(jenis: BeritaJenis): string {
  switch (jenis) {
    case 'Sosial & Kesehatan':
      return IMAGE_PATHS.sunatKesehatan;
    case 'Pendidikan':
      return IMAGE_PATHS.beasiswaSantri;
    case 'Ekonomi BUMG':
      return IMAGE_PATHS.bumgProduk;
    case 'Pembangunan':
      return IMAGE_PATHS.heroGampong;
    case 'Musyawarah':
    default:
      return IMAGE_PATHS.musyawarahGampong;
  }
}

const aiClient = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    })
  : null;

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '5mb' }));

  // Baseline security headers (iframe-compatible)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // ==========================================
  // ADMIN AUTHENTICATION & SECURITY ENDPOINTS
  // ==========================================
  app.get('/api/admin/auth/status', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      mode: getAuthMode(),
      sessionTimeoutMinutes: Math.round(SESSION_TTL_MS / 60000),
      advokats: state.advokats.map((a) => ({
        id: a.id,
        nama: a.nama,
        bebanAktif: a.bebanAktif,
      })),
    });
  });

  app.post('/api/admin/auth/setup', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (getEnvPasscode()) {
      return res.status(409).json({
        error: 'Sandi pengelola sudah diatur melalui Secrets server.',
      });
    }
    if (loadAdminAuth()) {
      return res.status(409).json({
        error: 'Sandi pengelola sudah diklaim sebelumnya. Silakan masuk dengan sandi tersebut.',
      });
    }

    const { passcode, confirmPasscode, role, advokatId } = req.body as {
      passcode?: string;
      confirmPasscode?: string;
      role?: AdminRole;
      advokatId?: string;
    };

    const cleanPass = typeof passcode === 'string' ? passcode : '';
    const cleanConfirm = typeof confirmPasscode === 'string' ? confirmPasscode : '';

    if (cleanPass.length < 8) {
      return res.status(400).json({ error: 'Sandi admin minimal 8 karakter.' });
    }
    if (cleanPass !== cleanConfirm) {
      return res.status(400).json({ error: 'Konfirmasi sandi tidak cocok.' });
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const hash = crypto.scryptSync(cleanPass, salt, 64).toString('hex');
    const record: StoredAdminAuth = {
      salt,
      hash,
      createdAt: new Date().toISOString(),
    };

    try {
      fs.writeFileSync(ADMIN_AUTH_FILE, JSON.stringify(record, null, 2), {
        encoding: 'utf-8',
        mode: 0o600,
        flag: 'wx',
      });
    } catch {
      return res.status(409).json({ error: 'Sandi pengelola sudah diklaim.' });
    }

    const targetRole: AdminRole =
      role && ['admin_induk', 'admin_program', 'mitra_advokat'].includes(role)
        ? role
        : 'admin_induk';
    const resolvedAdvId =
      targetRole === 'mitra_advokat'
        ? state.advokats.find((a) => a.id === advokatId)?.id || state.advokats[0]?.id
        : undefined;

    const session = signAdminToken(targetRole, resolvedAdvId);
    appendAudit(
      'Admin Induk',
      'Sistem Keamanan',
      'Aktivasi Sandi Pengelola Pertama',
      'Panel Pengelola',
      'Sandi pengelola diklaim dan disimpan dengan enkripsi scrypt + salt acak.'
    );
    saveState(state);

    res.json({
      mode: 'claimed',
      session,
      state: buildAdminScopedState(session.role, session.advokatId),
    });
  });

  app.post('/api/admin/auth/login', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const ip = getClientIp(req);
    const now = Date.now();
    const record = failedLoginMap.get(ip) || { timestamps: [] };
    record.timestamps = record.timestamps.filter((t) => now - t < RATE_WINDOW_MS);

    if (record.blockedUntil && now < record.blockedUntil) {
      const retryAfterSeconds = Math.ceil((record.blockedUntil - now) / 1000);
      return res.status(429).json({
        error: `Terlalu banyak percobaan sandi salah. Akses dikunci selama ${Math.ceil(retryAfterSeconds / 60)} menit.`,
        retryAfterSeconds,
      });
    }

    if (getAuthMode() === 'bootstrap') {
      return res.status(400).json({
        error: 'Sandi pengelola belum diklaim. Silakan buat sandi admin terlebih dahulu.',
      });
    }

    const { passcode, role, advokatId } = req.body as {
      passcode?: string;
      role?: AdminRole;
      advokatId?: string;
    };

    if (!role || !['admin_induk', 'admin_program', 'mitra_advokat'].includes(role)) {
      return res.status(400).json({ error: 'Peran pengelola tidak valid.' });
    }

    let chosenAdvId: string | undefined;
    if (role === 'mitra_advokat') {
      const adv = state.advokats.find((a) => a.id === advokatId);
      if (!adv) {
        return res.status(400).json({ error: 'Pilih identitas Mitra Advokat yang valid.' });
      }
      chosenAdvId = adv.id;
    }

    const cleanPass = typeof passcode === 'string' ? passcode : '';
    if (!cleanPass || !verifyPasscode(cleanPass)) {
      record.timestamps.push(now);
      let blockedNow = false;
      if (record.timestamps.length >= MAX_FAILED_ATTEMPTS) {
        record.blockedUntil = now + LOCKOUT_MS;
        blockedNow = true;
      }
      failedLoginMap.set(ip, record);

      appendAudit(
        `IP ${ip}`,
        'Sistem Keamanan',
        blockedNow ? 'Penguncian Brute-Force Aktif' : 'Percobaan Masuk Gagal',
        `Panel Pengelola (${role})`,
        `Gagal autentikasi (${record.timestamps.length}/${MAX_FAILED_ATTEMPTS} percobaan dalam 10 menit).`
      );
      saveState(state);

      if (blockedNow) {
        return res.status(429).json({
          error: 'Batas percobaan terlampaui. Akses pengelola dikunci 15 menit.',
          retryAfterSeconds: Math.ceil(LOCKOUT_MS / 1000),
        });
      }

      const remaining = MAX_FAILED_ATTEMPTS - record.timestamps.length;
      return res.status(401).json({
        error: `Kode sandi pengelola salah. Sisa percobaan sebelum penguncian: ${remaining}x.`,
      });
    }

    // Success -> clear failure counter
    failedLoginMap.delete(ip);
    const session = signAdminToken(role, chosenAdvId);
    appendAudit(
      role === 'mitra_advokat'
        ? state.advokats.find((a) => a.id === chosenAdvId)?.nama || 'Mitra Advokat'
        : role === 'admin_induk'
          ? 'Admin Induk'
          : 'Admin Program',
      'Sistem Keamanan',
      'Sesi Pengelola Dibuka',
      `Peran ${role}`,
      `Token sesi diterbitkan (berlaku ${Math.round(SESSION_TTL_MS / 60000)} menit).`
    );
    saveState(state);

    res.json({
      session,
      state: buildAdminScopedState(session.role, session.advokatId),
    });
  });

  app.post('/api/admin/auth/logout', (req: AuthedRequest, res) => {
    const session = verifyAdminToken(req.headers.authorization);
    if (session) {
      revokedJtis.add(session.jti);
      appendAudit(
        session.role,
        'Sistem Keamanan',
        'Sesi Pengelola Dikunci',
        'Panel Pengelola',
        'Pengguna mengunci sesi secara manual dan token dicabut di server.'
      );
      saveState(state);
    }
    res.json({ ok: true });
  });

  app.get(
    '/api/admin/state',
    requireAdminAuth(['admin_induk', 'admin_program', 'mitra_advokat']),
    (req: AuthedRequest, res) => {
      res.setHeader('Cache-Control', 'no-store');
      const session = req.adminSession!;
      const now = Date.now();
      let activeLockouts = 0;
      failedLoginMap.forEach((v) => {
        if (v.blockedUntil && v.blockedUntil > now) activeLockouts += 1;
      });
      res.json({
        state: buildAdminScopedState(session.role, session.advokatId),
        securityMeta: {
          authMode: getAuthMode(),
          activeLockouts,
          revokedTokensCount: revokedJtis.size,
          sessionExpiresAt: session.exp,
        },
      });
    }
  );

  // ==========================================
  // PUBLIC & PORTAL ENDPOINTS (SANITIZED)
  // ==========================================
  app.get('/api/state', (_req, res) => {
    res.json(sanitizePublicState(state));
  });

  // Scoped endpoint for Gampong Portal to inspect its own gampong's legal cases
  app.get('/api/gampong/:id/legal-cases', (req, res) => {
    const gampong = state.gampongs.find((g) => g.id === req.params.id);
    if (!gampong) return res.status(404).json({ error: 'Gampong tidak ditemukan.' });
    const cases = state.legalCases.filter((c) => c.gampongId === gampong.id);
    res.json({ cases });
  });

  app.post('/api/state/reset', requireAdminAuth(['admin_induk']), (req: AuthedRequest, res) => {
    state = structuredClone(INITIAL_PLATFORM_STATE);
    appendAudit('Admin Induk', 'Admin Induk', 'Reset Data Platform', 'Sistem', 'Data platform dikembalikan ke kondisi awal.');
    saveState(state);
    const session = req.adminSession!;
    res.json(buildAdminScopedState(session.role, session.advokatId));
  });

  // Update Gampong Profile, Struktur, Infografis
  app.post('/api/gampong/:id/profile', (req, res) => {
    const gampong = state.gampongs.find((g) => g.id === req.params.id);
    if (!gampong) return res.status(404).json({ error: 'Gampong tidak ditemukan.' });

    const {
      penduduk,
      kk,
      dusun,
      luasHa,
      kontakWa,
      alamatSekretariat,
      potensiUtama,
      masalahUtama,
      apbgTahunan,
      perangkat,
    } = req.body;

    if (typeof penduduk === 'number' && penduduk >= 0) gampong.penduduk = penduduk;
    if (typeof kk === 'number' && kk >= 0) gampong.kk = kk;
    if (typeof dusun === 'number' && dusun >= 0) gampong.dusun = dusun;
    if (typeof luasHa === 'number' && luasHa >= 0) gampong.luasHa = luasHa;
    if (typeof kontakWa === 'string') gampong.kontakWa = kontakWa.slice(0, 40);
    if (typeof alamatSekretariat === 'string') gampong.alamatSekretariat = alamatSekretariat.slice(0, 200);
    if (typeof potensiUtama === 'string') gampong.potensiUtama = potensiUtama.slice(0, 200);
    if (typeof masalahUtama === 'string') gampong.masalahUtama = masalahUtama.slice(0, 200);
    if (typeof apbgTahunan === 'string') gampong.apbgTahunan = apbgTahunan.slice(0, 60);
    if (Array.isArray(perangkat)) gampong.perangkat = perangkat;

    appendAudit(
      gampong.operatorNama,
      'Operator Gampong',
      'Pembaruan Profil Gampong',
      gampong.nama,
      'Memperbarui profil, perangkat, dan data infografis gampong.'
    );
    saveState(state);
    res.json(sanitizePublicState(state));
  });

  // Admin Induk: Verifikasi SK & Pengalihan Akses Keuchik/Operator
  app.post('/api/gampong/:id/verify', requireAdminAuth(['admin_induk']), (req: AuthedRequest, res) => {
    const gampong = state.gampongs.find((g) => g.id === req.params.id);
    if (!gampong) return res.status(404).json({ error: 'Gampong tidak ditemukan.' });

    const { statusVerifikasi, skNomor } = req.body as {
      statusVerifikasi?: 'Menunggu SK' | 'Terverifikasi' | 'Dicabut';
      skNomor?: string;
    };
    if (statusVerifikasi && ['Menunggu SK', 'Terverifikasi', 'Dicabut'].includes(statusVerifikasi)) {
      gampong.statusVerifikasi = statusVerifikasi;
    }
    if (typeof skNomor === 'string' && skNomor.trim()) {
      gampong.skNomor = skNomor.trim().slice(0, 80);
    }

    appendAudit(
      'Admin Induk Yayasan',
      'Admin Induk',
      `Status SK -> ${gampong.statusVerifikasi}`,
      gampong.nama,
      `Nomor SK: ${gampong.skNomor}`
    );
    saveState(state);
    const session = req.adminSession!;
    res.json(buildAdminScopedState(session.role, session.advokatId));
  });

  app.post('/api/gampong/:id/transfer-access', requireAdminAuth(['admin_induk']), (req: AuthedRequest, res) => {
    const gampong = state.gampongs.find((g) => g.id === req.params.id);
    if (!gampong) return res.status(404).json({ error: 'Gampong tidak ditemukan.' });

    const { keuchikNama, operatorNama, skNomor, catatan } = req.body as {
      keuchikNama?: string;
      operatorNama?: string;
      skNomor?: string;
      catatan?: string;
    };
    const prev = `${gampong.keuchikNama} / ${gampong.operatorNama}`;
    if (typeof keuchikNama === 'string' && keuchikNama.trim()) {
      gampong.keuchikNama = keuchikNama.trim().slice(0, 80);
    }
    if (typeof operatorNama === 'string' && operatorNama.trim()) {
      gampong.operatorNama = operatorNama.trim().slice(0, 80);
    }
    if (typeof skNomor === 'string' && skNomor.trim()) {
      gampong.skNomor = skNomor.trim().slice(0, 80);
    }

    appendAudit(
      'Admin Induk Yayasan',
      'Admin Induk',
      'Pengalihan Akses Gampong',
      gampong.nama,
      `Dari (${prev}) ke (${gampong.keuchikNama} / ${gampong.operatorNama}). ${String(catatan || '').slice(0, 120)}`
    );
    saveState(state);
    const session = req.adminSession!;
    res.json(buildAdminScopedState(session.role, session.advokatId));
  });

  // Gemini AI News Composer (Server-side Interactions API)
  app.post('/api/ai/compose-news', async (req, res) => {
    const { gampongNama, kecamatan, jenis, apa, kapan, diMana, siapa, hasil } = req.body;
    if (!apa || !kapan || !diMana || !siapa || !hasil) {
      return res.status(400).json({ error: 'Lengkapi kelima jawaban (Apa, Kapan, Di mana, Siapa, Hasil) terlebih dahulu.' });
    }

    if (!aiClient) {
      return res.status(503).json({
        error: 'GEMINI_API_KEY belum terpasang di server. Atur kunci di panel Secrets untuk menjalankan penyusun berita AI.',
      });
    }

    try {
      const prompt = `Susun draf berita resmi gampong di Aceh Barat untuk portal Yayasan Pemuda Santri berdasarkan fakta berikut:
- Gampong: ${gampongNama} (Kecamatan ${kecamatan})
- Jenis Berita: ${jenis}
- Apa yang terjadi: ${apa}
- Kapan: ${kapan}
- Di mana: ${diMana}
- Siapa yang terlibat: ${siapa}
- Hasil kegiatan: ${hasil}

Aturan penulisan:
1. Bahasa Indonesia jurnalistik yang jernih, lugas, dan menghormati kearifan lokal Aceh (istilah gampong, keuchik, tuha peut, meunasah bila relevan).
2. Judul maksimal 80 karakter, informatif, tidak clickbait.
3. Ringkasan 1-2 kalimat padat (maksimal 180 karakter) agar rapi dibagikan ke WhatsApp.
4. Isi berita 2-3 paragraf utuh berdasarkan fakta di atas tanpa mengarang angka atau fakta baru.`;

      const interaction = await aiClient.interactions.create({
        model: 'gemini-4-hydrogen',
        input: prompt,
        system_instruction:
          'Anda adalah redaktur media gampong Aceh untuk Yayasan Pemuda Santri. Kembalikan hanya JSON valid sesuai skema.',
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              judul: { type: 'string', description: 'Judul berita maksimal 80 karakter' },
              ringkasan: { type: 'string', description: 'Ringkasan 1-2 kalimat rapi untuk pratinjau WhatsApp' },
              isi: { type: 'string', description: 'Isi berita 2-3 paragraf lengkap' },
            },
            required: ['judul', 'ringkasan', 'isi'],
          },
        },
      });

      const rawText = interaction.output_text?.trim() || '{}';
      const parsed = JSON.parse(rawText) as { judul: string; ringkasan: string; isi: string };
      res.json({
        judul: (parsed.judul || '').slice(0, 85),
        ringkasan: parsed.ringkasan || '',
        isi: parsed.isi || '',
      });
    } catch (error: unknown) {
      console.error('Error AI compose news:', error);
      const errMsg = error instanceof Error ? error.message : 'Gagal menghubungi layanan Gemini.';
      res.status(500).json({ error: `Penyusun berita AI gagal: ${errMsg}` });
    }
  });

  // Publish / Submit News
  app.post('/api/news', (req, res) => {
    const { gampongId, jenis, judul, ringkasan, isi, jawaban5W1H, fotoUrl } = req.body;
    const gampong = state.gampongs.find((g) => g.id === gampongId);
    if (!gampong) return res.status(404).json({ error: 'Gampong tidak ditemukan.' });

    const isTrusted = gampong.newsApprovedCount >= 5;
    const cleanJudul = String(judul || '').trim().slice(0, 85);
    const cleanIsi = String(isi || '').trim();
    const cleanRingkasan =
      String(ringkasan || '').trim() || cleanIsi.slice(0, 160) + (cleanIsi.length > 160 ? '...' : '');

    if (!cleanJudul || !cleanIsi) {
      return res.status(400).json({ error: 'Judul dan isi berita wajib diisi.' });
    }

    const safeFoto = sanitizeHttpUrl(fotoUrl);
    const finalFoto = safeFoto || defaultCoverForNews(jenis);
    const newItem = {
      id: `brt-${Date.now()}`,
      gampongId: gampong.id,
      gampongNama: gampong.nama,
      kecamatan: gampong.kecamatan,
      jenis: jenis as BeritaJenis,
      judul: cleanJudul,
      ringkasan: cleanRingkasan,
      isi: cleanIsi,
      jawaban5W1H: jawaban5W1H || { apa: '', kapan: '', diMana: '', siapa: '', hasil: '' },
      fotoUrl: finalFoto,
      status: isTrusted ? ('Terbit' as const) : ('Menunggu Pemeriksaan' as const),
      sorotan: false,
      createdAt: todayDate(),
      authorRole: isTrusted ? 'Operator gampong (Status Terpercaya)' : 'Operator gampong',
    };

    state.news.unshift(newItem);
    appendAudit(
      gampong.operatorNama,
      'Operator Gampong',
      isTrusted ? 'Terbit Langsung (Terpercaya)' : 'Kirim Berita untuk Moderasi',
      gampong.nama,
      cleanJudul
    );
    saveState(state);
    res.json({ state: sanitizePublicState(state), berita: newItem });
  });

  app.post(
    '/api/news/:id/moderate',
    requireAdminAuth(['admin_induk', 'admin_program']),
    (req: AuthedRequest, res) => {
      const item = state.news.find((n) => n.id === req.params.id);
      if (!item) return res.status(404).json({ error: 'Berita tidak ditemukan.' });

      const { status, sorotan } = req.body as {
        status?: 'Menunggu Pemeriksaan' | 'Terbit' | 'Ditolak';
        sorotan?: boolean;
      };
      if (status && !['Menunggu Pemeriksaan', 'Terbit', 'Ditolak'].includes(status)) {
        return res.status(400).json({ error: 'Status moderasi tidak valid.' });
      }
      if (status === 'Terbit' && item.status !== 'Terbit') {
        const gampong = state.gampongs.find((g) => g.id === item.gampongId);
        if (gampong) gampong.newsApprovedCount += 1;
      }
      if (status) item.status = status;
      if (typeof sorotan === 'boolean') item.sorotan = sorotan;

      const session = req.adminSession!;
      appendAudit(
        session.role === 'admin_induk' ? 'Admin Induk' : 'Admin Berita Yayasan',
        session.role === 'admin_induk' ? 'Admin Induk' : 'Admin Program',
        `Moderasi Berita (${item.status})`,
        item.gampongNama,
        item.judul
      );
      saveState(state);
      res.json(buildAdminScopedState(session.role, session.advokatId));
    }
  );

  // Siaga Hukum: Subscription Payment (QRIS / Virtual Account)
  app.post('/api/subscriptions/pay', (req, res) => {
    const { gampongId, paketBulan, metode } = req.body as {
      gampongId: string;
      paketBulan: 3 | 6 | 12;
      metode: 'QRIS' | 'Virtual Account';
    };
    const gampong = state.gampongs.find((g) => g.id === gampongId);
    if (!gampong) return res.status(404).json({ error: 'Gampong tidak ditemukan.' });
    if (gampong.statusVerifikasi !== 'Terverifikasi') {
      return res.status(400).json({ error: 'Gampong harus terverifikasi SK terlebih dahulu.' });
    }

    const hargaMap: Record<3 | 6 | 12, number> = {
      3: 1650000,
      6: 3000000,
      12: 5400000,
    };
    const validMonths = [3, 6, 12].includes(paketBulan) ? paketBulan : 3;
    const nominal = hargaMap[validMonths];
    const expiry = new Date();
    expiry.setMonth(expiry.getMonth() + validMonths);

    gampong.siagaHukumSub = 'Aktif';
    gampong.paketBulan = validMonths;
    gampong.subExpiresAt = expiry.toISOString().slice(0, 10);

    state.transactions.unshift({
      id: `trx-${Date.now()}`,
      kodeProgram: 'SH-SUB',
      programNama: `Langganan Siaga Hukum (${validMonths} Bulan)`,
      pembayar: gampong.nama,
      metode: metode === 'Virtual Account' ? 'Virtual Account' : 'QRIS',
      nominal,
      subsidiSponsor: 0,
      status: 'lunas',
      tanggal: todayDate(),
    });

    appendAudit(
      gampong.keuchikNama,
      'Keuchik',
      'Aktivasi Langganan Siaga Hukum',
      gampong.nama,
      `Paket ${validMonths} bulan lunas otomatis via ${metode}. Berlaku s.d. ${gampong.subExpiresAt}.`
    );
    saveState(state);
    res.json(sanitizePublicState(state));
  });

  // Siaga Hukum: Auto-Triage Legal Case Submission
  app.post('/api/legal-cases', (req, res) => {
    const { gampongId, kategori, ringkasanRahasia, tenggatHari, dokumenWajib } = req.body as {
      gampongId: string;
      kategori: LegalCategory;
      ringkasanRahasia: string;
      tenggatHari?: number;
      dokumenWajib: { nama: string; terunggah: boolean }[];
    };

    const gampong = state.gampongs.find((g) => g.id === gampongId);
    if (!gampong) return res.status(404).json({ error: 'Gampong tidak ditemukan.' });
    if (gampong.statusVerifikasi !== 'Terverifikasi') {
      return res.status(403).json({ error: 'SK Keuchik belum terverifikasi oleh Admin Induk.' });
    }
    if (gampong.siagaHukumSub === 'Belum aktif' || gampong.siagaHukumSub === 'Terkunci') {
      return res.status(403).json({ error: 'Langganan Siaga Hukum terkunci. Selesaikan pembayaran langganan untuk mengajukan kasus baru.' });
    }

    if (!Array.isArray(dokumenWajib) || dokumenWajib.some((d) => !d.terunggah)) {
      return res.status(400).json({ error: 'SOP otomatis menolak pengiriman: seluruh dokumen wajib kategori ini harus dicentang lengkap.' });
    }

    let tingkat: LegalSeverity = 'Biasa';
    let batasTanggapanJam = 48;
    let status: 'Ditugaskan' | 'Ditolak' = 'Ditugaskan';
    let alasanTolak: string | undefined;
    let advokatId = '';
    let advokatNama = '-';

    if (kategori === 'Urusan Pribadi') {
      tingkat = 'Ditolak otomatis';
      status = 'Ditolak';
      batasTanggapanJam = 0;
      alasanTolak =
        'Urusan pribadi di luar tugas jabatan aparatur gampong tidak termasuk cakupan layanan Siaga Hukum Desa.';
    } else {
      if (kategori === 'Panggilan APH' || (typeof tenggatHari === 'number' && tenggatHari < 3)) {
        tingkat = 'Darurat';
        batasTanggapanJam = 4;
      } else if (kategori === 'Temuan Inspektorat / BPK') {
        tingkat = 'Tinggi';
        batasTanggapanJam = 24;
      }

      const eligible = state.advokats
        .filter((a) => a.spesialisasi.includes(kategori))
        .sort((a, b) => a.bebanAktif - b.bebanAktif);
      const chosen = eligible[0] || state.advokats.slice().sort((a, b) => a.bebanAktif - b.bebanAktif)[0];
      if (chosen) {
        advokatId = chosen.id;
        advokatNama = chosen.nama;
        chosen.bebanAktif += 1;
      }
    }

    const nomorKasus = `SH-2026-${String(43 + state.legalCases.length).padStart(4, '0')}`;
    const newCase = {
      id: `kas-${Date.now()}`,
      nomorKasus,
      gampongId: gampong.id,
      gampongNama: gampong.nama,
      kategori,
      tingkat,
      alasanTolak,
      ringkasanRahasia: String(ringkasanRahasia || '').trim(),
      tenggatHari,
      dokumenWajib,
      advokatId,
      advokatNama,
      batasTanggapanJam,
      status,
      catatanAdvokat: [],
      createdAt: todayDate(),
      escalatedCount: 0,
    };

    state.legalCases.unshift(newCase);
    appendAudit(
      'Mesin Pemilah Kasus',
      'Sistem Otomatis',
      status === 'Ditolak' ? 'Kasus Ditolak Otomatis' : `Pemilahan (${tingkat}) & Penugasan`,
      nomorKasus,
      status === 'Ditolak'
        ? alasanTolak || ''
        : `Ditugaskan ke ${advokatNama} (batas tanggapan ${batasTanggapanJam} jam).`
    );
    saveState(state);
    res.json({ state: sanitizePublicState(state), legalCase: newCase });
  });

  app.post(
    '/api/legal-cases/:id/action',
    requireAdminAuth(['admin_induk', 'mitra_advokat']),
    (req: AuthedRequest, res) => {
      const k = state.legalCases.find((c) => c.id === req.params.id);
      if (!k) return res.status(404).json({ error: 'Kasus tidak ditemukan.' });

      const session = req.adminSession!;
      const { action, catatan } = req.body as {
        action: 'respond' | 'escalate' | 'resolve';
        catatan?: string;
      };

      if (session.role === 'mitra_advokat') {
        if (k.advokatId !== session.advokatId) {
          return res.status(403).json({
            error: 'Akses ditolak. Advokat hanya dapat menangani kasus yang ditugaskan kepadanya.',
          });
        }
        if (action === 'escalate') {
          return res.status(403).json({
            error: 'Eskalasi lintas advokat hanya dijalankan oleh Admin Induk / sistem eskalasi.',
          });
        }
      } else if (session.role === 'admin_induk' && action !== 'escalate') {
        return res.status(403).json({
          error: 'Sesuai aturan kerahasiaan, Admin Induk tidak mengirim catatan perkara.',
        });
      }

      const activeAdvName =
        state.advokats.find((a) => a.id === session.advokatId)?.nama || k.advokatNama;

      if (action === 'respond' && catatan && catatan.trim()) {
        k.status = 'Dalam Penanganan';
        k.catatanAdvokat.push({
          waktu: nowTimestamp(),
          penulis: activeAdvName,
          isi: catatan.trim(),
        });
        appendAudit(
          activeAdvName,
          'Mitra Advokat',
          'Tanggapan Kasus Hukum',
          k.nomorKasus,
          'Advokat mengirim catatan penanganan.'
        );
      } else if (action === 'escalate') {
        const prevAdv = k.advokatNama;
        const alternatives = state.advokats
          .filter((a) => a.id !== k.advokatId)
          .sort((a, b) => a.bebanAktif - b.bebanAktif);
        if (alternatives.length > 0) {
          const nextAdv = alternatives[0];
          const oldAdv = state.advokats.find((a) => a.id === k.advokatId);
          if (oldAdv && oldAdv.bebanAktif > 0) oldAdv.bebanAktif -= 1;
          nextAdv.bebanAktif += 1;
          k.advokatId = nextAdv.id;
          k.advokatNama = nextAdv.nama;
        }
        k.status = 'Dieskalasi';
        k.escalatedCount += 1;
        appendAudit(
          'Admin Induk / Sistem Eskalasi',
          'Admin Induk',
          'Eskalasi Advokat & Notifikasi Admin Induk',
          k.nomorKasus,
          `Dialihkan dari ${prevAdv} ke ${k.advokatNama} karena melewati batas tanggapan.`
        );
      } else if (action === 'resolve') {
        k.status = 'Selesai';
        const oldAdv = state.advokats.find((a) => a.id === k.advokatId);
        if (oldAdv && oldAdv.bebanAktif > 0) oldAdv.bebanAktif -= 1;
        if (catatan && catatan.trim()) {
          k.catatanAdvokat.push({
            waktu: nowTimestamp(),
            penulis: activeAdvName,
            isi: catatan.trim(),
          });
        }
        appendAudit(
          activeAdvName,
          'Mitra Advokat',
          'Kasus Selesai',
          k.nomorKasus,
          'Pendampingan hukum dinyatakan selesai.'
        );
      } else {
        return res.status(400).json({ error: 'Aksi atau catatan tanggapan tidak valid.' });
      }

      saveState(state);
      res.json(buildAdminScopedState(session.role, session.advokatId));
    }
  );

  // Sunat Cauter Registration (NIK duplicate check + Guardian consent + Minimal Quota trigger)
  app.post('/api/sunat/register', (req, res) => {
    const { gelombangId, namaAnak, usia, nikAnak, namaWali, noWaWali, asalGampong, persetujuanWali } = req.body;
    const wave = state.sunatWaves.find((w) => w.id === gelombangId);
    if (!wave) return res.status(404).json({ error: 'Gelombang sunat tidak ditemukan.' });
    if (!persetujuanWali) {
      return res.status(400).json({ error: 'Centang persetujuan orang tua/wali wajib diisi.' });
    }
    const cleanNik = String(nikAnak || '').replace(/\s+/g, '');
    if (cleanNik.length < 12) {
      return res.status(400).json({ error: 'NIK anak minimal 12–16 digit.' });
    }

    const duplicate = state.sunatRegistrations.find((r) => r.nikAnak === cleanNik);
    if (duplicate) {
      return res.status(409).json({
        error: `NIK ${maskNik(cleanNik)} sudah terdaftar pada gelombang aktif. Pendaftaran ganda ditolak otomatis.`,
      });
    }

    const currentCount = state.sunatRegistrations.filter((r) => r.gelombangId === gelombangId).length;
    if (currentCount >= wave.kuotaMaksimal) {
      return res.status(400).json({ error: 'Kuota maksimal gelombang sudah penuh.' });
    }

    const nextCount = currentCount + 1;
    const quotaMet = nextCount >= wave.kuotaMinimal;
    if (quotaMet && wave.status === 'Terbuka') {
      wave.status = 'Kuota Tercapai - Menunggu Bayar';
      state.sunatRegistrations
        .filter((r) => r.gelombangId === gelombangId && r.statusBayar === 'Menunggu Kuota')
        .forEach((r, idx) => {
          r.statusBayar = 'Tagihan Keluar';
          if (r.nomorAntre === 'Menunggu Kuota') {
            r.nomorAntre = `A-${String(idx + 1).padStart(2, '0')}`;
          }
        });
    }

    const reg = {
      id: `reg-${Date.now()}`,
      gelombangId,
      namaAnak: String(namaAnak || '').trim(),
      usia: Number(usia),
      nikAnak: cleanNik,
      namaWali: String(namaWali || '').trim(),
      noWaWali: String(noWaWali || '').trim(),
      asalGampong: String(asalGampong || '').trim(),
      persetujuanWali: true,
      statusBayar: quotaMet ? ('Tagihan Keluar' as const) : ('Menunggu Kuota' as const),
      nomorAntre: quotaMet ? `A-${String(nextCount).padStart(2, '0')}` : 'Menunggu Kuota',
      kodeTiketWa: quotaMet ? 'MENUNGGU-BAYAR' : 'BELUM-TERBIT',
      createdAt: todayDate(),
    };

    state.sunatRegistrations.unshift(reg);
    appendAudit(reg.namaWali, 'Akun Warga', 'Pendaftaran Sunat Cauter', wave.nama, `Mendaftarkan ${reg.namaAnak} (NIK tervalidasi unik).`);
    saveState(state);
    res.json({
      state: sanitizePublicState(state),
      registration: {
        ...reg,
        nikAnak: maskNik(reg.nikAnak),
        noWaWali: maskPhone(reg.noWaWali),
      },
    });
  });

  app.post('/api/sunat/pay', (req, res) => {
    const { registrationId, metode } = req.body;
    const reg = state.sunatRegistrations.find((r) => r.id === registrationId);
    if (!reg) return res.status(404).json({ error: 'Pendaftaran tidak ditemukan.' });
    const wave = state.sunatWaves.find((w) => w.id === reg.gelombangId);
    if (!wave) return res.status(404).json({ error: 'Gelombang tidak ditemukan.' });

    reg.statusBayar = 'Lunas';
    reg.kodeTiketWa = `WA-SNT-${Math.floor(100 + Math.random() * 900)}`;
    if (reg.nomorAntre === 'Menunggu Kuota') {
      const idx = state.sunatRegistrations.filter((r) => r.gelombangId === wave.id).length;
      reg.nomorAntre = `A-${String(idx).padStart(2, '0')}`;
    }

    const unpaidExist = state.sunatRegistrations.some(
      (r) => r.gelombangId === wave.id && r.statusBayar !== 'Lunas'
    );
    if (!unpaidExist) {
      wave.status = 'Jadwal Dikunci';
    }

    const subsidi = Math.max(0, wave.biayaRiilPerAnak - wave.iuranWarga);
    state.transactions.unshift({
      id: `trx-${Date.now()}`,
      kodeProgram: 'SNT-REG',
      programNama: `Iuran Sunat Cauter (${reg.namaAnak})`,
      pembayar: reg.namaWali,
      metode: metode === 'Virtual Account' ? 'Virtual Account' : 'QRIS',
      nominal: wave.iuranWarga,
      subsidiSponsor: subsidi,
      sponsorNama: wave.sponsorNama,
      status: 'lunas',
      tanggal: todayDate(),
    });

    appendAudit(
      reg.namaWali,
      'Akun Warga',
      'Pembayaran Sunat & Tiket WA Terbit',
      reg.kodeTiketWa,
      `Jadwal dikunci untuk ${reg.namaAnak}. Subsidi sponsor tercatat Rp ${subsidi.toLocaleString('id-ID')}.`
    );
    saveState(state);
    res.json(sanitizePublicState(state));
  });

  app.post(
    '/api/sunat/waves',
    requireAdminAuth(['admin_induk', 'admin_program']),
    (req: AuthedRequest, res) => {
      const { nama, tanggal, lokasi, kuotaMinimal, kuotaMaksimal, sponsorId } = req.body;
      if (!nama || !tanggal || !lokasi) {
        return res.status(400).json({ error: 'Nama gelombang, tanggal, dan lokasi wajib diisi.' });
      }
      const sponsor = state.sponsors.find((s) => s.id === sponsorId) || state.sponsors[0];
      const minQuota = Math.max(1, Number(kuotaMinimal) || 10);
      const maxQuota = Math.max(minQuota, Number(kuotaMaksimal) || minQuota + 10);
      state.sunatWaves.unshift({
        id: `snt-${Date.now()}`,
        nama: String(nama).trim(),
        tanggal: String(tanggal),
        lokasi: String(lokasi).trim(),
        kuotaMinimal: minQuota,
        kuotaMaksimal: maxQuota,
        biayaRiilPerAnak: 850000,
        iuranWarga: 500000,
        sponsorId: sponsor.id,
        sponsorNama: sponsor.nama,
        status: 'Terbuka',
      });
      const session = req.adminSession!;
      appendAudit(
        session.role === 'admin_induk' ? 'Admin Induk' : 'Admin Program Kesehatan',
        session.role === 'admin_induk' ? 'Admin Induk' : 'Admin Program',
        'Buka Gelombang Sunat Baru',
        String(nama),
        `Kuota minimal ${minQuota} anak.`
      );
      saveState(state);
      res.json(buildAdminScopedState(session.role, session.advokatId));
    }
  );

  // Beasiswa
  app.post('/api/beasiswa/apply', (req, res) => {
    const { beasiswaId, namaPelajar, asalGampong, kontakWa } = req.body;
    const bsw = state.scholarships.find((b) => b.id === beasiswaId);
    if (!bsw) return res.status(404).json({ error: 'Beasiswa tidak ditemukan.' });

    state.scholarshipApplications.unshift({
      id: `app-bsw-${Date.now()}`,
      beasiswaId,
      beasiswaNama: bsw.nama,
      namaPelajar: String(namaPelajar || '').trim(),
      asalGampong: String(asalGampong || '').trim(),
      kontakWa: String(kontakWa || '').trim(),
      statusBerkas: 'Menunggu Pendamping',
      pendampingNama: 'Ust. Khairul Anam, M.Pd.',
      catatan: 'Pengajuan diterima sistem; pendamping dijadwalkan memeriksa kelengkapan berkas.',
      createdAt: todayDate(),
    });
    appendAudit(String(namaPelajar), 'Akun Warga', 'Ajukan Pendampingan Beasiswa', bsw.nama, `Asal: ${asalGampong}`);
    saveState(state);
    res.json(sanitizePublicState(state));
  });

  app.post(
    '/api/beasiswa',
    requireAdminAuth(['admin_induk', 'admin_program']),
    (req: AuthedRequest, res) => {
      const { nama, penyelenggara, jenjang, tautanResmi, sumberResmi, tenggat, deskripsi } = req.body;
      if (!nama || !tautanResmi || !sumberResmi || !tenggat) {
        return res.status(400).json({ error: 'Nama, sumber resmi, tautan resmi, dan tenggat waktu wajib diisi.' });
      }
      const cleanUrl = sanitizeHttpUrl(tautanResmi);
      if (!cleanUrl) {
        return res.status(400).json({
          error: 'Tautan resmi harus menggunakan protokol http:// atau https:// yang valid.',
        });
      }

      state.scholarships.unshift({
        id: `bsw-${Date.now()}`,
        nama: String(nama).trim(),
        penyelenggara: String(penyelenggara || '').trim(),
        jenjang,
        tautanResmi: cleanUrl,
        sumberResmi: String(sumberResmi).trim(),
        tenggat: String(tenggat),
        deskripsi: String(deskripsi || '').trim(),
      });
      const session = req.adminSession!;
      appendAudit(
        session.role === 'admin_induk' ? 'Admin Induk' : 'Admin Program Pendidikan',
        session.role === 'admin_induk' ? 'Admin Induk' : 'Admin Program',
        'Tambah Info Beasiswa',
        String(nama),
        `Tenggat: ${tenggat}`
      );
      saveState(state);
      res.json(buildAdminScopedState(session.role, session.advokatId));
    }
  );

  // Kalender Engine (Check & Add)
  app.post('/api/calendar/check', (req, res) => {
    const { tanggal, gampongId } = req.body;
    const result = checkCalendarConflicts(tanggal, gampongId);
    res.json(result);
  });

  app.post('/api/calendar', (req, res) => {
    const { tanggal, judul, kategori, gampongId, lokasi, catatan } = req.body;

    // Non-'Acara Gampong' (Kalender Induk: Hari Besar / Momen Sensitif / Agenda Yayasan) requires Admin role
    if (kategori !== 'Acara Gampong') {
      const session = verifyAdminToken(req.headers.authorization);
      if (!session || !['admin_induk', 'admin_program'].includes(session.role)) {
        return res.status(401).json({
          error: 'Penetapan Kalender Induk (Hari Besar / Momen Sensitif) memerlukan otorisasi pengelola yayasan.',
        });
      }
      const gampong = state.gampongs.find((g) => g.id === gampongId);
      state.calendarEvents.push({
        id: `kal-${Date.now()}`,
        tanggal,
        judul: String(judul || '').trim(),
        kategori,
        gampongId: gampong?.id,
        gampongNama: gampong?.nama,
        lokasi: String(lokasi || 'Kabupaten Aceh Barat'),
        catatan: String(catatan || ''),
      });
      state.calendarEvents.sort((a, b) => a.tanggal.localeCompare(b.tanggal));
      appendAudit(
        session.role === 'admin_induk' ? 'Admin Induk' : 'Admin Kalender Yayasan',
        session.role === 'admin_induk' ? 'Admin Induk' : 'Admin Program',
        'Tambah Agenda Kalender Induk',
        String(judul),
        `Tanggal: ${tanggal}`
      );
      saveState(state);
      return res.json(buildAdminScopedState(session.role, session.advokatId));
    }

    const gampong = state.gampongs.find((g) => g.id === gampongId);
    state.calendarEvents.push({
      id: `kal-${Date.now()}`,
      tanggal,
      judul: String(judul || '').trim(),
      kategori: 'Acara Gampong',
      gampongId: gampong?.id,
      gampongNama: gampong?.nama,
      lokasi: String(lokasi || ''),
      catatan: String(catatan || ''),
    });
    state.calendarEvents.sort((a, b) => a.tanggal.localeCompare(b.tanggal));
    appendAudit(
      gampong?.operatorNama || 'Operator Gampong',
      'Operator Gampong',
      'Tambah Agenda Kalender',
      String(judul),
      `Tanggal: ${tanggal}`
    );
    saveState(state);
    res.json(sanitizePublicState(state));
  });

  // Program Humanis
  app.post('/api/humanis/join', (req, res) => {
    const { activityId, nama, peran, wa } = req.body;
    const act = state.humanisActivities.find((a) => a.id === activityId);
    if (!act) return res.status(404).json({ error: 'Kegiatan tidak ditemukan.' });
    act.pendaftar.push({ nama: String(nama || '').trim(), peran, wa: String(wa || '').trim() });
    appendAudit(String(nama), 'Akun Warga', `Daftar Program Humanis (${peran})`, act.judul, `Pendaftaran tercatat.`);
    saveState(state);
    res.json(sanitizePublicState(state));
  });

  app.post('/api/humanis', (req, res) => {
    const { judul, penyelenggara, gampongId, sponsorId, tanggal, lokasi, kuotaRelawan, kuotaPenerima, deskripsi } = req.body;
    const sponsor = state.sponsors.find((s) => s.id === sponsorId) || state.sponsors[0];
    state.humanisActivities.unshift({
      id: `hum-${Date.now()}`,
      judul,
      penyelenggara,
      gampongId,
      sponsorId: sponsor.id,
      sponsorNama: sponsor.nama,
      tanggal,
      lokasi,
      kuotaRelawan: Number(kuotaRelawan) || 20,
      kuotaPenerima: Number(kuotaPenerima) || 50,
      deskripsi,
      fotoLaporan: IMAGE_PATHS.heroGampong,
      laporanRingkas: 'Kegiatan baru dibuka oleh gampong/yayasan dan didanai sponsor mitra.',
      status: 'Dibuka',
      pendaftar: [],
    });
    appendAudit(penyelenggara, 'Gampong / Yayasan', 'Buka Kegiatan Humanis', judul, `Didanai oleh ${sponsor.nama}`);
    saveState(state);
    res.json(sanitizePublicState(state));
  });

  // BUMG Update & Add Product
  app.post('/api/bumg/:gampongId/product', (req, res) => {
    const gampong = state.gampongs.find((g) => g.id === req.params.gampongId);
    if (!gampong) return res.status(404).json({ error: 'Gampong tidak ditemukan.' });

    const { nama, kategori, harga, stok, deskripsi, ajukanPendampingan } = req.body;
    if (nama) {
      gampong.bumg.produk.push({
        id: `prd-${Date.now()}`,
        nama,
        kategori: kategori || 'Produk Unggulan',
        harga: harga || 'Hubungi BUMG',
        stok: stok || 'Tersedia',
        deskripsi: deskripsi || '',
      });
    }
    if (ajukanPendampingan && gampong.bumg.pendampingStatus === 'Belum Mengajukan') {
      gampong.bumg.pendampingStatus = 'Menunggu Pendamping';
    }
    appendAudit(
      gampong.operatorNama,
      'Operator Gampong',
      'Pembaruan Etalase BUMG',
      gampong.bumg.nama,
      nama ? `Tambah produk: ${nama}` : 'Ajukan pendampingan BUMG'
    );
    saveState(state);
    res.json(sanitizePublicState(state));
  });

  // Penyusunan Program Gampong (Program 5)
  app.post('/api/program-plan', (req, res) => {
    const { gampongId, tahun, tahapAktif, hasilMusyawarah, prioritasRkpg, paguApbg, tanggalTarget, rekomendasiDipilih } = req.body;
    const existing = state.programPlans.find((p) => p.gampongId === gampongId);
    if (existing) {
      existing.tahun = tahun;
      existing.tahapAktif = tahapAktif;
      existing.hasilMusyawarah = hasilMusyawarah;
      existing.prioritasRkpg = prioritasRkpg;
      existing.paguApbg = paguApbg;
      existing.tanggalTarget = tanggalTarget;
      existing.rekomendasiDipilih = rekomendasiDipilih;
      existing.updatedAt = todayDate();
    } else {
      state.programPlans.push({
        id: `pln-${Date.now()}`,
        gampongId,
        tahun,
        tahapAktif,
        hasilMusyawarah,
        prioritasRkpg,
        paguApbg,
        tanggalTarget,
        rekomendasiDipilih,
        updatedAt: todayDate(),
      });
    }
    const gampong = state.gampongs.find((g) => g.id === gampongId);
    appendAudit(gampong?.keuchikNama || 'Perangkat Gampong', 'Keuchik', 'Simpan Penyusunan Program', gampong?.nama || gampongId, `Tahap ${tahapAktif}/6`);
    saveState(state);
    res.json(sanitizePublicState(state));
  });

  // Owner Decisions Update (Admin Induk only, strict field whitelist)
  app.post('/api/owner-decisions', requireAdminAuth(['admin_induk']), (req: AuthedRequest, res) => {
    const { wilayahLayanan, statusProgramTambahan, namaResmiDomain } = req.body as Partial<
      PlatformState['ownerDecisions']
    >;
    if (
      wilayahLayanan &&
      (wilayahLayanan === 'Aceh Barat (322 Gampong)' || wilayahLayanan === 'Seluruh Aceh')
    ) {
      state.ownerDecisions.wilayahLayanan = wilayahLayanan;
    }
    if (
      statusProgramTambahan &&
      (statusProgramTambahan === 'Gratis untuk gampong terverifikasi' ||
        statusProgramTambahan === 'Ikut terkunci bersama Siaga Hukum')
    ) {
      state.ownerDecisions.statusProgramTambahan = statusProgramTambahan;
    }
    if (typeof namaResmiDomain === 'string' && namaResmiDomain.trim()) {
      state.ownerDecisions.namaResmiDomain = namaResmiDomain.trim().slice(0, 120);
    }

    appendAudit(
      'Owner Yayasan',
      'Admin Induk',
      'Pembaruan Keputusan Platform',
      'Konfigurasi Yayasan',
      JSON.stringify(state.ownerDecisions)
    );
    saveState(state);
    const session = req.adminSession!;
    res.json(buildAdminScopedState(session.role, session.advokatId));
  });

  // Export Central Ledger to CSV (Admin Induk only + Formula-Injection Safe)
  app.get('/api/finance/export-csv', requireAdminAuth(['admin_induk']), (_req, res) => {
    const header = [
      'ID Transaksi',
      'Kode Program',
      'Nama Program',
      'Pembayar',
      'Metode',
      'Nominal (Rp)',
      'Subsidi Sponsor (Rp)',
      'Sponsor',
      'Status',
      'Tanggal',
    ];
    const rows = state.transactions.map((t) => [
      escapeCsvCell(t.id),
      escapeCsvCell(t.kodeProgram),
      escapeCsvCell(t.programNama),
      escapeCsvCell(t.pembayar),
      escapeCsvCell(t.metode),
      t.nominal,
      t.subsidiSponsor,
      escapeCsvCell(t.sponsorNama || '-'),
      escapeCsvCell(t.status),
      escapeCsvCell(t.tanggal),
    ]);
    const csv = '\uFEFF' + [header.map(escapeCsvCell).join(','), ...rows.map((r) => r.join(','))].join('\n');
    appendAudit('Owner / Admin Induk', 'Admin Induk', 'Ekspor Buku Kas Pusat (CSV)', 'Keuangan Yayasan', `${state.transactions.length} baris transaksi diekspor.`);
    saveState(state);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Disposition', `attachment; filename="buku-kas-yayasan-pemuda-santri-${todayDate()}.csv"`);
    res.send(csv);
  });

  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const PORT = 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Yayasan Pemuda Santri server listening on http://localhost:${PORT}`);
  });
}

startServer();
