// The stock. Each item has a drawing (60x64) and a few possible contents.
// Order matters: gift links store the item's code and which line was picked.
const I = '#231f3a';
const svg = inner => `<svg viewBox="0 0 60 64" aria-hidden="true"><g stroke="${I}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" fill="none">${inner}</g></svg>`;

export const ITEMS = [
  {
    code: 'A1', name: 'Certified Compliment', price: '20p',
    art: svg(`<rect x="9" y="8" width="42" height="50" rx="3" fill="#fffaf0"/><path d="M16 18h28M20 26h20M18 33h24" /><circle cx="30" cy="46" r="7" fill="#ff5d7e"/><path d="M26 52l-3 8 7-4 7 4-3-8" fill="#ff5d7e"/>`),
    blurb: 'Independently verified. Not transferable.',
    lines: ['You hold a mug in a very reassuring way.', 'Your voicemails are a sensible length.', 'You would survive at least the first half of a disaster film.', 'You have never once ruined a picnic.', 'You look like someone who owns a good tape measure.']
  },
  {
    code: 'A2', name: 'Nothing', price: '£9',
    art: `<svg viewBox="0 0 60 64" aria-hidden="true"><rect x="12" y="10" width="36" height="46" rx="4" fill="none" stroke="${I}" stroke-opacity=".45" stroke-width="2" stroke-dasharray="4 5"/></svg>`,
    blurb: 'Back in stock after overwhelming demand.',
    lines: ['There is nothing in here. Enjoy it responsibly.', 'You said you wanted nothing. Somebody listened.', 'Contents: none. May contain traces of nuts.']
  },
  {
    code: 'A3', name: 'A Single Pixel', price: '1p', extra: 'pixel',
    art: svg(`<rect x="10" y="10" width="40" height="46" rx="4" fill="#cfe9ff"/><rect x="16" y="18" width="28" height="24" fill="#fff"/><rect x="28.5" y="28.5" width="3" height="3" fill="#ff5d7e" stroke="none"/><path d="M20 49h20"/>`),
    blurb: 'Hand-picked. One of roughly three million.',
    lines: ['Keep it somewhere safe. They are very easy to lose.', 'Collect another 2,073,599 and you have a television.']
  },
  {
    code: 'B1', name: 'Excuse for Being Late', price: '45p',
    art: svg(`<circle cx="30" cy="36" r="21" fill="#ffd34d"/><circle cx="30" cy="36" r="14" fill="#fffaf0"/><path d="M30 27v9l7 5"/><path d="M12 18l6-6M48 18l-6-6"/><path d="M24 11h12"/>`),
    blurb: 'Single use. Do not present twice to the same person.',
    lines: ['“A swan was in the road and it had clearly won.”', '“I was early, but to a different place.”', '“My shoes were on the wrong feet and I committed to it.”', '“I left on time. Time did the rest.”']
  },
  {
    code: 'B2', name: 'Bare Minimum Affection', price: '30p',
    art: svg(`<path d="M30 56C14 45 9 35 11 26c2-9 14-10 19-1 5-9 17-8 19 1 2 9-3 19-19 30z" fill="#ff8fa8"/><path d="M22 36h.1M38 36h.1" stroke-width="4.5"/><path d="M25 44h10"/><path d="M38 14l7-5" /><rect x="35" y="16" width="13" height="7" rx="3" transform="rotate(24 41 19)" fill="#f6dcb6"/>`),
    blurb: 'Meets the legal definition of fond.',
    lines: ['I think about you a perfectly normal amount.', 'If you were on fire I would ring someone.', 'You are in my top forty people.', 'I would save you a seat, if there were several.']
  },
  {
    code: 'B3', name: 'Slightly Used Apology', price: '50p',
    art: svg(`<path d="M8 20h44v34H8z" fill="#c9e8c4"/><path d="M8 20l22 18 22-18"/><path d="M8 54l16-15M52 54L36 39"/><path d="M40 20l4-9 5 3-2 6" fill="#fffaf0"/>`),
    blurb: 'One previous owner. Some sincerity remaining.',
    lines: ['I am sorry you noticed.', 'I am sorry, and I have already forgiven myself.', 'I am sorry for what I did, and for how funny it was.', 'I am sorry. This is worth exactly 50p.']
  },
  {
    code: 'C1', name: 'Tinned Awkward Silence', price: '65p', extra: 'silence',
    art: svg(`<path d="M12 14v38c0 4 8 7 18 7s18-3 18-7V14" fill="#a9b8d8"/><ellipse cx="30" cy="14" rx="18" ry="6" fill="#dfe6f5"/><path d="M12 25c0 4 8 6 18 6s18-2 18-6v18c0 4-8 6-18 6s-18-2-18-6z" fill="#fffaf0"/><path d="M23 40h.1M30 40.500h.1M37 40h.1" stroke-width="4.500"/><path d="M30 14l6-2"/>`),
    blurb: 'Ten seconds, sealed at the office party.',
    lines: ['So. Anyway.', 'Well, this has been lovely.', 'Right then.']
  },
  {
    code: 'C2', name: 'Unsolicited Advice', price: 'Free, sadly',
    art: svg(`<path d="M8 12h44v32H30L19 56V44H8z" fill="#ffb067"/><path d="M30 19v12" stroke-width="5"/><path d="M30 38h.1" stroke-width="5.500"/>`),
    blurb: 'You did not ask. That is the point.',
    lines: ['Have you tried just going to bed earlier?', 'You want to get that looked at.', 'You should have taken the A road.', 'What I would do is start again from the beginning.']
  },
  {
    code: 'C3', name: 'Participation Trophy', price: '80p',
    art: svg(`<path d="M17 10h26v14c0 10-6 15-13 15s-13-5-13-15z" fill="#ffd34d"/><path d="M17 14H8c0 9 3 13 10 14M43 14h9c0 9-3 13-10 14"/><path d="M30 39v8"/><path d="M19 47h22v11H19z" fill="#a9785a"/><path d="M26 20l8 8M34 20l-8 8"/>`),
    blurb: 'Awarded for being technically present.',
    lines: ['Joint 4th, out of 4.', 'For services to turning up.', 'Most Improved, from a very low start.', 'Best in Show (there was no show).']
  },
  {
    code: 'D1', name: 'Emergency Biscuit', price: '15p',
    art: svg(`<circle cx="30" cy="34" r="22" fill="#e3ae6c"/><path d="M22 26h.1M35 23h.1M41 34h.1M30 35h.1M20 39h.1M33 46h.1" stroke-width="5"/><path d="M45 18c-4 0-6 3-5 6M50 26c-4-1-7 0-8 3" />`),
    blurb: 'Break screen in case of emergency. (Do not.)',
    lines: ['Zero calories. Zero biscuit.', 'It has been dunked. You were not told.', 'Suitable for vegetarians, as it is a picture.']
  },
  {
    code: 'D2', name: 'Low-Fat Applause', price: '35p', extra: 'applause',
    art: svg(`<path d="M12 22h36l-5 36H17z" fill="#ff5d7e"/><path d="M21 22l2 36M30 22v36M39 22l-2 36" /><path d="M10 22c0-7 7-8 9-5 1-7 10-8 12-2 3-6 11-4 10 2 5-3 10 0 9 5z" fill="#fffaf0"/>`),
    blurb: 'Fewer hands, same clapping.',
    lines: ['Well done. Sort of.', 'A standing ovation, from people who were already leaving.', 'They are clapping because the plane landed.']
  },
  {
    code: 'D3', name: 'Mild Disappointment', price: '99p',
    art: svg(`<path d="M10 26h40v30H10z" fill="#b9a3e3"/><path d="M6 17h48v10H6z" fill="#d4c5f2"/><path d="M30 17v39"/><path d="M30 17c-9 0-14-9-7-10 5-1 7 5 7 10zM30 17c7 2 16 3 16-2 0-4-9-4-16 2z" fill="#ffd34d"/>`),
    blurb: 'Exactly what you were expecting, but less.',
    lines: ['It is a pen. It does not work.', 'It is a voucher for a shop that closed.', 'It is batteries, for something you do not own.', 'It is another box.']
  }
];
export const byCode = c => ITEMS.find(i => i.code === c);
