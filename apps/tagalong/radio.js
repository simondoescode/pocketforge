// The phone's NFC reader, and the steps for writing one tag.
import { fromChrome, toChrome, asWritten, encode, same, isBlank } from './ndef.js';

const WHY = { NotAllowedError: 'blocked', NotSupportedError: 'none', NotReadableError: 'switched-off' };

// Listens for as long as the app is open, which also stops Android opening tags by itself.
// `state` is unsupported, off, starting, on, blocked, none or switched-off.
export class Radio {
  constructor({ onTag, onUnreadable, onState }) {
    Object.assign(this, { onTag, onUnreadable, onState });
    this.state = 'NDEFReader' in window ? 'off' : 'unsupported';
  }

  // The first time has to come from a tap, because Chrome asks for permission.
  async startIfAllowed() {
    if (this.state === 'unsupported') return;
    try { if ((await navigator.permissions.query({ name: 'nfc' })).state === 'granted') await this.start(); } catch (e) {}
  }

  // Starting again reads the tag again if it is still being held to the phone.
  async start() {
    if (this.state === 'unsupported') return;
    this.stop?.abort();
    const stop = this.stop = new AbortController(), reader = new NDEFReader();
    reader.onreading = e => { if (!stop.signal.aborted) this.onTag({ serial: e.serialNumber || '', records: fromChrome(e.message) }); };
    reader.onreadingerror = () => { if (!stop.signal.aborted) this.onUnreadable(); };
    if (this.state !== 'on') this.set('starting');
    try {
      await reader.scan({ signal: stop.signal });
      if (!stop.signal.aborted) this.set('on');
    } catch (e) {
      if (!stop.signal.aborted) this.set(WHY[e.name] || 'off');
    }
  }

  set(state) { if (state !== this.state) { this.state = state; this.onState(state); } }

  get canLock() { return 'NDEFReader' in window && 'makeReadOnly' in NDEFReader.prototype; }
  lock(signal) { return new NDEFReader().makeReadOnly({ signal }); }
  write(records, signal) { return new NDEFReader().write(toChrome(records), { signal, overwrite: true }); }
}

const HELD = 1200;   // How long a write may wait for a tag that has just been read.

// Writes `records` to one tag. Every tag is read first, so the original and tags with something on them are never
// written over by accident. `step` is waiting, original, already, occupied, writing, done, unreadable or failed.
export class Job {
  constructor({ radio, records, original, onStep }) {
    Object.assign(this, { radio, records, original, onStep, step: 'waiting', why: '', checked: false, target: null, agreed: null });
    this.goal = encode(records.map(asWritten));
    this.end = new AbortController();
  }

  go(step, why = '') { this.step = step; this.why = why; if (!this.end.signal.aborted) this.onStep(this); }
  matches(tag) { return isBlank(this.records) ? isBlank(tag.records) : same(encode(tag.records.map(asWritten)), this.goal); }
  // Some tags give no serial number, or a new one each time. Then what's on it has to do.
  static alike(a, b) { return !!a && !!b && (a.serial && b.serial ? a.serial === b.serial : same(encode(a.records), encode(b.records))); }

  tag(tag) {
    if (this.step === 'writing') return;
    if (this.step === 'done') return this.check(tag);
    if (this.original && Job.alike(tag, this.original)) return this.go('original');
    this.target = tag;
    if (this.matches(tag)) return this.go('already');
    if (!isBlank(tag.records) && !Job.alike(tag, this.agreed)) return this.go('occupied');
    this.write(HELD);
  }

  unreadable() { if (this.step !== 'writing' && this.step !== 'done') this.go('unreadable'); }

  // They said yes to replacing what's on this one tag.
  replace() { this.agreed = this.target; this.go('waiting', 'agreed'); this.radio.start(); }

  // For a tag that can't be read first, for example after a write that was cut off.
  anyway() { this.target = null; this.write(0); }

  async write(wait) {
    this.go('writing', wait ? '' : 'hold');
    const stop = new AbortController(), quit = () => stop.abort();
    this.end.signal.addEventListener('abort', quit);
    const timer = wait && setTimeout(quit, wait);
    try {
      await this.radio.write(this.records, stop.signal);
      this.checked = false;
      this.wroteAt = Date.now();
      this.go('done');
      this.radio.start();
    } catch (e) {
      // A cut-off write can leave anything on the tag, so don't ask about replacing that.
      this.agreed = this.target;
      const lost = e.name === 'AbortError' || /lost/i.test(e.message);
      this.go('failed', lost ? 'moved' : e.name === 'NotSupportedError' ? 'kind' : e.name === 'NetworkError' ? 'refused' : 'chrome');
    } finally {
      clearTimeout(timer);
      this.end.signal.removeEventListener('abort', quit);
    }
  }

  check(tag) {
    if (this.checked || (this.target?.serial && tag.serial !== this.target.serial)) return;
    if (this.matches(tag)) { this.checked = true; this.target = tag; return this.go('done'); }
    // Straight after formatting a new tag, Android still reports it as empty.
    if (isBlank(tag.records) && Date.now() - this.wroteAt < 2000) return;
    this.agreed = tag;
    this.go('failed', 'different');
  }

  again() { this.target = this.agreed = null; this.checked = false; this.go('waiting'); }
  close() { this.end.abort(); }
}

// Locks one tag for good. Only the very tag that was read, still holding the same thing, is ever locked.
// `step` is warn, sure, waiting, locking, locked, other, changed, unreadable or failed.
export class LockJob {
  constructor({ radio, tag, onStep }) {
    Object.assign(this, { radio, target: tag, onStep, step: 'warn', why: '' });
    this.end = new AbortController();
  }

  go(step, why = '') { this.step = step; this.why = why; if (!this.end.signal.aborted) this.onStep(this); }

  // Said yes to both warnings. Starting the reader again picks the tag up if it is still being held there.
  sure() { this.go('waiting'); this.radio.start(); }

  tag(tag) {
    if (['warn', 'sure', 'locking', 'locked'].includes(this.step)) return;
    if (tag.serial !== this.target.serial) return this.go('other');
    if (!same(encode(tag.records), encode(this.target.records))) return this.go(tag.serial ? 'changed' : 'other');
    this.lock();
  }

  unreadable() { if (['waiting', 'other', 'changed', 'failed'].includes(this.step)) this.go('unreadable'); }

  async lock() {
    this.go('locking');
    // A lock left waiting would take the next tag that came along, so give up long before tags could be swapped.
    // One that has already begun still finishes, and Chrome then reports it as done.
    const stop = new AbortController(), quit = () => stop.abort(), timer = setTimeout(quit, 400);
    this.end.signal.addEventListener('abort', quit);
    try { await this.radio.lock(stop.signal); this.go('locked'); }
    catch (e) { this.go('failed', e.name === 'NotSupportedError' ? 'cannot' : e.name === 'AbortError' ? 'moved' : 'unsure'); }
    finally { clearTimeout(timer); this.end.signal.removeEventListener('abort', quit); }
  }

  close() { this.end.abort(); }
}
