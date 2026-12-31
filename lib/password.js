const crypto = require('crypto'), { promisify } = require('util');
const scrypt = promisify(crypto.scrypt);
const clean = p => typeof p === 'string' ? p.normalize('NFKC') : '';
const key = (p, salt) => scrypt(clean(p), salt, 32, { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 });
// Only a salted, slow hash is stored, never the password
const lock = async p => { const salt = crypto.randomBytes(16); return `${salt.toString('base64url')}.${(await key(p, salt)).toString('base64url')}`; };
const EMPTY = `${'A'.repeat(22)}.${'A'.repeat(43)}`;
// Does the same work when there is no password, so the time taken does not tell who has an account
async function fits(p, stored) {
  const [salt, want] = (stored || EMPTY).split('.').map(x => Buffer.from(x, 'base64url')), got = await key(String(p).slice(0, 200), salt);
  return crypto.timingSafeEqual(got, want) && !!stored;
}
const EASY = ['password', '12345678', '123456789', '1234567890', 'qwertyuiop', 'qwerty123', '11111111', '00000000', 'password1', 'password123', 'iloveyou', 'abcd1234', 'abc12345', 'scholarship'];
function problem(p, email) {
  const t = clean(p), low = t.toLowerCase();
  if (t.length < 8) return 'Use at least 8 characters.';
  if (t.length > 200) return 'Use fewer than 200 characters.';
  if (EASY.includes(low) || low === email || low === email.split('@')[0] || new Set(low).size < 3) return 'That password is too easy to guess. Try three or four random words.';
  return null;
}
module.exports = { lock, fits, problem };
