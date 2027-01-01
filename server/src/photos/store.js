import { randomUUID } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

// Keeps photo files in a private folder. Only the server can read it, so there is no web address to guess.
// Online, a storage service can take its place by offering the same three actions.
export function createPhotoStore(folder) {
  mkdirSync(folder, { recursive: true });
  const at = (key) => join(folder, key);
  return {
    folder,
    async put(bytes) {
      const key = `${randomUUID()}.webp`;
      await writeFile(at(key), bytes, { flag: 'wx' });
      return key;
    },
    get: (key) => readFile(at(key)),
    remove: (key) => rm(at(key), { force: true }), // already gone is fine
  };
}
