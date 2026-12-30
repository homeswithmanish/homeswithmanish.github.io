CREATE TABLE receipts (
  id TEXT PRIMARY KEY NOT NULL,
  payload TEXT NOT NULL CHECK(json_valid(payload)),
  created INTEGER NOT NULL
);
CREATE TABLE subscriptions (
  email TEXT PRIMARY KEY NOT NULL COLLATE NOCASE,
  receipt TEXT UNIQUE NOT NULL REFERENCES receipts(id),
  status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','suppressed'))
);
CREATE TABLE deliveries (
  id TEXT NOT NULL REFERENCES receipts(id),
  sink TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  due INTEGER NOT NULL,
  done INTEGER,
  PRIMARY KEY(id,sink)
);
CREATE INDEX pending ON deliveries(due) WHERE done IS NULL;

-- One statement commits the receipt, any new membership and its work together.
CREATE TRIGGER capture AFTER INSERT ON receipts BEGIN
  INSERT INTO subscriptions(email,receipt)
    SELECT json_extract(NEW.payload,'$.email'), NEW.id
    WHERE json_extract(NEW.payload,'$.source')='newsletter'
    ON CONFLICT(email) DO NOTHING;
  INSERT INTO deliveries(id,sink,due)
    SELECT NEW.id,value,NEW.created FROM json_each('["sheet","email","telegram"]')
    WHERE json_extract(NEW.payload,'$.source')!='newsletter'
       OR EXISTS(SELECT 1 FROM subscriptions WHERE receipt=NEW.id);
END;
