ALTER TABLE users ADD COLUMN pin_hash text; -- empty means there is no PIN
ALTER TABLE users ADD COLUMN pin_tries integer NOT NULL DEFAULT 0; -- wrong tries since the last right one
-- Only matters for people with a PIN. After this moment the device must unlock again.
ALTER TABLE sessions ADD COLUMN unlocked_until timestamptz;

-- Photo files of deleted accounts. Each name is removed from here once its file is gone.
CREATE TABLE files_to_delete (storage_key text PRIMARY KEY);
