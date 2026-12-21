import { createHash } from 'node:crypto';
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
  CREATE TABLE IF NOT EXISTS favorites (
    owner TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, design TEXT NOT NULL,
    PRIMARY KEY(owner,design)
  );
CREATE TABLE IF NOT EXISTS simulated_checkouts (
  owner TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  attempt TEXT NOT NULL, snapshot TEXT NOT NULL,
  outcome TEXT NOT NULL CHECK (outcome IN ('success','declined','cancelled')),
  order_id TEXT UNIQUE, event_id TEXT UNIQUE, created INTEGER NOT NULL,
  PRIMARY KEY(owner,attempt),
  CHECK ((outcome='success' AND order_id IS NOT NULL AND event_id IS NOT NULL)
    OR (outcome<>'success' AND order_id IS NULL AND event_id IS NULL))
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
  CREATE TABLE IF NOT EXISTS releases (
    event TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    revision INTEGER PRIMARY KEY AUTOINCREMENT, card TEXT NOT NULL, confirmed INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS releases_latest ON releases(event,revision DESC);
  CREATE TABLE IF NOT EXISTS publication_queue (
  event TEXT PRIMARY KEY REFERENCES events(id) ON DELETE CASCADE,
  card TEXT NOT NULL, digest TEXT NOT NULL, due BIGINT NOT NULL, zone TEXT NOT NULL,
  terms TEXT NOT NULL REFERENCES publication_terms(version), accepted BIGINT NOT NULL,
  failed INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS publication_due ON publication_queue(failed,due);
  CREATE TABLE IF NOT EXISTS live_cards (
    event TEXT PRIMARY KEY REFERENCES events(id) ON DELETE CASCADE, card TEXT NOT NULL
  );
  CREATE VIEW IF NOT EXISTS guest_cards AS
    SELECT e.id, COALESCE(l.card,e.card) AS card,
      (SELECT a.card_sha256 FROM publication_acceptances a
       WHERE a.event=e.id AND a.owner=e.owner ORDER BY a.id DESC LIMIT 1) AS accepted_hash
    FROM events e LEFT JOIN live_cards l ON l.event=e.id
    WHERE e.published=1 AND NOT EXISTS (SELECT 1 FROM blocked_events b WHERE b.event=e.id);
  CREATE TABLE IF NOT EXISTS replies (
    id TEXT PRIMARY KEY, event TEXT REFERENCES events(id) ON DELETE CASCADE,
    name TEXT, attending INTEGER, plusOne INTEGER, note TEXT, created INTEGER
  );

CREATE TABLE IF NOT EXISTS guest_rules (
  event TEXT PRIMARY KEY REFERENCES events(id) ON DELETE CASCADE,
  deadline BIGINT, restricted INTEGER NOT NULL, photos INTEGER NOT NULL, updated BIGINT NOT NULL
);
CREATE TABLE IF NOT EXISTS guest_list (
  id TEXT PRIMARY KEY, event TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  name TEXT NOT NULL, token TEXT UNIQUE NOT NULL
);
CREATE INDEX IF NOT EXISTS guest_list_event ON guest_list(event);
CREATE TABLE IF NOT EXISTS guest_photos (
  reply TEXT PRIMARY KEY REFERENCES replies(id) ON DELETE CASCADE,
  image TEXT NOT NULL, accepted BIGINT NOT NULL, approved BIGINT
);
  CREATE TABLE IF NOT EXISTS inbox (
    id TEXT PRIMARY KEY, owner TEXT, email TEXT, subject TEXT, message TEXT, status TEXT, updated INTEGER
  );

CREATE TABLE IF NOT EXISTS order_activity (
  order_id TEXT NOT NULL REFERENCES simulated_checkouts(order_id) ON DELETE CASCADE,
  revision INTEGER NOT NULL, kind TEXT NOT NULL CHECK(kind IN ('extend','lifetime','premium','exclusive','support')),
  months BIGINT NOT NULL, ticket TEXT UNIQUE REFERENCES inbox(id), created BIGINT NOT NULL,
  PRIMARY KEY(order_id,revision)
);

CREATE TABLE IF NOT EXISTS review_cases (
  id TEXT PRIMARY KEY, event TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK(kind IN ('lift','correction')), stamp TEXT NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('requested','pending','approved','rejected','withdrawn')),
  proposer TEXT, reviewer TEXT, reason TEXT NOT NULL, created BIGINT NOT NULL,
  CHECK(reviewer IS NULL OR proposer IS NULL OR reviewer<>proposer)
);
CREATE INDEX IF NOT EXISTS review_target ON review_cases(event,kind,stamp);
CREATE TABLE IF NOT EXISTS exclusive_steps (
  ticket TEXT NOT NULL REFERENCES inbox(id), revision INTEGER NOT NULL,
  actor TEXT NOT NULL REFERENCES users(id), action TEXT NOT NULL, note TEXT NOT NULL,
  order_id TEXT, created BIGINT NOT NULL, PRIMARY KEY(ticket,revision)
);
CREATE TABLE IF NOT EXISTS publication_retries (
  event TEXT PRIMARY KEY REFERENCES publication_queue(event) ON DELETE CASCADE,
  attempts INTEGER NOT NULL, retry_at BIGINT NOT NULL
);
CREATE TABLE IF NOT EXISTS notifications (
  id TEXT PRIMARY KEY, owner TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind TEXT NOT NULL, target TEXT, created BIGINT NOT NULL, seen INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS notification_owner ON notifications(owner,seen,created DESC);
CREATE TABLE IF NOT EXISTS referral_codes (
  owner TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, code TEXT NOT NULL UNIQUE
);
CREATE TABLE IF NOT EXISTS referrals (
  invited TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  referrer TEXT NOT NULL REFERENCES referral_codes(owner) ON DELETE CASCADE,
  created BIGINT NOT NULL, confirmed BIGINT, order_id TEXT UNIQUE REFERENCES simulated_checkouts(order_id),
  CHECK (invited<>referrer), CHECK ((confirmed IS NULL)=(order_id IS NULL))
);
CREATE INDEX IF NOT EXISTS referrals_shared ON referrals(referrer,created);
CREATE TABLE IF NOT EXISTS invitation_views (
  event TEXT PRIMARY KEY REFERENCES events(id) ON DELETE CASCADE,
  enabled INTEGER NOT NULL CHECK (enabled IN (0,1)), total BIGINT NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS refund_steps (
  order_id TEXT NOT NULL REFERENCES simulated_checkouts(order_id) ON DELETE CASCADE,
  revision INTEGER NOT NULL, actor TEXT NOT NULL, action TEXT NOT NULL,
  reason TEXT NOT NULL, created BIGINT NOT NULL, PRIMARY KEY(order_id,revision)
);
CREATE TABLE IF NOT EXISTS pricing_history (
  revision INTEGER PRIMARY KEY, actor TEXT NOT NULL, action TEXT NOT NULL,
  active TEXT, proposal TEXT, reason TEXT NOT NULL, created INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS order_pricing (
  order_id TEXT PRIMARY KEY REFERENCES simulated_checkouts(order_id) ON DELETE CASCADE,
  revision INTEGER NOT NULL REFERENCES pricing_history(revision)
);
CREATE TABLE IF NOT EXISTS studio_audit (
  id TEXT PRIMARY KEY, actor TEXT NOT NULL, target TEXT NOT NULL,
  request_id TEXT, action TEXT NOT NULL, result TEXT NOT NULL, reason TEXT NOT NULL, created BIGINT NOT NULL
);
CREATE INDEX IF NOT EXISTS audit_time ON studio_audit(created);
  CREATE TABLE IF NOT EXISTS messages (
    ticket TEXT REFERENCES inbox(id), author TEXT, message TEXT, created INTEGER
  );
  CREATE TABLE IF NOT EXISTS subscriptions (email TEXT PRIMARY KEY, created INTEGER);
`);

// Seed history only from a live snapshot with its matching prior rights confirmation.
const legacy=db.prepare(`SELECT g.*,a.accepted FROM guest_cards g
  JOIN publication_acceptances a ON a.id=(SELECT MAX(id) FROM publication_acceptances WHERE event=g.id)
  WHERE NOT EXISTS(SELECT 1 FROM releases WHERE event=g.id)`).all();
for (const row of legacy) {
  if (createHash('sha256').update(row.card).digest('hex')===row.accepted_hash)
    db.prepare('INSERT INTO releases(event,card,confirmed) VALUES(?,?,?)').run(row.id,row.card,row.accepted);
}

if (['grant-admin','enable-totp'].includes(process.argv[2])) {
  const { provision, factor } = await import('./local-auth.mjs');
  const user = db.prepare('SELECT id FROM users WHERE email=?').get(process.argv[3]?.trim().toLowerCase() || '');
  if (!user) throw Error('Register this email locally first.');
  if (!factor(user)) {
    const secret = provision(user.id);
    console.log('Private one-time setup key. Enter it in your authenticator (SHA1, 6 digits, 30 seconds):',secret);
  }
  db.exec('BEGIN IMMEDIATE');
  if (process.argv[2] === 'grant-admin') db.prepare('UPDATE users SET admin=1 WHERE id=?').run(user.id);
  db.prepare('DELETE FROM sessions WHERE owner=?').run(user.id);
  db.exec('COMMIT');
  console.log('Authenticator required. Sign in again.');
}
