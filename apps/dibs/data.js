// The endings Dibs offers, how to ask each registry about them, and what they usually cost.

const nic = t => `https://rdap.nic.${t}/`;
const central = t => `https://rdap.centralnic.com/${t}/`;
const GOOGLE = 'https://pubapi.registry.google/rdap/';
const RADIX = 'https://rdap.radix.host/rdap/';
const IDENTITY = 'https://rdap.identitydigital.services/rdap/';
const NOMINET = 'https://rdap.nominet.uk/';

// Registry lookup addresses, from IANA's list (https://data.iana.org/rdap/dns.json).
// An ending with no entry (.io, .co, .me, .gg, .it) has no public lookup, so Dibs can only say "maybe" for it.
export const REGISTRY = {
  link: 'https://rdap.uniregistry.net/rdap/', click: 'https://rdap.registry.click/rdap/', diy: 'https://rdap.registry.click/rdap/',
  bar: 'https://rdap.registry.bar/rdap/', rest: 'https://rdap.registry.bar/rdap/', love: 'https://rdap.registry.love/rdap/',
  top: 'https://rdap.zdnsgtld.com/top/', to: 'https://rdap.tonicregistry.to/rdap/', blog: 'https://rdap.blog.fury.ca/rdap/',
  com: 'https://rdap.verisign.com/com/v1/', net: 'https://rdap.verisign.com/net/v1/', org: 'https://rdap.publicinterestregistry.org/rdap/',
  uk: NOMINET + 'uk/', 'co.uk': NOMINET + 'uk/', bot: NOMINET + 'bot/',
};
for (const t of 'app dev page day how ing'.split(' ')) REGISTRY[t] = GOOGLE;
for (const t of 'fun site space store tech online website'.split(' ')) REGISTRY[t] = RADIX;
for (const t of 'lol monster quest xyz build'.split(' ')) REGISTRY[t] = central(t);
for (const t of 'surf club garden party one ink tv wiki design beer yoga buzz win'.split(' ')) REGISTRY[t] = nic(t);
for (const t of ('zone run toys games rocks wtf pub cafe house world town city place tools works studio software cool ninja tips fyi ' +
  'digital live life social camp fish kitchen cab band team').split(' ')) REGISTRY[t] = IDENTITY;

// Porkbun's standard prices in US dollars: [first year, each year after]. Premium names cost more.
export const PRICES_ON = '28 December 2026';
export const PRICES = {
  fun: [2.57, 31.41], lol: [1.54, 26.26], toys: [10.81, 58.19], party: [4.61, 5.64], monster: [1.54, 14.21], games: [8.24, 30.38],
  rocks: [3.60, 20.08], wtf: [2.57, 32.44], quest: [1.54, 14.21], app: [8.75, 14.93], run: [4.12, 25.23], zone: [8.24, 34.50],
  link: [7.72, 7.72], page: [10.81, 10.81], site: [1.96, 28.84], dev: [8.75, 12.87], one: [4.63, 20.08], ink: [2.06, 26.26],
  bar: [2.57, 52.01], pub: [36.56, 36.56], bot: [52.01, 52.01], top: [1.63, 4.63], xyz: [2.04, 14.21], tv: [26.26, 26.26],
  to: [51.80, 51.80], day: [10.81, 10.81], how: [21.11, 21.11], club: [4.12, 15.96], cafe: [4.63, 46.86], garden: [1.54, 26.26],
  house: [14.93, 39.65], world: [2.57, 37.59], space: [1.96, 26.26], town: [5.66, 32.44], city: [4.63, 26.26], place: [20.08, 20.08],
  tools: [9.78, 32.44], works: [4.63, 34.50], studio: [11.84, 41.71], build: [26.26, 26.26], diy: [4.63, 31.41], design: [10.81, 46.86],
  tech: [6.99, 50.98], surf: [1.54, 26.26], click: [1.54, 10.81], website: [1.96, 21.11], online: [1.96, 28.84], blog: [2.57, 21.11],
  wiki: [2.06, 26.26], cool: [5.66, 40.68], ninja: [5.66, 28.32], tips: [8.24, 28.32], fyi: [5.66, 5.66], digital: [2.57, 34.50],
  love: [8.75, 23.17], live: [2.57, 31.41], life: [2.57, 34.50], social: [6.69, 34.50], com: [11.81, 11.81], net: [12.52, 12.52],
  org: [7.98, 11.84], uk: [4.37, 5.66], 'co.uk': [4.37, 5.66], io: [28.12, 51.80], co: [15.76, 31.20], me: [17.27, 17.27],
  gg: [51.80, 51.80], software: [15.96, 36.56], store: [2.57, 43.77], rest: [1.54, 26.26], beer: [1.54, 26.26], camp: [6.69, 56.13],
  fish: [8.24, 39.65], kitchen: [8.24, 58.19], yoga: [26.26, 26.26], buzz: [2.05, 26.26], win: [4.61, 5.64], cab: [12.87, 29.35],
  band: [15.96, 28.32], team: [4.63, 32.44],
};

export const SETS = [
  ['Short', 'link page app run zone site dev one ink fyi top xyz day'],
  ['Playful', 'fun lol surf toys party monster games quest rocks wtf'],
  ['Places', 'club cafe garden house pub bar world space town city place'],
  ['Making', 'tools works studio build diy design tech software'],
  ['Cheap to keep', 'link page fyi party win top click dev app day uk'],
  ['Classic', 'com net org uk co.uk io co me'],
].map(([name, list]) => [name, list.split(' ')]);

export const PACKS = [
  ['Tinker', 'tinker faff bodge fiddle gubbins sprocket dabble doodad shed gizmo cog oddment'],
  ['Biscuit', 'biscuit biscuits crumb dunk bourbon garibaldi shortbread jammy crumpet biscuittin'],
  ['Pocket', 'pocket pocketful pockets pocketforge tuppence conker marbles fluff lint'],
  ['L words', 'lucky little lively loopy lemon larder lolly lollop limpet lantern ludo lilypad larky'],
  ['Just a link', 'justa onlya itsa onetap openthe sendthe magpie wobble forge'],
].map(([name, list]) => [name, list.split(' ')]);
