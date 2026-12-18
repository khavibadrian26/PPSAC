import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { promisify } from 'node:util';
import type { PortalIdentity, PortalRole } from './src/types.ts';
import { isGampongRole } from './src/types.ts';

export const DEMO_MODE = process.env.PPSAC_DEMO === 'true' || Boolean(process.env.DEMO_PASSCODE?.trim());
const DEFAULT_DATA_DIR = process.env.VERCEL
  ? path.join('/tmp', DEMO_MODE ? 'ppsac-demo' : 'ppsac-data')
  : (DEMO_MODE ? '.data/demo' : '.data');
export const DATA_DIR = path.resolve(import.meta.dirname, process.env.PPSAC_DATA_DIR || DEFAULT_DATA_DIR);
export const ACCOUNTS_FILE = path.resolve(import.meta.dirname, process.env.PPSAC_ACCOUNTS_FILE || path.join(DATA_DIR, 'accounts.json'));

export const ACCOUNT_ROLES: readonly PortalRole[] = ['admin_induk', 'admin_program', 'keuchik', 'operator', 'mitra_advokat'];
const NAME_PATTERN = /^[a-z0-9._-]{2,80}$/;
const scrypt = promisify(crypto.scrypt);

export interface PasswordHash {
  salt: string;
  hash: string;
}

export type StoredAccount = PortalIdentity & PasswordHash;

export function accountIdentity(username: string, role: string, scope?: string): PortalIdentity {
  const normalized = username.trim().toLowerCase();
  if (!NAME_PATTERN.test(normalized) || !ACCOUNT_ROLES.includes(role as PortalRole)) {
    throw new Error('Nama pengguna atau peran akun tidak valid.');
  }
  const portalRole = role as PortalRole;
  if (isGampongRole(portalRole) || portalRole === 'mitra_advokat') {
    if (!scope || !NAME_PATTERN.test(scope)) throw new Error('Akun ini memerlukan ID gampong atau advokat.');
    return isGampongRole(portalRole)
      ? { username: normalized, role: portalRole, gampongId: scope }
      : { username: normalized, role: portalRole, advokatId: scope };
  }
  if (scope) throw new Error('Peran ini tidak memerlukan ID gampong atau advokat.');
  return { username: normalized, role: portalRole };
}

export function loadAccounts(): Map<string, StoredAccount> {
  if (!fs.existsSync(ACCOUNTS_FILE)) return new Map();
  const records = JSON.parse(fs.readFileSync(ACCOUNTS_FILE, 'utf8')) as Array<StoredAccount | { role: 'warga' }>;
  if (!Array.isArray(records)) throw new Error('Format daftar akun tidak valid.');
  const accounts = new Map<string, StoredAccount>();
  for (const record of records) {
    if (record.role === 'warga') continue;
    const account = accountIdentity(record.username, record.role, record.gampongId || record.advokatId);
    if (accounts.has(account.username) || !/^[a-f0-9]{32}$/i.test(record.salt) || !/^[a-f0-9]{128}$/i.test(record.hash)) {
      throw new Error('Daftar akun memuat nama ganda atau hash sandi tidak valid.');
    }
    accounts.set(account.username, { ...account, salt: record.salt, hash: record.hash });
  }
  return accounts;
}

export async function hashPassword(password: string): Promise<PasswordHash> {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = (await scrypt(password, salt, 64) as Buffer).toString('hex');
  return { salt, hash };
}

export async function passwordMatches(password: string, record: PasswordHash): Promise<boolean> {
  const expected = Buffer.from(record.hash, 'hex');
  const actual = await scrypt(password, record.salt, 64) as Buffer;
  return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
}
