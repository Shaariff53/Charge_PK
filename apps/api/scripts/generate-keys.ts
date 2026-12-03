/**
 * Prints fresh secrets for a .env file: an Ed25519 JWT signing key, its key id, and the OTP HMAC secret.
 *
 *   npm run keys:generate -w @charge-pk/api
 *
 * Output goes to your terminal only. Paste it into the environment's secret store
 * (or a local .env for development). Never commit it. Use different keys per environment.
 */
import { generateKeyPairSync, randomBytes } from 'node:crypto';

const { privateKey } = generateKeyPairSync('ed25519');
const pem = privateKey.export({ type: 'pkcs8', format: 'pem' }).toString();
const date = new Date().toISOString().slice(0, 10).replaceAll('-', '');

console.log(`JWT_PRIVATE_KEY=${Buffer.from(pem).toString('base64')}`);
console.log(`JWT_KEY_ID=k${date}-${randomBytes(3).toString('hex')}`);
console.log(`OTP_HMAC_SECRET=${randomBytes(48).toString('base64url')}`);
console.log(`DATA_ENCRYPTION_KEY=${randomBytes(32).toString('base64')}`);
