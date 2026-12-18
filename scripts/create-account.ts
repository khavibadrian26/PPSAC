import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { ACCOUNTS_FILE, accountIdentity, hashPassword, loadAccounts } from '../accounts.ts';

const [username = '', role = '', scope] = process.argv.slice(2);
const account = accountIdentity(username, role, scope);
const accounts = loadAccounts();
const password = crypto.randomBytes(15).toString('base64url');
accounts.set(account.username, { ...account, ...await hashPassword(password) });

fs.mkdirSync(path.dirname(ACCOUNTS_FILE), { recursive: true, mode: 0o700 });
const temporaryFile = `${ACCOUNTS_FILE}.${process.pid}.tmp`;
fs.writeFileSync(temporaryFile, JSON.stringify([...accounts.values()], null, 2), { encoding: 'utf8', mode: 0o600 });
fs.renameSync(temporaryFile, ACCOUNTS_FILE);
console.log(JSON.stringify({ ...account, password }));
