-- Photo files, for hosting that has no lasting disk. Used only when PHOTOS_IN is "database".
CREATE TABLE photo_files (storage_key text PRIMARY KEY, bytes bytea NOT NULL);
ALTER TABLE photo_files ALTER COLUMN bytes SET STORAGE EXTERNAL; -- WebP is already packed, so don't pack it again
