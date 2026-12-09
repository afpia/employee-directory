import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';

const scryptSettings = {
  N: 32768,
  r: 8,
  p: 3,
  maxmem: 64 * 1024 * 1024,
};

const keyLength = 64;
const hashPrefix = 'scrypt$32768$8$3';

export const fallbackPasswordHash = `${hashPrefix}$${'0'.repeat(32)}$${'0'.repeat(128)}`;

function derivePasswordKey(password: string, salt: string): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, keyLength, scryptSettings, (error, key) => {
      if (error) {
        reject(error);
        return;
      }

      resolve(key);
    });
  });
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString('hex');
  const key = await derivePasswordKey(password, salt);

  return `${hashPrefix}$${salt}$${key.toString('hex')}`;
}

export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  const [algorithm, cost, blockSize, parallelism, salt, digest] = storedHash.split('$');
  const hasSupportedSettings =
    algorithm === 'scrypt' && cost === '32768' && blockSize === '8' && parallelism === '3';

  if (!hasSupportedSettings || !salt || !digest) {
    return false;
  }

  const expectedKey = Buffer.from(digest, 'hex');
  const actualKey = await derivePasswordKey(password, salt);

  return expectedKey.length === actualKey.length && timingSafeEqual(actualKey, expectedKey);
}
