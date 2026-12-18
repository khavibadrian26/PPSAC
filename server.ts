import crypto from 'crypto';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { INITIAL_PLATFORM_STATE, IMAGE_PATHS, PROGRAM_CATALOG } from './src/data/seedData.ts';
import { ACCOUNT_ROLES, DATA_DIR, DEMO_MODE, hashPassword, loadAccounts, passwordMatches } from './accounts.ts';
import type { PasswordHash, StoredAccount } from './accounts.ts';
import { isAdminRole, isGampongRole } from './src/types.ts';
import type {
  AdminRole,
  AdminSession,
  BeritaJenis,
  GampongRole,
  LegalCategory,
  LegalSeverity,
  PlatformState,
  PortalIdentity,
  PortalSession,
  SunatReceipt,
  SunatRegistration,
} from './src/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DB_FILE = path.join(DATA_DIR, 'yps_platform_state.json');
const ADMIN_AUTH_FILE = path.join(DATA_DIR, 'yps_admin_auth.json');
const SESSION_COOKIE = 'ppsac_session';
const SUNAT_COOKIE = 'ppsac_sunat_receipt';
const SUNAT_RECEIPT_TTL_MS = 90 * 24 * 60 * 60 * 1000;
fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });

interface PortalToken extends PortalSession {
  id: string;
}

interface AuthedRequest extends express.Request {
  adminSession?: AdminSession;
}

const SESSION_TTL_MS = 30 * 60 * 1000;
const RATE_WINDOW_MS = 10 * 60 * 1000;
const LOCKOUT_MS = 15 * 60 * 1000;
const MAX_FAILED_ATTEMPTS = 5;

// Ephemeral fallback signing key when ADMIN_SESSION_SECRET is unset (never hardcoded)
const SESSION_SECRET =
  process.env.ADMIN_SESSION_SECRET?.trim() || crypto.randomBytes(32).toString('hex');

const revokedSessions = new Map<string, number>();
const failedLoginMap = new Map<string, { timestamps: number[]; blockedUntil?: number }>();
const DUMMY_PASSWORD: PasswordHash = { salt: '0'.repeat(32), hash: '0'.repeat(128) };

setInterval(() => {
  const now = Date.now();
  for (const [id, expiry] of revokedSessions) if (expiry <= now) revokedSessions.delete(id);
  for (const [ip, attempt] of failedLoginMap) {
    if ((attempt.blockedUntil ?? 0) <= now && !attempt.timestamps.some((time) => now - time < RATE_WINDOW_MS)) {
      failedLoginMap.delete(ip);
    }
  }
}, RATE_WINDOW_MS).unref();

function loadState(): PlatformState {
  try {
    const filename = persistedFile(DB_FILE);
    if (filename) {
      const raw = fs.readFileSync(filename, 'utf-8');
      const parsed = JSON.parse(raw) as PlatformState;
      if (parsed && Array.isArray(parsed.gampongs)) {
        parsed.healthRegistrations ??= [];
        return parsed;
      }
    }
  } catch (err) {
    console.warn('Gagal memuat state tersimpan, menggunakan data awal:', err);
  }
  const fresh = initialState();
  saveState(fresh);
  return fresh;
}

function initialState(): PlatformState {
  const fresh = structuredClone(INITIAL_PLATFORM_STATE);
  if (DEMO_MODE) {
    const demoWave = fresh.sunatWaves.find((wave) => wave.id === 'snt-2');
    if (demoWave) demoWave.kuotaMinimal = 2;
  }
  return fresh;
}

function saveState(nextState: PlatformState): void {
  const temporaryFile = `${DB_FILE}.${process.pid}.tmp`;
  try {
    fs.writeFileSync(temporaryFile, JSON.stringify(nextState, null, 2), { encoding: 'utf-8', mode: 0o600 });
    fs.renameSync(temporaryFile, DB_FILE);
    lastSavedState = structuredClone(nextState);
  } catch (error) {
    if (lastSavedState) state = structuredClone(lastSavedState);
    throw error;
  }
}

function persistedFile(filename: string): string | undefined {
  if (fs.existsSync(filename)) return filename;
  if (!DEMO_MODE && !process.env.PPSAC_DATA_DIR) {
    const legacyFilename = path.join('/tmp', path.basename(filename));
    if (fs.existsSync(legacyFilename)) return legacyFilename;
  }
}

