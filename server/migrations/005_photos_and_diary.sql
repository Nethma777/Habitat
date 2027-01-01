CREATE TABLE photos (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id integer NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  storage_key text NOT NULL UNIQUE, -- the name of its file, which says nothing about the person
  bytes integer NOT NULL,
  width integer NOT NULL,
  height integer NOT NULL,
  unused_since timestamptz, -- set while no page shows the photo
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX photos_user_id ON photos (user_id);

ALTER TABLE pages ADD COLUMN page_date date; -- the day a diary page is about
CREATE INDEX pages_page_date ON pages (page_date);

-- Until now, "Write about today" made a notes page named after the day, like "4 June". Those become diary pages.
UPDATE pages SET page_type = 'diary', page_date = make_date(journals.year, pages.month, split_part(title, ' ', 1)::int)
FROM journals
WHERE journals.id = pages.journal_id AND page_type = 'blank' AND pages.month IS NOT NULL
  AND journals.year = extract(year FROM pages.created_at)
  AND title ~ '^[1-9][0-9]? [A-Z][a-z]+$'
  AND split_part(title, ' ', 2) = trim(to_char(make_date(2000, pages.month, 1), 'Month'))
  AND split_part(title, ' ', 1)::int <= extract(day FROM make_date(journals.year, pages.month, 1) + interval '1 month - 1 day');
