BEGIN;
CREATE SCHEMA IF NOT EXISTS lead_guard;
CREATE TABLE IF NOT EXISTS lead_guard.attempt (
  session_key text NOT NULL,
  request_id uuid NOT NULL,
  fingerprint text NOT NULL,
  started_at timestamptz NOT NULL DEFAULT now(),
  retry_at timestamptz NOT NULL DEFAULT now() + interval '25 seconds',
  owner uuid NOT NULL,
  accepted boolean NOT NULL DEFAULT false,
  PRIMARY KEY (session_key, request_id)
);
CREATE INDEX IF NOT EXISTS attempt_age ON lead_guard.attempt (started_at);
COMMIT;