function loadAdminAuth(): PasswordHash | null {
  try {
    const filename = persistedFile(ADMIN_AUTH_FILE);
    if (filename) {
      const raw = fs.readFileSync(filename, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<PasswordHash>;
      if (parsed && typeof parsed.salt === 'string' && typeof parsed.hash === 'string') {
        return { salt: parsed.salt, hash: parsed.hash };
      }
    }
  } catch (err) {
    console.warn('Gagal memuat kredensial admin tersimpan:', err);
  }
  return null;
}

function sessionCookieOptions(req: express.Request): express.CookieOptions {
  return { httpOnly: true, sameSite: 'strict', secure: req.secure, path: '/api' };
}

function encodeSession(session: PortalToken): string {
  const payload = Buffer.from(JSON.stringify(session)).toString('base64url');
  const signature = crypto.createHmac('sha256', SESSION_SECRET).update(`portal:${payload}`).digest('base64url');
  return `${payload}.${signature}`;
}

function readCookie(req: express.Request, name: string): string | undefined {
  const prefix = `${name}=`;
  return req.headers.cookie?.split(/;\s*/).find((part) => part.startsWith(prefix))?.slice(prefix.length);
}

function readSession(req: express.Request): PortalToken | null {
  const [payload, signature, extra] = readCookie(req, SESSION_COOKIE)?.split('.') || [];
  if (!payload || !signature || extra !== undefined) return null;
  const expected = crypto.createHmac('sha256', SESSION_SECRET).update(`portal:${payload}`).digest();
  const supplied = Buffer.from(signature, 'base64url');
  if (supplied.length !== expected.length || !crypto.timingSafeEqual(supplied, expected)) return null;

  try {
    const session = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as PortalToken;
    if (!ACCOUNT_ROLES.includes(session.role) || session.expiresAt <= Date.now() || revokedSessions.has(session.id)) return null;
    return session;
  } catch {
    return null;
  }
}

function publicSession({ id: _id, ...session }: PortalToken): PortalSession {
  return session;
}

async function accountDirectory(): Promise<Map<string, StoredAccount>> {
  const accounts = loadAccounts();
  if (DEMO_MODE && accounts.size === 0) {
    const demoPasscode = process.env.DEMO_PASSCODE?.trim() || process.env.ADMIN_PASSCODE?.trim();
    if (demoPasscode) {
      const demoHash = await hashPassword(demoPasscode);
      const demoAccounts: PortalIdentity[] = [
        { username: 'admin', role: 'admin_induk' },
        { username: 'program', role: 'admin_program' },
        { username: 'gampong', role: 'keuchik', gampongId: 'gmp-1' },
        { username: 'operator-suak-ribee', role: 'operator', gampongId: 'gmp-1' },
        { username: 'keuchik-peunaga', role: 'keuchik', gampongId: 'gmp-2' },
        { username: 'operator-peunaga', role: 'operator', gampongId: 'gmp-2' },
        { username: 'keuchik-pasi-jambu', role: 'keuchik', gampongId: 'gmp-3' },
        { username: 'operator-pasi-jambu', role: 'operator', gampongId: 'gmp-3' },
        { username: 'keuchik-suak-timah', role: 'keuchik', gampongId: 'gmp-4' },
        { username: 'operator-suak-timah', role: 'operator', gampongId: 'gmp-4' },
        { username: 'mitra-hukum', role: 'mitra_advokat', advokatId: 'adv-1' },
        { username: 'advokat-cut-putri', role: 'mitra_advokat', advokatId: 'adv-2' },
        { username: 'advokat-rahmadani', role: 'mitra_advokat', advokatId: 'adv-3' },
      ];
      for (const account of demoAccounts) {
        accounts.set(account.username, { ...account, ...demoHash });
      }
    }
  }
  if (!DEMO_MODE && !accounts.has('admin')) {
    const legacyPasscode = process.env.ADMIN_PASSCODE?.trim();
    const legacyHash = legacyPasscode ? await hashPassword(legacyPasscode) : loadAdminAuth();
    if (legacyHash) accounts.set('admin', { username: 'admin', role: 'admin_induk', ...legacyHash });
  }
  return accounts;
}

function getClientIp(req: express.Request): string {
  return req.ip || req.socket.remoteAddress || 'unknown';
}

function requireAdminAuth(allowedRoles: AdminRole[]) {
  return (req: AuthedRequest, res: express.Response, next: express.NextFunction) => {
    const session = readSession(req);
    if (!session) {
      return res.status(401).json({
        error: 'Sesi pengelola tidak valid atau telah berakhir. Silakan autentikasi ulang.',
      });
    }
    if (!isAdminRole(session.role) || !allowedRoles.includes(session.role)) {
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
    req.adminSession = { ...publicSession(session), role: session.role };
    next();
  };
}

let lastSavedState: PlatformState | undefined;
let state: PlatformState = loadState();
lastSavedState = structuredClone(state);

function requireGampongAuth(
  gampongId: (req: express.Request) => unknown,
  roles: readonly GampongRole[] = ['keuchik', 'operator'],
): express.RequestHandler {
  return (req, res, next) => {
    const session = readSession(req);
    if (!session) return res.status(401).json({ error: 'Silakan masuk dengan akun gampong.' });
    if (!isGampongRole(session.role) || !roles.includes(session.role) ||
        !session.gampongId || session.gampongId !== gampongId(req)) {
      return res.status(403).json({ error: 'Akun ini tidak memiliki akses ke layanan gampong tersebut.' });
    }
    next();
  };
}

const currentGampongBody = requireGampongAuth((req) => req.body?.gampongId);
const currentKeuchikBody = requireGampongAuth((req) => req.body?.gampongId, ['keuchik']);
const currentKeuchikParam = requireGampongAuth((req) => req.params.id, ['keuchik']);
const currentOperatorBody = requireGampongAuth((req) => req.body?.gampongId, ['operator']);
const currentOperatorParam = requireGampongAuth((req) => req.params.id, ['operator']);

function agendaGampong(gampongId: string) {
  return state.calendarEvents.filter((event) => event.kategori === 'Acara Gampong' && event.gampongId === gampongId);
}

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
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date());
}

function validDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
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

function readSunatReceiptKey(req: express.Request): string | undefined {
  const key = readCookie(req, SUNAT_COOKIE);
  return key && /^[A-Za-z0-9_-]{43}$/.test(key) ? key : undefined;
}

function sunatReceiptHash(key: string | undefined): string | undefined {
  return key ? crypto.createHash('sha256').update(key).digest('hex') : undefined;
}

function toSunatReceipt(registration: SunatRegistration): SunatReceipt {
  const { id, gelombangId, namaAnak, nomorAntre, kodeTiketWa, statusBayar } = registration;
  return { id, gelombangId, namaAnak, nomorAntre, kodeTiketWa, statusBayar };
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

function visibleState(req: express.Request): PlatformState {
  const session = readSession(req);
  const gampongId = session && isGampongRole(session.role) ? session.gampongId : undefined;
  const keuchikId = session?.role === 'keuchik' ? gampongId : undefined;
  const sunatCounts = new Map<string, number>();
  for (const registration of state.sunatRegistrations) {
    const wave = registration.gelombangId;
    sunatCounts.set(wave, (sunatCounts.get(wave) ?? 0) + 1);
  }
  return {
    gampongs: state.gampongs,
    news: state.news.filter((item) => item.status === 'Terbit' || (gampongId && item.gampongId === gampongId)),
    legalCases: keuchikId ? state.legalCases.filter((item) => item.gampongId === keuchikId).map((item) => ({
      ...item,
      ringkasanRahasia: '[Khusus Keuchik dan advokat yang menangani]',
      catatanAdvokat: [],
    })) : [],
    advokats: [],
    sunatWaves: state.sunatWaves,
    sunatRegistrations: [],
    healthRegistrations: [],
    scholarships: state.scholarships,
    scholarshipApplications: [],
    calendarEvents: state.calendarEvents.filter((item) => item.kategori !== 'Acara Gampong' || item.gampongId === gampongId),
    humanisActivities: state.humanisActivities.map((item) => ({ ...item, pendaftar: [] })),
    transactions: [],
    sponsors: state.sponsors,
    auditLogs: [],
    programPlans: keuchikId ? state.programPlans.filter((item) => item.gampongId === keuchikId) : [],
    ownerDecisions: state.ownerDecisions,
    publicStats: {
      sunat: Object.fromEntries(sunatCounts),
      beasiswa: state.scholarshipApplications.length,
      humanis: Object.fromEntries(state.humanisActivities.map((item) => {
        const relawan = item.pendaftar.filter((entry) => entry.peran === 'Relawan').length;
        return [item.id, { relawan, penerima: item.pendaftar.length - relawan }];
      })),
      kasus: state.legalCases.length,
      kasusSelesai: state.legalCases.filter((item) => item.status === 'Selesai').length,
      advokat: state.advokats.length,
    },
  };
}

function buildAdminScopedState(role: AdminRole, advokatId?: string): PlatformState {
  const clone = structuredClone(state);
  clone.calendarEvents = clone.calendarEvents.filter((event) => event.kategori !== 'Acara Gampong');
  clone.sunatRegistrations = clone.sunatRegistrations.map(({ browserReceiptHash: _hash, ...registration }) => registration);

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
    clone.healthRegistrations = [];
    clone.sunatRegistrations = [];
    clone.scholarshipApplications = [];
    clone.humanisActivities = [];
    clone.programPlans = [];
    clone.advokats = clone.advokats.filter((a) => a.id === advokatId);
    const assignedCases = new Set(clone.legalCases.map((c) => c.nomorKasus));
    clone.auditLogs = clone.auditLogs.filter((entry) => assignedCases.has(entry.target));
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

function checkCalendarConflicts(tanggal: string, gampongId: string) {
  const events = agendaGampong(gampongId);
  const conflicts = events.filter((event) => event.tanggal === tanggal);

  const suggestions: string[] = [];
  if (conflicts.length > 0) {
    const base = new Date(`${tanggal}T00:00:00Z`);
    for (let offset = 1; offset <= 21 && suggestions.length < 3; offset++) {
      const candidate = new Date(base);
      candidate.setUTCDate(base.getUTCDate() + offset);
      const iso = candidate.toISOString().slice(0, 10);
      const hasConflict = events.some((event) => event.tanggal === iso);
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

const aiClient = !DEMO_MODE && process.env.GEMINI_API_KEY
  ? new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    })
  : null;

let appPromise: Promise<express.Express> | null = null;

export function createApp(): Promise<express.Express> {
  if (appPromise) return appPromise;
  appPromise = buildApp().catch((error) => {
    appPromise = null;
    throw error;
  });
  return appPromise;
}

async function buildApp(): Promise<express.Express> {
  const app = express();
  app.disable('x-powered-by');
  if (process.env.VERCEL) app.set('trust proxy', 1);
  else if (process.env.PPSAC_TRUST_PROXY === 'loopback') app.set('trust proxy', 'loopback');
  app.use(express.json({ limit: '5mb' }));

  // Baseline security headers (iframe-compatible)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  const accounts = await accountDirectory();

  app.use('/api/auth', (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
  });
  app.get('/api/auth/session', (req, res) => {
    const session = readSession(req);
    res.json({ session: session ? publicSession(session) : null, demo: DEMO_MODE });
  });
  app.post('/api/auth/login', async (req, res, next) => {
    const ip = getClientIp(req);
    const now = Date.now();
    const record = failedLoginMap.get(ip) || { timestamps: [] };
    record.timestamps = record.timestamps.filter((time) => now - time < RATE_WINDOW_MS);

    if (record.blockedUntil && now < record.blockedUntil) {
      const retryAfter = Math.ceil((record.blockedUntil - now) / 1000);
      res.setHeader('Retry-After', String(retryAfter));
      return res.status(429).json({ error: 'Terlalu banyak percobaan masuk. Coba lagi dalam beberapa menit.' });
    }
    failedLoginMap.set(ip, record);

    const username = typeof req.body?.username === 'string' ? req.body.username.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' && req.body.password.length <= 256 ? req.body.password : '';
    const account = accounts.get(username);
    try {
      const matches = await passwordMatches(password, account || DUMMY_PASSWORD);
      const assigned = account &&
        (!account.gampongId || state.gampongs.some((item) => item.id === account.gampongId)) &&
        (!account.advokatId || state.advokats.some((item) => item.id === account.advokatId));
      if (!assigned || !matches) {
        record.timestamps.push(now);
        const blocked = record.timestamps.length >= MAX_FAILED_ATTEMPTS;
        if (blocked) {
          record.blockedUntil = now + LOCKOUT_MS;
          res.setHeader('Retry-After', String(LOCKOUT_MS / 1000));
        }
        appendAudit(`IP ${ip}`, 'Sistem Keamanan', blocked ? 'Penguncian Akses Aktif' : 'Percobaan Masuk Gagal',
          'Halaman Masuk', `${record.timestamps.length} percobaan gagal.`);
        saveState(state);
        return res.status(blocked ? 429 : 401).json({
          error: blocked ? 'Terlalu banyak percobaan masuk. Coba lagi dalam 15 menit.' : 'Nama pengguna atau kata sandi salah.',
        });
      }

      failedLoginMap.delete(ip);
      const { username, role, gampongId, advokatId } = account;
      const session: PortalToken = {
        id: crypto.randomUUID(), username, role, gampongId, advokatId,
        issuedAt: now, expiresAt: now + SESSION_TTL_MS,
      };
      appendAudit(username, 'Sistem Keamanan', 'Sesi Dibuka', role, 'Akun berhasil masuk ke portal yang ditetapkan.');
      saveState(state);
      const previous = readSession(req);
      if (previous) revokedSessions.set(previous.id, previous.expiresAt);
      res.cookie(SESSION_COOKIE, encodeSession(session), { ...sessionCookieOptions(req), maxAge: SESSION_TTL_MS });
      res.json({ session: publicSession(session) });
    } catch (error) {
      next(error);
    }
  });
  app.post('/api/auth/logout', (req, res) => {
    const session = readSession(req);
    res.clearCookie(SESSION_COOKIE, sessionCookieOptions(req));
    if (session) {
      revokedSessions.set(session.id, session.expiresAt);
      appendAudit(session.username, 'Sistem Keamanan', 'Sesi Ditutup', session.role, 'Pengguna keluar dari portal.');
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
          activeLockouts,
          revokedTokensCount: revokedSessions.size,
          sessionExpiresAt: session.expiresAt,
        },
      });
    }
  );

  // ==========================================
  // PUBLIC & PORTAL ENDPOINTS (SANITIZED)
  // ==========================================
  app.get('/api/state', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json(visibleState(req));
  });

  app.post('/api/contact', (req, res) => {
    const nama = String(req.body?.nama || '').trim().slice(0, 100);
    const gampong = String(req.body?.gampong || '').trim().slice(0, 100);
    const wa = String(req.body?.wa || '').trim().slice(0, 24);
    const pesan = String(req.body?.pesan || '').trim().slice(0, 1000);
    const program = PROGRAM_CATALOG.find((item) => item.slug === req.body?.program);
    if (!nama || !wa || !pesan) {
      return res.status(400).json({ error: 'Isi nama, nomor WhatsApp, dan pesan.' });
    }
    appendAudit(nama, 'Warga', 'Pesan Sekretariat', program?.nama || gampong || 'Sekretariat',
      `WhatsApp ${wa}${gampong ? ` · ${gampong}` : ''}\n${pesan}`);
    saveState(state);
    res.json({ ok: true });
  });

  // Scoped endpoint for Gampong Portal to inspect its own gampong's legal cases
  app.get('/api/gampong/:id/legal-cases', currentKeuchikParam, (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const gampong = state.gampongs.find((g) => g.id === req.params.id);
    if (!gampong) return res.status(404).json({ error: 'Gampong tidak ditemukan.' });
    const cases = state.legalCases.filter((c) => c.gampongId === gampong.id);
    res.json({ cases });
  });

  app.post('/api/state/reset', requireAdminAuth(['admin_induk']), (req: AuthedRequest, res) => {
    state = initialState();
    appendAudit('Admin Induk', 'Admin Induk', 'Reset Data Platform', 'Sistem', 'Data platform dikembalikan ke kondisi awal.');
    saveState(state);
    const session = req.adminSession!;
    res.json(buildAdminScopedState(session.role, session.advokatId));
  });

  // Update Gampong Profile, Struktur, Infografis
  app.post('/api/gampong/:id/profile', currentOperatorParam, (req, res) => {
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
    res.json(visibleState(req));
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
  app.post('/api/ai/compose-news', currentOperatorBody, async (req, res) => {
    const { gampongId, jenis, apa, kapan, diMana, siapa, hasil } = req.body;
    const gampong = state.gampongs.find((item) => item.id === gampongId);
    if (!gampong) return res.status(404).json({ error: 'Gampong tidak ditemukan.' });
    const { nama: gampongNama, kecamatan } = gampong;
    if (!apa || !kapan || !diMana || !siapa || !hasil) {
      return res.status(400).json({ error: 'Lengkapi kelima jawaban (Apa, Kapan, Di mana, Siapa, Hasil) terlebih dahulu.' });
    }

    const fallback = {
      judul: `${String(apa).trim()} — ${String(gampongNama || 'Gampong').trim()}`.slice(0, 80),
      ringkasan: `${String(apa).trim()} berlangsung pada ${kapan} di ${diMana}.`.slice(0, 180),
      isi: `${String(apa).trim()} berlangsung pada ${kapan} di ${diMana}. Kegiatan ini melibatkan ${siapa}.\n\nHasil kegiatan: ${hasil}`,
      source: 'template',
    };
    if (!aiClient) {
      return res.json(fallback);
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
      if (!parsed.judul?.trim() || !parsed.ringkasan?.trim() || !parsed.isi?.trim()) {
        return res.json(fallback);
      }
      res.json({
        judul: parsed.judul.trim().slice(0, 80),
        ringkasan: parsed.ringkasan.trim().slice(0, 180),
        isi: parsed.isi.trim(),
        source: 'gemini',
      });
    } catch {
      console.warn('Gemini tidak dapat menyusun berita. Draf dari templat digunakan.');
      res.json(fallback);
    }
  });

  // Publish / Submit News
  app.post('/api/news', currentOperatorBody, (req, res) => {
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

    const safeFoto = Object.values(IMAGE_PATHS).some((url) => url === fotoUrl)
      ? fotoUrl
      : sanitizeHttpUrl(fotoUrl);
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
    res.json({ state: visibleState(req), berita: newItem });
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
  app.post('/api/subscriptions/pay', currentKeuchikBody, (req, res) => {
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
    res.json(visibleState(req));
  });

  // Siaga Hukum: Auto-Triage Legal Case Submission
  app.post('/api/legal-cases', currentKeuchikBody, (req, res) => {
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

    if (!Array.isArray(dokumenWajib) || dokumenWajib.length === 0 ||
        dokumenWajib.some((d) => !d || typeof d.nama !== 'string' || !d.nama.trim() || d.terunggah !== true)) {
      return res.status(400).json({ error: 'SOP otomatis menolak pengiriman: seluruh dokumen wajib kategori ini harus dicentang lengkap.' });
    }
    if (typeof ringkasanRahasia !== 'string' || !ringkasanRahasia.trim()) {
      return res.status(400).json({ error: 'Isi ringkasan perkara terlebih dahulu.' });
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
    res.json({ state: visibleState(req), legalCase: newCase });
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
      if (k.status === 'Selesai' || k.status === 'Ditolak') {
        return res.status(409).json({ error: 'Perkara ini sudah ditutup.' });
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
          .sort((a, b) => Number(b.spesialisasi.includes(k.kategori)) - Number(a.spesialisasi.includes(k.kategori)) ||
            a.bebanAktif - b.bebanAktif);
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

  app.post('/api/health/register', (req, res) => {
    const { gelombangId, nama, asalGampong, whatsapp } = req.body;
    const wave = state.sunatWaves.find((item) => item.id === gelombangId);
    if (!wave || wave.status === 'Selesai' || wave.tanggal < todayDate()) {
      return res.status(409).json({ error: 'Jadwal cek kesehatan ini sudah tidak tersedia.' });
    }
    const name = String(nama || '').trim().slice(0, 100);
    const village = String(asalGampong || '').trim().slice(0, 100);
    const phone = String(whatsapp || '').replace(/[^\d]/g, '');
    if (!name || !village || !/^\d{8,16}$/.test(phone)) {
      return res.status(400).json({ error: 'Isi nama, asal gampong, dan nomor WhatsApp yang valid.' });
    }
    if (state.healthRegistrations.some((item) => item.gelombangId === gelombangId && item.whatsapp === phone &&
        item.nama.toLowerCase() === name.toLowerCase())) {
      return res.status(409).json({ error: 'Peserta ini sudah terdaftar untuk jadwal tersebut.' });
    }
    const id = `CK-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    state.healthRegistrations.unshift({ id, gelombangId, nama: name, asalGampong: village, whatsapp: phone });
    saveState(state);
    res.status(201).json({ id, tanggal: wave.tanggal, lokasi: wave.lokasi });
  });

  app.use('/api/sunat', (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
  });

  app.get('/api/sunat/tickets', (req, res) => {
    const owner = sunatReceiptHash(readSunatReceiptKey(req));
    const tickets = owner ? state.sunatRegistrations
      .filter((registration) => registration.browserReceiptHash === owner)
      .map(toSunatReceipt) : [];
    res.json({ tickets });
  });

  // Pendaftaran sunat terbuka untuk warga. Bukti pendaftaran dikaitkan dengan peramban yang mengirim formulir.
  app.post('/api/sunat/register', (req, res) => {
    const { gelombangId, namaAnak, usia, nikAnak, namaWali, noWaWali, asalGampong, persetujuanWali } = req.body;
    const wave = state.sunatWaves.find((w) => w.id === gelombangId);
    if (!wave) return res.status(404).json({ error: 'Gelombang sunat tidak ditemukan.' });
    if (wave.status === 'Jadwal Dikunci' || wave.status === 'Selesai') {
      return res.status(409).json({ error: 'Gelombang ini sudah ditutup.' });
    }
    if (persetujuanWali !== true) {
      return res.status(400).json({ error: 'Centang persetujuan orang tua/wali wajib diisi.' });
    }
    const cleanNik = String(nikAnak || '').replace(/\s+/g, '');
    if (!/^\d{16}$/.test(cleanNik)) {
      return res.status(400).json({ error: 'NIK anak harus terdiri dari 16 digit angka.' });
    }
    const age = Number(usia);
    if (!String(namaAnak || '').trim() || !String(namaWali || '').trim() ||
        !String(noWaWali || '').trim() || !String(asalGampong || '').trim() ||
        !Number.isInteger(age) || age < 4 || age > 15) {
      return res.status(400).json({ error: 'Lengkapi data anak usia 4–15 tahun, wali, dan gampong asal.' });
    }

    const duplicate = state.sunatRegistrations.find((r) => r.nikAnak === cleanNik);
    if (duplicate) {
      return res.status(409).json({
        error: 'NIK ini sudah terdaftar.',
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
        .reverse()
        .forEach((r, idx) => {
          r.statusBayar = 'Tagihan Keluar';
          r.kodeTiketWa = 'MENUNGGU-BAYAR';
          if (r.nomorAntre === 'Menunggu Kuota') {
            r.nomorAntre = `A-${String(idx + 1).padStart(2, '0')}`;
          }
        });
    }

    const existingKey = readSunatReceiptKey(req);
    const key = existingKey || crypto.randomBytes(32).toString('base64url');
    const reg: SunatRegistration = {
      id: `reg-${crypto.randomUUID()}`,
      gelombangId,
      namaAnak: String(namaAnak || '').trim(),
      usia: age,
      nikAnak: cleanNik,
      namaWali: String(namaWali || '').trim(),
      noWaWali: String(noWaWali || '').trim(),
      asalGampong: String(asalGampong || '').trim(),
      persetujuanWali: true,
      statusBayar: quotaMet ? ('Tagihan Keluar' as const) : ('Menunggu Kuota' as const),
      nomorAntre: quotaMet ? `A-${String(nextCount).padStart(2, '0')}` : 'Menunggu Kuota',
      kodeTiketWa: quotaMet ? 'MENUNGGU-BAYAR' : 'BELUM-TERBIT',
      createdAt: todayDate(),
      browserReceiptHash: sunatReceiptHash(key),
    };

    state.sunatRegistrations.unshift(reg);
    appendAudit(reg.namaWali, 'Warga', 'Pendaftaran Sunat Cauter', wave.nama, `Mendaftarkan ${reg.namaAnak} (NIK tervalidasi unik).`);
    saveState(state);
    res.cookie(SUNAT_COOKIE, key, {
      path: '/api/sunat', httpOnly: true, secure: req.secure, sameSite: 'lax', maxAge: SUNAT_RECEIPT_TTL_MS,
    });
    res.json({ state: visibleState(req), registration: toSunatReceipt(reg) });
  });

  app.post('/api/sunat/pay', (req, res) => {
    const { registrationId, metode } = req.body;
    const owner = sunatReceiptHash(readSunatReceiptKey(req));
    const reg = owner && state.sunatRegistrations.find((r) => r.id === registrationId && r.browserReceiptHash === owner);
    if (!reg) return res.status(404).json({ error: 'Pendaftaran tidak ditemukan.' });
    const wave = state.sunatWaves.find((w) => w.id === reg.gelombangId);
    if (!wave) return res.status(404).json({ error: 'Gelombang tidak ditemukan.' });
    if (reg.statusBayar === 'Lunas') return res.json({ state: visibleState(req), registration: toSunatReceipt(reg) });
    if (reg.statusBayar !== 'Tagihan Keluar') {
      return res.status(409).json({ error: 'Tagihan baru dapat dibayar setelah kuota minimal tercapai.' });
    }
    if (metode !== 'QRIS' && metode !== 'Virtual Account') {
      return res.status(400).json({ error: 'Pilih metode pembayaran yang tersedia.' });
    }

    reg.statusBayar = 'Lunas';
    reg.kodeTiketWa = `WA-SNT-${Math.floor(100 + Math.random() * 900)}`;
    if (reg.nomorAntre === 'Menunggu Kuota') {
      const idx = state.sunatRegistrations.filter((r) => r.gelombangId === wave.id).length;
      reg.nomorAntre = `A-${String(idx).padStart(2, '0')}`;
    }

    const waveRegistrations = state.sunatRegistrations.filter((r) => r.gelombangId === wave.id);
    if (waveRegistrations.length >= wave.kuotaMaksimal && waveRegistrations.every((r) => r.statusBayar === 'Lunas')) {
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
      'Warga',
      'Pembayaran Sunat & Tiket WA Terbit',
      reg.kodeTiketWa,
      `Jadwal dikunci untuk ${reg.namaAnak}. Subsidi sponsor tercatat Rp ${subsidi.toLocaleString('id-ID')}.`
    );
    saveState(state);
    res.json({ state: visibleState(req), registration: toSunatReceipt(reg) });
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
    if (bsw.tenggat < todayDate()) {
      return res.status(409).json({ error: 'Tenggat pendampingan beasiswa ini sudah lewat.' });
    }
    if (![namaPelajar, asalGampong, kontakWa].every((value) => typeof value === 'string' && value.trim())) {
      return res.status(400).json({ error: 'Lengkapi nama pelajar, gampong asal, dan nomor WhatsApp.' });
    }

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
    appendAudit(String(namaPelajar), 'Warga', 'Ajukan Pendampingan Beasiswa', bsw.nama, `Asal: ${asalGampong}`);
    saveState(state);
    res.json(visibleState(req));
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
  app.get('/api/gampong/:id/agenda', (req, res) => {
    const gampong = state.gampongs.find((item) => item.id === req.params.id);
    if (!gampong) return res.status(404).json({ error: 'Gampong tidak ditemukan.' });
    res.json({ events: agendaGampong(gampong.id).filter((event) => event.publik !== false).map(({ id, tanggal, judul, lokasi }) => ({
      id, tanggal, judul, lokasi,
    })) });
  });

  app.post('/api/calendar/check', currentGampongBody, (req, res) => {
    const { tanggal, gampongId } = req.body;
    if (!validDate(tanggal)) return res.status(400).json({ error: 'Pilih tanggal yang valid.' });
    const result = checkCalendarConflicts(tanggal, gampongId);
    res.json(result);
  });

  app.post('/api/calendar', (req, res, next) => {
    if (req.body?.kategori === 'Acara Gampong') return currentGampongBody(req, res, next);
    return requireAdminAuth(['admin_induk', 'admin_program'])(req, res, next);
  }, (req: AuthedRequest, res) => {
    const { tanggal, judul, kategori, gampongId, lokasi, catatan, publik } = req.body;
    if (!validDate(tanggal) || typeof judul !== 'string' || !judul.trim() ||
        !['Hari Besar', 'Momen Sensitif', 'Agenda Yayasan', 'Acara Gampong'].includes(kategori)) {
      return res.status(400).json({ error: 'Isi judul, tanggal, dan kategori agenda yang valid.' });
    }

    // Non-'Acara Gampong' (Kalender Induk: Hari Besar / Momen Sensitif / Agenda Yayasan) requires Admin role
    if (kategori !== 'Acara Gampong') {
      const session = req.adminSession!;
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
    if (!gampong) return res.status(404).json({ error: 'Gampong tidak ditemukan.' });
    state.calendarEvents.push({
      id: `kal-${Date.now()}`,
      tanggal,
      judul: String(judul || '').trim(),
      kategori: 'Acara Gampong',
      gampongId: gampong?.id,
      gampongNama: gampong?.nama,
      lokasi: String(lokasi || ''),
      catatan: String(catatan || ''),
      publik: publik === true,
    });
    state.calendarEvents.sort((a, b) => a.tanggal.localeCompare(b.tanggal));
    const byKeuchik = readSession(req)?.role === 'keuchik';
    appendAudit(
      byKeuchik ? gampong.keuchikNama : gampong.operatorNama,
      byKeuchik ? 'Keuchik' : 'Operator Gampong',
      'Tambah Agenda Kalender',
      String(judul),
      `Tanggal: ${tanggal}`
    );
    saveState(state);
    res.json(visibleState(req));
  });

  // Program Humanis
  app.post('/api/humanis/join', (req, res) => {
    const { activityId, nama, peran, wa, asalGampong } = req.body;
    const act = state.humanisActivities.find((a) => a.id === activityId);
    if (!act) return res.status(404).json({ error: 'Kegiatan tidak ditemukan.' });
    const cleanGampong = String(asalGampong || '').trim();
    const cleanName = String(nama || '').trim();
    const cleanWa = String(wa || '').trim();
    if (!cleanName || !cleanWa || !cleanGampong || (peran !== 'Relawan' && peran !== 'Penerima')) {
      return res.status(400).json({ error: 'Lengkapi nama, WhatsApp, peran, dan asal gampong.' });
    }
    if (act.status !== 'Dibuka') return res.status(409).json({ error: 'Pendaftaran kegiatan ini sudah ditutup.' });
    const sameRole = act.pendaftar.filter((p) => p.peran === peran);
    if (sameRole.some((p) => p.wa.replace(/\D/g, '') === cleanWa.replace(/\D/g, '') &&
        p.nama.toLocaleLowerCase('id-ID') === cleanName.toLocaleLowerCase('id-ID'))) {
      return res.status(409).json({ error: 'Warga ini sudah terdaftar untuk peran tersebut.' });
    }
    if (sameRole.length >= (peran === 'Relawan' ? act.kuotaRelawan : act.kuotaPenerima)) {
      return res.status(409).json({ error: 'Kuota untuk peran ini sudah penuh.' });
    }
    act.pendaftar.push({
      nama: cleanName,
      peran,
      wa: cleanWa,
      ...(cleanGampong ? { asalGampong: cleanGampong } : {}),
    });
    appendAudit(
      String(nama),
      'Warga',
      `Daftar Program Humanis (${peran})`,
      act.judul,
      cleanGampong ? `Asal: ${cleanGampong}` : 'Pendaftaran tercatat.'
    );
    saveState(state);
    res.json(visibleState(req));
  });

  app.post('/api/humanis', currentOperatorBody, (req, res) => {
    const { judul, penyelenggara, gampongId, sponsorId, tanggal, lokasi, kuotaRelawan, kuotaPenerima, deskripsi } = req.body;
    const sponsor = state.sponsors.find((s) => s.id === sponsorId) || state.sponsors[0];
    if (!validDate(tanggal) || ![judul, penyelenggara, lokasi, deskripsi].every((value) => typeof value === 'string' && value.trim())) {
      return res.status(400).json({ error: 'Lengkapi judul, penyelenggara, tanggal, lokasi, dan deskripsi kegiatan.' });
    }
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
    res.json(visibleState(req));
  });

  // BUMG Update & Add Product
  app.post('/api/bumg/:gampongId/product', requireGampongAuth((req) => req.params.gampongId, ['operator']), (req, res) => {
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
    res.json(visibleState(req));
  });

  // Penyusunan Program Gampong (Program 5)
  app.post('/api/program-plan', currentKeuchikBody, (req, res) => {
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
    res.json(visibleState(req));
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

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Layanan ini tidak ditemukan.' });
  });
  const apiErrorHandler: express.ErrorRequestHandler = (error, _req, res, _next) => {
    if (error instanceof SyntaxError && 'status' in error && error.status === 400) {
      res.status(400).json({ error: 'Data permintaan tidak valid.' });
      return;
    }
    console.error('Gagal memproses permintaan API:', error);
    res.status(500).json({ error: 'Permintaan gagal diproses. Silakan coba lagi.' });
  };
  app.use('/api', apiErrorHandler);

  if (!process.env.VERCEL) {
    if (process.env.NODE_ENV === 'production' || process.argv.includes('--production')) {
      const distPath = path.resolve(__dirname, process.env.PPSAC_DIST_DIR || 'dist');
      app.use(
        '/fonts',
        express.static(path.join(distPath, 'fonts'), { maxAge: '1y', immutable: true })
      );
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    } else {
      const { createServer: createViteServer } = await import('vite');
      const vite = await createViteServer({
        server: { middlewareMode: true },
        appType: 'spa',
      });
      app.use(vite.middlewares);
    }
  }

  return app;
}

async function startServer() {
  const app = await createApp();
  const PORT = Number(process.env.PORT) || 5000;
  app.listen(PORT, process.env.HOST || '0.0.0.0', () => {
    console.log(`Yayasan Pemuda Santri server listening on http://localhost:${PORT}`);
  });
}

if (!process.env.VERCEL) {
  startServer();
}
