import { createHash, randomBytes } from 'node:crypto';
import { hash, verify } from '@node-rs/argon2';

// Argon2id, with the strength OWASP recommends. Slow on purpose.
const STRENGTH = { memoryCost: 19456, timeCost: 2, parallelism: 1 };
// The same letters can be stored in different ways on different devices.
const tidy = (password) => password.normalize('NFKC');

export const hashPassword = (password) => hash(tidy(password), STRENGTH);

// When nobody has this email we still do the same work, so the time taken gives nothing away.
const nobody = hashPassword(randomBytes(16).toString('hex'));
export async function passwordMatches(savedHash, password) {
  const matches = await verify(savedHash ?? (await nobody), tidy(password));
  return Boolean(savedHash) && matches;
}

// Session and email codes are long and random, so one fast hash is enough to store them safely.
export const newSecret = () => randomBytes(32).toString('base64url');
export const hashSecret = (secret) => createHash('sha256').update(secret).digest('hex');
