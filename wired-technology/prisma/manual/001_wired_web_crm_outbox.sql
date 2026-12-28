-- Apply only after review in the WTC-WEB PostgreSQL database; never in CRM as a separate CRM.
CREATE TABLE IF NOT EXISTS public.wired_web_crm_outbox (
  event_id text PRIMARY KEY CHECK (event_id ~ '^[a-f0-9]{64}$'),
  event_type text NOT NULL CHECK (event_type IN ('lead.upsert', 'order.upsert', 'order.attribution.withdrawn')),
  aggregate_id text NOT NULL,
  revision integer NOT NULL CHECK (revision > 0),
  payload jsonb NOT NULL CHECK (jsonb_typeof(payload) = 'object'),
  payload_hash text NOT NULL CHECK (payload_hash ~ '^[a-f0-9]{64}$'),
  state text NOT NULL DEFAULT 'pending' CHECK (state IN ('pending','processing','sent','dead')),
  attempts integer NOT NULL DEFAULT 0 CHECK (attempts >= 0),
  max_attempts integer NOT NULL DEFAULT 8 CHECK (max_attempts BETWEEN 1 AND 20),
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  available_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  lease_token uuid,
  lease_until timestamptz,
  delivered_at timestamptz,
  last_error_code text,
  UNIQUE (event_type, aggregate_id, revision),
  CHECK (attempts <= max_attempts),
  CHECK ((state = 'processing') = (lease_token IS NOT NULL AND lease_until IS NOT NULL)),
  CHECK ((lease_token IS NULL) = (lease_until IS NULL)),
  CHECK ((state = 'sent') = (delivered_at IS NOT NULL))
);
CREATE INDEX IF NOT EXISTS wired_web_crm_outbox_pending_idx
  ON public.wired_web_crm_outbox (available_at, event_id) WHERE state = 'pending';
CREATE INDEX IF NOT EXISTS wired_web_crm_outbox_lease_idx
  ON public.wired_web_crm_outbox (lease_until, event_id) WHERE state = 'processing';
CREATE INDEX IF NOT EXISTS wired_web_crm_outbox_dead_idx
  ON public.wired_web_crm_outbox (created_at, event_id) WHERE state = 'dead';
