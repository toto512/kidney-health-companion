// Fails a production web export if EXPO_PUBLIC_TURNSTILE_SITEKEY is a Cloudflare test key (no bot protection).
// Reads the shell first, then the .env files Expo loads for production, in Expo's order.
import { existsSync, readFileSync } from 'node:fs';

const TEST_KEY = /^[123]x0{20}[A-Z]{2}$/;
const NAME = 'EXPO_PUBLIC_TURNSTILE_SITEKEY';

function fromFile(path) {
  if (!existsSync(path)) return undefined;
  for (const line of readFileSync(path, 'utf8').split(/\r?\n/)) {
    const m = line.match(new RegExp(`^\\s*${NAME}\\s*=\\s*(.*?)\\s*$`));
    if (m) return m[1].replace(/^["']|["']$/g, '');
  }
  return undefined;
}

let key = process.env[NAME];
let where = 'the shell environment';
if (key === undefined) {
  for (const f of ['.env.production.local', '.env.local', '.env.production', '.env']) {
    const v = fromFile(f);
    if (v !== undefined) { key = v; where = f; break; }
  }
}
if (key && TEST_KEY.test(key)) {
  console.error(`Refusing to export: ${NAME} in ${where} is a Cloudflare test key. Use the real site key for production.`);
  process.exit(1);
}
