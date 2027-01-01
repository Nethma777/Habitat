-- These belong to the person, not to a page, so a page can be removed without losing history.
CREATE TABLE habits (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id integer NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  name text NOT NULL,
  color text NOT NULL,
  type text NOT NULL CHECK (type IN ('check', 'amount')),
  unit text, -- 'minutes' is shown as hours and minutes
  direction text CHECK (direction IN ('up', 'down')),
  target_value integer CHECK (target_value >= 0),
  suggestions_on boolean NOT NULL DEFAULT true,
  start_date date NOT NULL,
  archived_on date,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((type = 'amount') = (direction IS NOT NULL))
);
CREATE INDEX habits_user_id ON habits (user_id);

CREATE TABLE entries (
  habit_id integer NOT NULL REFERENCES habits (id) ON DELETE CASCADE,
  entry_date date NOT NULL,
  value integer NOT NULL CHECK (value >= 0),
  note text NOT NULL DEFAULT '',
  PRIMARY KEY (habit_id, entry_date) -- one entry for each habit and day
);

CREATE TABLE moods (
  user_id integer NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  mood_date date NOT NULL,
  mood text NOT NULL CHECK (mood IN ('great', 'good', 'okay', 'hard')),
  note text NOT NULL DEFAULT '',
  PRIMARY KEY (user_id, mood_date) -- one mood for each day
);

CREATE TABLE goals (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id integer NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  habit_id integer REFERENCES habits (id) ON DELETE SET NULL,
  title text NOT NULL,
  category text NOT NULL,
  period text NOT NULL CHECK (period IN ('week', 'month', 'year')),
  start_date date NOT NULL,
  end_date date NOT NULL CHECK (end_date > start_date),
  target_days integer CHECK (target_days > 0),
  completed_at timestamptz, -- only for goals ticked by hand
  carried_from integer UNIQUE REFERENCES goals (id) ON DELETE SET NULL, -- a goal is brought along once
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX goals_user_id ON goals (user_id, end_date);
CREATE INDEX goals_habit_id ON goals (habit_id);
