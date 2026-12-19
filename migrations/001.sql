CREATE TABLE IF NOT EXISTS jobs (
 url text PRIMARY KEY, title text NOT NULL, raw jsonb NOT NULL,
 published timestamptz, first_seen timestamptz DEFAULT now(), last_seen timestamptz DEFAULT now(),
 missed integer DEFAULT 0, closed timestamptz
);
CREATE TABLE IF NOT EXISTS events (
 id bigserial PRIMARY KEY, url text REFERENCES jobs, kind text NOT NULL,
 observed timestamptz DEFAULT now(), snapshot jsonb NOT NULL
);
CREATE TABLE IF NOT EXISTS runs (
 id bigserial PRIMARY KEY, finished timestamptz DEFAULT clock_timestamp(), status text NOT NULL,
 requests integer NOT NULL, listings integer
);
