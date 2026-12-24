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

// Writes to one tag. `make(tag)` gives the records for it, which can depend on its serial number.
// Every tag is read first, so the original and tags with something on them are never
// written over by accident. `step` is waiting, original, already, occupied, noserial, writing, done, unreadable or failed.
// `onReplace` hears about contents just before they are written over, and `onDone` about each tag written.
export class Job {
  constructor({ radio, make, original, overwrite, needsSerial, onStep, onReplace, onDone }) {
    Object.assign(this, { radio, make, original, overwrite, needsSerial, onStep, onReplace, onDone, step: 'waiting', why: '', checked: false, target: null, agreed: null });
    this.end = new AbortController();
    this.load(null);
  }

  load(tag) { this.records = this.make(tag); this.goal = encode(this.records.map(asWritten)); }
  go(step, why = '') { this.step = step; this.why = why; if (!this.end.signal.aborted) this.onStep(this); }
  matches(tag) { return isBlank(this.records) ? isBlank(tag.records) : same(encode(tag.records.map(asWritten)), this.goal); }
  // Some tags give no serial number, or a new one each time. Then what's on it has to do.
  static alike(a, b) { return !!a && !!b && (a.serial && b.serial ? a.serial === b.serial : same(encode(a.records), encode(b.records))); }

  tag(tag) {
    if (this.step === 'writing') return;
    if (this.step === 'done') return this.check(tag);
    if (this.original && Job.alike(tag, this.original)) return this.go('original');
    if (this.needsSerial && !tag.serial) return this.go('noserial');
    this.target = tag;
    this.load(tag);
    if (this.matches(tag)) return this.same(tag);
    if (!this.overwrite && !isBlank(tag.records) && !Job.alike(tag, this.agreed)) return this.go('occupied');
    this.write(HELD);
  }

  same() { this.go('already'); }

  unreadable() { if (this.step !== 'writing' && this.step !== 'done') this.go('unreadable'); }

  // They said yes to replacing what's on this one tag.
  replace() { this.agreed = this.target; this.go('waiting', 'agreed'); this.radio.start(); }

  // For a tag that can't be read first, for example after a write that was cut off.
  anyway() { this.target = null; this.write(0); }

  async write(wait) {
    this.go('writing', wait ? '' : 'hold');
    if (this.target && !isBlank(this.target.records)) this.onReplace?.(this.target);
    const stop = new AbortController(), quit = () => stop.abort();
    this.end.signal.addEventListener('abort', quit);
    const timer = wait && setTimeout(quit, wait);
    try {
      await this.radio.write(this.records, stop.signal);
      this.checked = false;
      this.wroteAt = Date.now();
      this.wrote();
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

  wrote() { this.onDone?.({ serial: this.target?.serial || '', records: this.records }); }
  again() { this.target = this.agreed = null; this.checked = false; this.go('waiting'); }
  close() { this.end.abort(); }
}

// Writes one tag after another. `make(tag, index)` gives each one's records, and `count` is how many (or Infinity).
// Extra step: repeat, for a tag this batch has already written.
export class Batch extends Job {
  constructor({ make, count, ...rest }) {
    const at = { index: 0 };
    super({ ...rest, make: tag => make(tag, at.index) });
    this.at = at;
    this.count = count;
  }

  get index() { return this.at.index; }
  set index(n) { this.at.index = n; }
  log = [];   // One entry per tag written: { serial, records }.
  get last() { return this.index >= this.count - 1; }
  get done() { return this.log.filter(Boolean).length; }

  tag(tag) {
    if (this.step === 'writing') return;
    if (this.step === 'done') {
      if (Job.alike(tag, this.target) || (!tag.serial && this.matches(tag))) return this.check(tag);
      if (this.last) return;
      this.index++;
      this.reset();
    }
    if (tag.serial && this.log.some((x, i) => x && i !== this.index && x.serial === tag.serial)) return this.go('repeat');
    super.tag(tag);
  }

  same(tag) { this.checked = true; this.wrote(); this.go('done'); }
  wrote() { this.log[this.index] = { serial: this.target?.serial || '', records: this.records }; super.wrote(); }
  reset() { this.target = this.agreed = null; this.checked = false; this.step = 'waiting'; this.load(null); }
  skip() { if (this.last) return; this.index++; this.reset(); this.go('waiting'); }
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
