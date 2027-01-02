-- Counts of tries, such as wrong passwords, for hosting where many short-lived servers share the work.
-- The key is scrambled, so the list does not say who tried. Old counts are cleared every hour.
CREATE TABLE request_limits (
  key text PRIMARY KEY,
  hits integer NOT NULL,
  ends_at timestamptz NOT NULL
);
