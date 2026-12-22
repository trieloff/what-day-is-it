// The list that started this project: every calendar's name for 22 December 2026 (UTC).
import test from 'node:test';
import assert from 'node:assert/strict';
import { BY_ID } from '../public/js/cal/index.js';

const JDN = 2461397;
const flat = (s) => [s.main, ...(s.sub || [])].join(' | ').replace(/ · /g, '・').replace(/\u202f/g, ',').replace(/’/g, "'");
const expected = {
  akan: ['Kurubene'],
  armenian: ['5 Arach 1476'],
  aztec: ['Huei Tozoztli 1, 9 Ocēlōtl'],
  babylonian: ['12 Kislimu, 2337 SE'],
  balinese: ['Menga, Pasah, Menala, Pon, Paniron, Anggara of Warigadian, Yama, Nohan, Pandita'],
  bengali: ['7 Poush, BS 1433'],
  chinese: ['Yang Metal Horse・Encampment Mansion', '14 Shíyīyuè, Bǐngwǔnián', 'Dōngzhì, 14 days until Xiǎohán'],
  ce: ['22 December 2026 CE'],
  coptic: ['13 Koiak, AM 1743'],
  egyptian: ['10 Pachon, 2775 NE'],
  ethiopian: ['13 Tākḫśāś, 2019 Amätä Məhrät'],
  french: ["Décade I, Primidi de Nivôse de l'Année 235 de la République"],
  gregorian: ['22 December, AD 2026'],
  hebrew: ['12 Tevet, AM 5787'],
  // The source spells the Jovian year «Rāudra»; the diphthong is long already, so it is Raudra here.
  hindu: ['Kṛttikā・Sādhya', 'Solar: 7 Pauṣa, 1948 SE', 'Trayodaśī, Śukla pakṣa of Mārgaśīrṣa, 2083 VE', 'Raudra・5127 KY・1,872,931'],
  icelandic: ['Þriðjudagur, 30 Ýlir 2026'],
  islamic: ['12 Rajab, AH 1448'],
  iso: ['2026-W52-2'],
  japanese: ['14 Shimotsuki, Reiwa 8', 'Tōji, 14 days until Shōkan'],
  julian: ['9 December, AD 2026', '7535'],
  jd: ['2,461,397'],
  korean: ['14 Jwidal, 4359 DE'],
  maya: ['13.0.14.3.14', '7 Kankin, 9 Ix'],
  roman: ['ante diem V Idus Decembres, 2779 AUC'],
  persian: ['1 Dey, SH 1405'],
  tibetan: ['13 mgo, me pho rta', '2153 or 1772 or 1000'],
  // The Greeks.
  attic: ['12 Poseideon, Ol. 701.2', 'dodekate, the twelfth', 'Hesiod: shear the sheep and set up the loom; it is better than the eleventh'],
  macedonian: ['12 Audynaios, 2338 SE', 'Kislimu in Babylon, where it is still 2337'],
  // The ten that were asked for afterwards, or volunteered.
  cherokee: ['22 Vsgiyi 2026', 'scute 14'],
  eightday: ['G, 7 days to market at Pompeii', 'Inga, day of Mars and the lion'],
  fixed: ['Friday, 20 December 2026', 'Elsewhere it is Tuesday'],
  mars: ['Sol Jovis, 26 Capricornus 222'],
  mongolian: ['13 Arvannegdügeer sar, Ulaan mori', 'the red horse'],
  pataphysical: ['dimanche 22 Sable 154 E.P.'],
  september: ['September 12,166, 1993'],
  soviet: ['22 December, fourth day of the six-day week'],
  swedish: ['22 december 2026'],
  tamil: ['7 Mārgaḻi, Parābhava', 'the day of Mars'],
};

test('every calendar is listed', () => assert.deepEqual(Object.keys(expected).sort(), Object.keys(BY_ID).sort()));
for (const [id, parts] of Object.entries(expected)) {
  test(`${id} on 22 December 2026`, () => {
    const got = flat(BY_ID[id].show(JDN));
    for (const p of parts) assert.ok(got.includes(p), `expected «${p}» in «${got}»`);
  });
}
