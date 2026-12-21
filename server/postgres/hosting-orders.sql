-- Confirmed orders only. Preserve the order reference after invitation removal.
CREATE TABLE studio.hosting_orders (
  order_id text PRIMARY KEY,
  event_id text NOT NULL UNIQUE,
  owner text NOT NULL,
  created bigint NOT NULL CHECK (created > 0),
  snapshot text NOT NULL
);
CREATE INDEX hosting_by_owner ON studio.hosting_orders(owner,created);

-- These tables are private to the fulfillment worker.
CREATE TABLE studio.purchase_reservations (
  attempt text PRIMARY KEY,
  payment text NOT NULL UNIQUE,
  event_id text NOT NULL,
  revision integer NOT NULL CHECK (revision>=0),
  owner text NOT NULL,
  amount bigint NOT NULL CHECK (amount>0),
  created bigint NOT NULL,
  expires bigint NOT NULL CHECK (expires>created),
  terms text NOT NULL
);
CREATE INDEX reservation_event ON studio.purchase_reservations(event_id,revision,expires);
CREATE TABLE studio.purchase_receipts (
  attempt text PRIMARY KEY REFERENCES studio.purchase_reservations(attempt),
  captured bigint NOT NULL,
  order_id text NOT NULL,
  revision integer NOT NULL CHECK (revision>=0),
  UNIQUE(order_id,revision)
);

CREATE TABLE studio.hosting_changes (
  reference text PRIMARY KEY,
  order_id text NOT NULL REFERENCES studio.hosting_orders(order_id),
  revision integer NOT NULL CHECK (revision > 0),
  kind text NOT NULL CHECK (kind IN ('extend','lifetime','revoke','prepare')),
  months integer NOT NULL CHECK (months BETWEEN 0 AND 99999),
  prepare_until bigint,
  created bigint NOT NULL CHECK (created > 0),
  UNIQUE(order_id,revision),
  CHECK ((kind='extend' AND months>0) OR (kind<>'extend' AND months=0)),
  CHECK ((kind='prepare' AND prepare_until IS NOT NULL AND prepare_until>created)
    OR (kind<>'prepare' AND prepare_until IS NULL))
);
