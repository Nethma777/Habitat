CREATE TABLE journals (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id integer NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  name text NOT NULL,
  year integer NOT NULL,
  cover text NOT NULL,
  theme text NOT NULL,
  is_archived boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX journals_user_id ON journals (user_id);

CREATE TABLE pages (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  journal_id integer NOT NULL REFERENCES journals (id) ON DELETE CASCADE,
  page_type text NOT NULL,
  title text NOT NULL,
  month integer CHECK (month BETWEEN 1 AND 12), -- empty means the general section
  position integer NOT NULL,
  content jsonb NOT NULL, -- style, sections and decorations, always saved together
  version integer NOT NULL DEFAULT 1,
  removed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX pages_journal_id ON pages (journal_id);
