// The lock: this device's own fingerprint, face or screen lock check, asked for through the browser (WebAuthn). No server is
// involved, and the app never sees the finger, only the device's yes or no. It covers the app. It doesn't scramble what is stored.
// A spare PIN gets in too, because a device forgets its key if, for instance, its screen lock is taken off.
const rand = n => crypto.getRandomValues(new Uint8Array(n));
const toText = b => btoa(String.fromCharCode(...new Uint8Array(b))), fromText = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const checked = data => (new Uint8Array(data)[32] & 4) !== 0;   // the device says it checked who this is, not only that somebody was there
const TRIES = 5;

async function stir(pin, salt) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits']);
  return toText(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 300000 }, key, 256));
}

export const goodPin = pin => /^\d{6,12}$/.test(pin);
export const canLock = async () => { try { return !!await globalThis.PublicKeyCredential?.isUserVerifyingPlatformAuthenticatorAvailable(); } catch { return false; } };

export class Lock {
  #memo; #asking = null;
  constructor(memo) { this.#memo = memo; }
  get #kept() { try { return JSON.parse(this.#memo('lock')); } catch { return null; } }
  get on() { return !!this.#kept?.id; }

  /** Turn it on. The browser shows the device's own check, and throws if that is cancelled. */
  async set(pin) {
    const salt = rand(16), hash = await stir(pin, salt);
    const c = await navigator.credentials.create({ publicKey: {
      challenge: rand(32), rp: { name: 'Pocket Notes' }, user: { id: rand(16), name: 'Pocket Notes lock', displayName: 'Pocket Notes lock' },
      pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
      authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'discouraged' }, timeout: 60e3
    } });
    if (c.response.getAuthenticatorData && !checked(c.response.getAuthenticatorData())) throw new Error('This device didn’t check who you are');
    this.#memo('lock', JSON.stringify({ id: toText(c.rawId), salt: toText(salt), hash })); this.#memo('lock-tries', null);
    if (!this.on) throw new Error('The lock couldn’t be stored');
  }
  clear() { this.#memo('lock', null); this.#memo('lock-tries', null); }

  /** Ask for the fingerprint. True if the device is satisfied, false if it isn't or the person cancelled. */
  ask() {
    return this.#asking ||= (async () => {
      try {
        const c = await navigator.credentials.get({ publicKey: { challenge: rand(32), allowCredentials: [{ type: 'public-key', id: fromText(this.#kept.id), transports: ['internal'] }], userVerification: 'required', timeout: 60e3 } });
        return !!c && checked(c.response.authenticatorData);
      } catch (e) { if (e.name !== 'NotAllowedError') { globalThis.pfFault?.note(e); console.error(e); } return false; }
      finally { this.#asking = null; }
    })();
  }

  /** How long until another PIN may be tried, in ms. After five wrong ones it is half a minute, then twice as long each time, up to an hour. */
  get wait() { const t = this.#tries; return t.n < TRIES ? 0 : Math.max(0, t.at + Math.min(30e3 * 2 ** (t.n - TRIES), 36e5) - Date.now()); }
  get #tries() { try { return JSON.parse(this.#memo('lock-tries')) || { n: 0 }; } catch { return { n: 0 }; } }
  async pin(text) {
    const k = this.#kept; if (!k || this.wait) return false;
    this.#memo('lock-tries', JSON.stringify({ n: this.#tries.n + 1, at: Date.now() }));   // counted first, so closing the app doesn't win a free go
    if (await stir(text, fromText(k.salt)) !== k.hash) return false;
    this.#memo('lock-tries', null); return true;
  }
}
