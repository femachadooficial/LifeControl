// Gera o valor de APP_PASSWORD_HASH. Uso: npm run hash-senha (a senha é digitada sem aparecer na tela).
import { pbkdf2Sync, randomBytes } from 'node:crypto';

const ITER = 310000;
process.stdout.write('Nova senha (mín. 12 caracteres): ');
process.stdin.setRawMode?.(true);
let pw = '';
process.stdin.on('data', (buf) => {
  for (const ch of buf.toString('utf8')) {
    if (ch === '\u0003') process.exit(1);
    if (ch === '\r' || ch === '\n') return done();
    if (ch === '\u007f' || ch === '\b') pw = pw.slice(0, -1); else pw += ch;
  }
});
function done() {
  process.stdin.setRawMode?.(false);
  process.stdout.write('\n');
  if (pw.length < 12) { console.error('Senha curta demais.'); process.exit(1); }
  const salt = randomBytes(16);
  const hash = pbkdf2Sync(pw, salt, ITER, 32, 'sha256');
  console.log('\nCadastre na Vercel como APP_PASSWORD_HASH (marque "Sensitive"):\n');
  console.log(`pbkdf2$${ITER}$${salt.toString('base64')}$${hash.toString('base64')}`);
  process.exit(0);
}
