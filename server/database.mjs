import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const root = process.env.STUDIO_DATA || join(process.env.LOCALAPPDATA || homedir(), 'InvitationStudio');
if (root !== ':memory:') mkdirSync(root, { recursive: true, mode: 0o700 });
export const db = new DatabaseSync(root === ':memory:' ? root : join(root, 'studio.sqlite'));
db.exec(`
  PRAGMA foreign_keys = ON;
  PRAGMA journal_mode = WAL;
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY, email TEXT UNIQUE, name TEXT, salt TEXT, hash TEXT, admin INTEGER DEFAULT 0
  );
  CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY, owner TEXT REFERENCES users(id), expires INTEGER
  );
  CREATE TABLE IF NOT EXISTS events (
    id TEXT PRIMARY KEY, owner TEXT REFERENCES users(id), card TEXT, published INTEGER, updated INTEGER
  );
  CREATE TABLE IF NOT EXISTS publication_terms (
    version TEXT PRIMARY KEY, policy TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS publication_acceptances (
    id INTEGER PRIMARY KEY, event TEXT NOT NULL, owner TEXT NOT NULL,
    terms TEXT NOT NULL, card_sha256 TEXT NOT NULL, accepted INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS moderation (
    id INTEGER PRIMARY KEY, event TEXT NOT NULL, admin TEXT NOT NULL, blocked INTEGER NOT NULL,
    reason TEXT NOT NULL, created INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS moderation_event ON moderation(event,id);
  CREATE VIEW IF NOT EXISTS blocked_events AS
    SELECT event FROM moderation WHERE blocked=1 AND id IN (SELECT MAX(id) FROM moderation GROUP BY event);
  CREATE TABLE IF NOT EXISTS replies (
    id TEXT PRIMARY KEY, event TEXT REFERENCES events(id) ON DELETE CASCADE,
    name TEXT, attending INTEGER, plusOne INTEGER, note TEXT, created INTEGER
  );
  CREATE TABLE IF NOT EXISTS inbox (
    id TEXT PRIMARY KEY, owner TEXT, email TEXT, subject TEXT, message TEXT, status TEXT, updated INTEGER
  );
  CREATE TABLE IF NOT EXISTS messages (
    ticket TEXT REFERENCES inbox(id), author TEXT, message TEXT, created INTEGER
  );
  CREATE TABLE IF NOT EXISTS subscriptions (email TEXT PRIMARY KEY, created INTEGER);
`);

if (process.argv[2] === 'grant-admin') {
  const result = db.prepare('UPDATE users SET admin=1 WHERE email=?').run(process.argv[3]?.toLowerCase() || '');
  if (!result.changes) throw Error('Register this email locally first.');
  console.log('Studio access granted. Refresh the dashboard.');
}
