-- Recaps of periods that ended before this day were already offered. People who join start with today.
ALTER TABLE users ADD COLUMN recaps_seen date NOT NULL DEFAULT CURRENT_DATE;
