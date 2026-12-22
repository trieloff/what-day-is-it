// What each calendar follows, how it works, and one thing worth knowing about it.
//
// follows   'sun' | 'moon' | 'both' | 'count' | 'mars'  decides the metal it is drawn in
// sky       every body it counts by, for the filters on the dial (weekdays are in week.js)
// year      mean length of its own year in days (null where there is none)
// span      years in use, astronomical numbering; null = still in use
// at        where one would ask for the date; `says` if the verb is not «it is»
// status    [before, after] where the usual remark about disuse would be wrong
// waiting   invented, but not in use yet
// typo() in ui.js sets the dashes and the thin spaces.

export const FOLLOWS = {
  sun: { label: 'The Sun', short: 'Sun', metal: 'gold' },
  moon: { label: 'The Moon', short: 'Moon', metal: 'silver' },
  both: { label: 'Moon and Sun', short: 'Moon and Sun', metal: 'gold and silver' },
  count: { label: 'Neither', short: 'Neither', metal: 'verdigris' },
  mars: { label: 'The Sun, seen from Mars', short: 'Mars', metal: 'iron' },
};

export const ABOUT = {
  egyptian: {
    follows: 'sun', sky: ['sun', 'sirius'], year: 365, span: [-2510, -25],
    at: 'In Memphis, the older one,',
    use: 'About 2500 BC to 26 BC; by astronomers until the sixteenth century',
    how: 'Twelve months of thirty days, five days «upon the year,» and no leap day. New Year was meant for the morning when Sirius returns to the dawn sky and the Nile begins to rise. Being a quarter of a day short, the year wandered off, and came back after 1 460 years.',
    odd: 'Its flaw was its use. A year that never varies is ideal for long subtractions, so astronomers kept it for fifteen centuries after the Egyptians had stopped. <span class="sc">Copernicus</span> still computed in it.',
  },
  armenian: {
    follows: 'sun', sky: ['sun'], year: 365, span: [552, null],
    at: 'Among the manuscripts of Yerevan',
    use: 'Since 552; today for cultural and church purposes',
    how: 'Twelve months of thirty days and five left over, with no leap year, ever. The seasons drift through it at one day in four years. The thirty days of the month are not numbered in the old texts: each has a name.',
    odd: 'After 1 461 of its own years it had gained exactly one on the Julian calendar. The second lap began on 24 July 2012, without a parade.',
  },
  coptic: {
    follows: 'sun', sky: ['sun', 'moon'], year: 365.25, span: [-25, null],
    at: 'In the monasteries of Wadi Natrun',
    use: 'Since 26 or 25 BC; today by the Coptic church and by farmers along the Nile',
    how: 'The Egyptian year with the leap day its priests had refused for two centuries, until <span class="sc">Augustus</span> insisted. Twelve months of thirty days and a «little month» of five or six. Years are counted from 284, when <span class="sc">Diocletian</span> came to power. The church remembers his reign for its martyrs.',
    odd: 'A church calendar with pagan months: Thout is Thoth, and Hathor is Hathor.',
  },
  ethiopian: {
    follows: 'sun', sky: ['sun', 'moon'], year: 365.25, span: [340, null],
    at: 'In Addis Ababa',
    use: 'Official calendar of Ethiopia; it came with the church, probably in the fourth century',
    how: 'The Coptic calendar, to the day, under Geʿez names. Only the year number differs. It follows <span class="sc">Annianus of Alexandria</span>, who dated the Incarnation some eight years later than Rome did, so the count runs seven or eight behind.',
    odd: 'Ethiopia celebrated the year 2000 on 12 September 2007. The clock starts elsewhere too: hours are counted from dawn, so lunch is at six.',
  },
  french: {
    follows: 'sun', sky: ['sun'], year: 365.2422, span: [1793, 1806],
    at: 'In Paris, had it lasted,',
    use: '1793 to 1805, and for eighteen days of the Paris Commune in 1871',
    how: 'Twelve months of thirty days, each cut into three weeks of ten, and five or six feast days at the end. The year begins at midnight in Paris on the day of the autumn equinox. The design is an almost exact copy of the Egyptian one; the month names are weather and farming.',
    odd: 'A British wit translated the months as Wheezy, Sneezy, and Freezy; Slippy, Drippy, and Nippy.',
  },
  persian: {
    follows: 'sun', sky: ['sun'], year: 365.2422, span: [1925, null],
    at: 'In Isfahan',
    use: 'Official in Iran since 1925; heir to a calendar of 1079',
    how: 'The year starts with the spring equinox. If the instant comes before noon in Iran, that day is Nowruz; if after, the next. No leap-year formula is needed, because the sky supplies it. The first six months have 31 days, which suits the slower half of the Earth’s orbit.',
    odd: 'From 1976 to 1978 the Shah had years counted from <span class="sc">Cyrus</span> instead of the Hijra. The country went from 1354 to 2535 overnight, and in time went back.',
  },
  bengali: {
    follows: 'sun', sky: ['sun', 'stars'], year: 365.2425, span: [594, null],
    at: 'In Dhaka',
    use: 'Counted from 593/594; its present form owes much to a tax reform of 1584',
    how: 'Month names from the stars, year numbers of disputed parentage. In West Bengal the months still follow the Sun through the fixed constellations. A committee in Dhaka fixed the lengths in 1966, Bangladesh adjusted them in 2019, and this page follows Bangladesh.',
    odd: 'The reform of 2019 exists so that history falls on the right day. The victory of 16 December 1971 took place on 1 Poush, and 16 December is 1 Poush again.',
  },
  tamil: {
    follows: 'sun', sky: ['sun', 'stars', 'jupiter', 'saturn'], year: 365.25636, span: [250, null],
    at: 'In Madurai',
    use: 'Since about the third century; in Tamil Nadu, Sri Lanka, Malaysia, Singapore, and Mauritius',
    how: 'A month lasts as long as the Sun stays in one sign of the fixed stars, which can be 29 days or 32. It begins on the day the Sun crosses the line, provided it does so before sunset. There is no leap rule, because there is nothing to correct. The <i>Neṭunalvāṭai,</i> a poem of the third century, already sends the Sun round the twelve signs from the Ram.',
    odd: 'The years carry names, sixty of them, and then the first name comes round again, without saying which round it is. This works as long as people do not live to a hundred and twenty.',
  },
  roman: {
    follows: 'sun', sky: ['sun', 'moon'], year: 365.25, span: [-712, -45],
    at: 'In Rome, to a man like Cicero,',
    use: 'Traditionally from the eighth century BC until Cæsar’s reform; the way of naming days lasted into the Middle Ages',
    how: 'Days are counted down, not up: so many before the Kalends, the Nones, or the Ides, with both ends included. These three were once new Moon, first quarter, and full. The months shown are Cæsar’s. Before him the year had 355 days, and the priests added a month when they saw fit.',
    odd: 'Debts were due on the Kalends and written in a <i>kalendarium.</i> The word «calendar» is an account book. Of people who were never going to pay, <span class="sc">Augustus</span> used to say that they would do so on the Greek Kalends. The Greeks had none.',
  },
  julian: {
    follows: 'sun', sky: ['sun', 'moon'], year: 365.25, span: [-44, null],
    at: 'On Mount Athos',
    use: 'Since 45 BC; today by several Orthodox churches',
    how: 'Three years of 365 days, then one of 366. <span class="sc">Julius Cæsar</span> brought the rule back from Alexandria, with an astronomer named <span class="sc">Sosigenes.</span> The average year is eleven minutes too long, which comes to a day in 128 years.',
    odd: 'The priests in charge counted inclusively and gave Rome a leap day every third year instead of every fourth. Augustus had to skip several to repair it.',
  },
  swedish: {
    follows: 'sun', sky: ['sun', 'moon'], year: null, span: [1700, 1712],
    at: 'In Stockholm', says: 'it is, by now,',
    status: ['Before 1 March 1700 the Swedes were simply Julian, and so is the date shown.', 'Given up in 1712. The date shown is what the Swedes did next: Julian again until 17 February 1753, Gregorian from 1 March.'],
    use: '1 March 1700 to 30 February 1712, in Sweden, Finland, and the Baltic provinces',
    how: 'The plan was to glide. By leaving out eleven leap days in a row, Sweden would have reached the Gregorian calendar in forty years without anybody noticing. It left out one, in 1700. Then came a war, and the next leap days were kept. For twelve years the Swedes were a day ahead of the Russians, ten behind the French, and alone.',
    odd: '<span class="sc">Charles XII</span> called it off by letter from his camp at Bender, where he was living as the guest of the Sultan. To give the lost day back, February 1712 was made thirty days long.',
  },
  gregorian: {
    follows: 'sun', sky: ['sun', 'moon'], year: 365.2425, span: [1582, null],
    at: 'In most offices',
    use: 'Since 15 October 1582; in Britain since 1752, in Russia since 1918',
    how: 'The Julian calendar, minus ten days, minus three leap days in every four hundred years: a century year keeps its leap day only if it divides by 400. The average year is 365.2425 days, wrong by one day in some 3 200 years.',
    odd: 'The Shòushí calendar of 1281 had already set the year at 365.2425 days, in Beijing, three centuries before <span class="sc">Gregory XIII.</span>',
  },
  ce: {
    follows: 'sun', sky: ['sun'], year: 365.2425, span: [1615, null],
    at: 'Among historians',
    use: 'In Latin since 1615, in English since at least 1708',
    how: 'Not a calendar. Days, months, and leap years are all Gregorian; only the label on the year is different, for those who would rather not say whose era it is. There is no year zero: 1 BCE is followed by 1 CE.',
    odd: 'The label is older than its reputation. <span class="sc">Kepler</span> wrote <i>anno æræ nostræ vulgaris</i> in 1615, and he meant «vulgar» kindly.',
  },
  cherokee: {
    follows: 'sun', sky: ['sun', 'moon'], year: 365.2425, span: [1750, null],
    at: 'In Tahlequah',
    use: 'Thirteen Moons since long before anybody wrote them down; the twelve months shown since contact with Europeans',
    how: 'Thirteen Moons of twenty-eight days, each with its ceremony, and kept on the back of a turtle: thirteen large scutes in the middle for the Moons, twenty-eight small ones round the rim for the days. When the twelve European months arrived, the names were fitted to them and one was left over. The months shown are the fitted ones; the scute is counted from the new Moon.',
    odd: 'Thirteen times twenty-eight is also what <span class="sc">George Eastman</span> arrived at, with consultants. The turtle had it first.',
  },
  fixed: {
    follows: 'sun', sky: ['sun'], year: 365.2425, span: [1928, 1989],
    at: 'At Kodak, in Rochester,',
    use: 'By the Eastman Kodak Company, 1928 to 1989',
    how: 'Thirteen months of exactly four weeks, each beginning on a Sunday. The new month, Sol, goes in after June. That makes 364 days. The last day of the year belongs to no month and no week, and neither does the leap day. <span class="sc">Moses Cotsworth,</span> who worked in the statistics of a British railway, designed it in 1902 so that one month could at last be compared with another.',
    odd: 'The League of Nations looked at 130 proposals and liked this one best. What stopped it was the day outside the week. To anyone who keeps the Sabbath, a week of eight days is not a detail.',
  },
  pataphysical: {
    follows: 'sun', sky: ['sun'], year: 365.2425, span: [1949, null],
    at: 'At the Collège de ’Pataphysique',
    use: 'Since 1949 by the Collège de ’Pataphysique in Paris, which counts from 1873',
    how: 'Thirteen months of twenty-nine days, of which the twenty-ninth is imaginary, except in Gidouille, and in leap years in Gueules. Every month begins on a Sunday, every thirteenth is a Friday, and every day has its saint, a good number of whom did not exist.',
    odd: '’Pataphysics is the science of imaginary solutions. A calendar must count as one of the more successful.',
  },
  soviet: {
    follows: 'sun', sky: ['sun'], year: 365.2425, span: [1929, 1940],
    at: 'In a tractor works in Kharkov',
    use: 'From the autumn of 1929 to 26 June 1940, in the factories and offices of the Soviet Union',
    how: 'The months were left alone. The trouble was Sunday. From 1929 every worker was given one of five colors and rested when it came up, a different fifth of the workforce each day, so that the machines never had to. In 1931 this was replaced by a common day off on the 6th, the 12th, the 18th, the 24th, and the 30th.',
    odd: 'Husband and wife could be given different colors, and often were. At one point some fifty kinds of week were in use at the same time, the longest of them thirty-seven days.',
  },
  iso: {
    follows: 'sun', sky: ['sun'], year: 365.2425, span: [1971, null],
    at: 'In a payroll office in Rotterdam',
    use: 'Since 1971, part of ISO 8601 since 1988; in factories, payrolls, and spreadsheets',
    how: 'The Gregorian year with the months removed. Weeks start on Monday and belong to the year that owns their Thursday. A year therefore has 52 weeks or 53, and may well begin in December.',
    odd: 'A calendar without gods, saints, or harvests. The nearest it comes to a feast is week 53, due 71 times in four hundred years.',
  },
  icelandic: {
    follows: 'sun', sky: ['sun'], year: 365.2425, span: [930, null],
    at: 'On a farm in Eyjafjörður',
    use: 'From the tenth century; the First Day of Summer is still a public holiday',
    how: 'Fifty-two weeks, a summer and a winter, 364 days in all. When summer was seen sliding back into spring, a leap week was added every few years. Months have thirty nights, and four spare ones stand before midsummer.',
    odd: 'A date such as «30 Ýlir» is a modern convenience: nobody in Iceland ever dated a letter that way. People counted weeks. The leap week was the idea of <span class="sc">Þorsteinn surtr</span>, about 955. He drowned in 960.',
  },
  islamic: {
    follows: 'moon', sky: ['moon'], year: 354.36667, span: [632, null],
    at: 'In Mecca',
    use: 'Purely lunar since 632, with numbered years since about 638',
    how: 'Twelve Moons and nothing else. The thirteenth month that other calendars use to catch up with the Sun was abolished, so the year has 354 or 355 days and every month travels backwards through the seasons. A month begins when the crescent is seen; this page uses the tabular rule, which is seldom off by more than a day.',
    odd: 'The numbered year was an administrative repair. A governor had complained that he could not tell which of the caliph’s letters was the latest.',
  },
  attic: {
    follows: 'both', sky: ['moon', 'sun'], year: 365.2422, span: [-593, 485],
    at: 'In the Agora of Athens',
    status: ['', 'It went out with the old gods. Those who have taken them up again print it every year, feasts included.'],
    use: 'From <span class="sc">Solon,</span> about 594 BC, at the latest; one of the last dates on record is the death of the philosopher <span class="sc">Proclus,</span> on 17 Mounichion 485',
    how: 'A month begins with the first crescent, the year with the first month after midsummer, and when the Moon has fallen a month behind, Poseideon is held twice. The first ten days are counted up with the waxing Moon, the last ten down with the waning one. The very last is called «the old and the new,» because it is both. Every Greek city had months of its own, and no two of them agreed for long.',
    odd: 'By the second century BC the city’s date and the Moon’s had drifted so far apart that documents gave both, one «according to the archon» and one «according to the god.» The god was the Moon.',
  },
  macedonian: {
    follows: 'both', sky: ['moon', 'sun'], year: 365.24676, span: [-400, 200],
    at: 'At Ai-Khanoum, on the Oxus,',
    use: 'In Macedon since before anybody wrote about it; after <span class="sc">Alexander</span> from the Nile to the Yamuna, until about AD 200. The names were then lent to the Roman months and lasted in Syria into the sixth century',
    how: 'The months Alexander grew up with. His successors in Babylon kept the calendar they found and put the names from home over it, so that Nisanu became Artemisios. They also counted the years from one fixed point, and when the first king died, the second simply went on. Until then a year had been known by whoever was in power, and nobody could say how long ago it was without a list.',
    odd: 'The kingdom ended in 63 BC and the count did not. Jews in Yemen were still dating their marriage contracts by it in the nineteenth century, by which time it had passed the year 2150.',
  },
  babylonian: {
    follows: 'both', sky: ['moon', 'sun'], year: 365.24676, span: [-1750, 80],
    at: 'In Babylon',
    use: 'From the eighteenth century BC to the first century AD',
    how: 'A month began when somebody in Babylon saw the new crescent at sunset. Twelve such months fall eleven days short of a year, so a thirteenth was added now and then: first by royal letter, and from about 499 BC by rule, seven times in nineteen years.',
    odd: 'The latest datable text in cuneiform is an almanac from Uruk for AD 79/80. The script went out as a calendar.',
  },
  hebrew: {
    follows: 'both', sky: ['moon', 'sun'], year: 365.24682, span: [-540, null],
    at: 'In Jerusalem',
    use: 'Babylonian month names since the exile; computed, by tradition, since 359',
    how: 'Months follow the Moon, years follow the Sun, and seven leap months in nineteen years keep them on speaking terms. Nothing is observed any more. The whole calendar is computed from one average month of 29 days, 12 hours, and 793 parts of an hour cut into 1 080.',
    odd: 'That average month is Babylonian. It was worked out about 300 BC, came down by way of <span class="sc">Hipparchus</span> and <span class="sc">Ptolemy</span>, and is still right to within a second.',
  },
  hindu: {
    follows: 'both', sky: ['moon', 'sun', 'stars', 'jupiter', 'saturn'], year: 365.258756, span: [-450, null],
    at: 'In Ujjain',
    use: 'In many regional forms since antiquity',
    how: 'A <i>pañcāṅga,</i> «five limbs,» gives each day a lunar day, a weekday, a lunar mansion, a yoga, and a karaṇa. A lunar day ends when the Moon has gained another twelve degrees on the Sun, so some dates are repeated and some never see a sunrise. The solar year is measured against the stars.',
    odd: 'The stars and the seasons do not quite agree. The solar New Year once marked the spring equinox; it now falls in the middle of April, and moves on by a day in sixty years.',
  },
  tibetan: {
    follows: 'both', sky: ['moon', 'sun', 'stars', 'jupiter'], year: 365.270645, span: [1027, null],
    at: 'In Lhasa',
    use: 'Since 1027; the Phugpa version shown here dates from 1447',
    how: 'Indian astronomy with Chinese animals. The Kālacakra tables came over the Himalaya in the eleventh century, and the years took their elements and beasts from China. Dates follow the angle of the Moon, so a day can be doubled or left out.',
    odd: 'Three counts of years are in circulation, which is why this page prints three. The one that starts with the first sixty-year cycle reached 1000 in 2026.',
  },
  mongolian: {
    follows: 'both', sky: ['moon', 'sun', 'stars', 'jupiter'], year: 365.270645, span: [1747, null],
    at: 'In Ulaanbaatar',
    use: 'In the tables of <span class="sc">Sümbe Khamba Ishbaljir,</span> counted from 1747; today for feasts, horoscopes, and haircuts',
    how: 'The Tibetan arithmetic with starting values of its own. Months are numbered, years go through twelve animals and five elements, and a day can be doubled or skipped when the Moon is slow or in a hurry. On most days Lhasa and Ulaanbaatar agree. Now and then they are a day apart, and sometimes a whole month.',
    odd: 'In Mongolia this count is <i>bilgiin toolol,</i> the reckoning of wisdom. The Gregorian one is <i>argyn toolol,</i> the reckoning of method.',
  },
  chinese: {
    follows: 'both', sky: ['moon', 'sun', 'stars', 'jupiter'], year: 365.2422, span: [-1200, null],
    at: 'On a kitchen wall in Chengdu',
    use: 'Since the Shang; official until 1912, and still in charge of the holidays',
    how: 'A month begins on the day of the new Moon. The month that holds the winter solstice is always the eleventh, and a month in which the Sun crosses no multiple of thirty degrees repeats the number before it. Behind this runs a count of sixty: for days since the oracle bones, for years since the third century BC.',
    odd: 'The present rules were drawn up in 1645 by a Jesuit, <span class="sc">Adam Schall von Bell</span> of Cologne, for an emperor aged seven.',
  },
  korean: {
    follows: 'both', sky: ['moon', 'sun', 'jupiter'], year: 365.2422, span: [270, null],
    at: 'In Jeonju',
    use: 'Since the Three Kingdoms; Gregorian officially since 1896',
    how: 'The Chinese rules, computed for the meridian of Korea. A new Moon near midnight can fall on different days in Beijing and Seoul, and then the two New Years part company, as they do in 2027 and 2028. Years are counted here from <span class="sc">Dangun</span>, who founded the first kingdom in 2333 BC.',
    odd: 'South Korea printed Dangun’s year number on official papers until 1961.',
  },
  japanese: {
    follows: 'both', sky: ['moon', 'sun', 'jupiter'], year: 365.2422, span: [604, null],
    at: 'In the almanac of the Ise shrine',
    use: 'Since 604, by way of Korea; Gregorian officially since 1873, with era names to this day',
    how: 'The Chinese rules seen from Tokyo, with month names of its own: frost month, month without gods, month of running priests. Years are counted in eras, one to a reign. The lunar months retired in 1873 and survive in almanacs and poetry.',
    odd: 'The Chinese tables adopted in 862 stayed in force until 1685, for 823 years, by which time eclipses no longer kept their appointments.',
  },
  eightday: {
    follows: 'count', sky: ['nothing'], year: null, span: [-600, 321],
    at: 'At the market gate of Pompeii', says: 'it would be',
    use: 'In Etruria and Rome, from about the seventh century BC to AD 321; in Burma to this day, after a fashion',
    how: 'The Romans lettered the days A to H and held a market on every eighth. They had it from the Etruscans. Since they counted both ends, they called the eighth day the ninth, <i>nundinæ.</i> A wall in Pompeii lists which town had its market when, and the count shown here runs on from that wall. Burma also has eight days to the week, but gets them by cutting Wednesday in two.',
    odd: 'In Welsh a week is still <i>wythnos,</i> eight nights. Germans say «acht Tage» and mean seven, and the French say «quinze jours» and mean fourteen.',
  },
  balinese: {
    follows: 'count', sky: ['nothing'], year: null, span: [900, null],
    at: 'In Ubud',
    use: 'Javanese by origin; it still sets the temple feasts of Bali',
    how: 'Ten weeks run at once: one of a single day, one of two, one of three, and so on to ten. A day is named by its place in all of them, and after 210 days the whole machine is back where it began. The rounds are not numbered.',
    odd: '210 does not divide by four, eight, or nine, so those weeks are made to stutter: a day is repeated until the sum comes out.',
  },
  akan: {
    follows: 'count', sky: ['nothing'], year: null, span: [1500, null],
    at: 'In Kumasi',
    use: 'Age uncertain; in daily use for names and for the rites of the ancestors',
    how: 'A week of six days runs beside a week of seven. Each day takes its first syllable from one and its last from the other, and forty-two days use up every pair. The cycle is called <i>adaduanan,</i> «forty days,» which it is not.',
    odd: 'Children are named for the weekday they arrive on. <span class="sc">Kofi Annan</span> was born on 8 April 1938, a Friday, as his first name had been saying all along.',
  },
  aztec: {
    follows: 'count', sky: ['sun', 'venus', 'nothing'], year: 365, span: [1325, 1521],
    at: 'In Tenochtitlan',
    use: 'Until the fall of Tenochtitlan on 13 August 1521, the day that ties it to ours',
    how: 'Two wheels. One has 365 days: eighteen festivals of twenty, and five days nobody wanted. The other has 260: the numbers one to thirteen against twenty day-signs. They return to the same position together after fifty-two years.',
    odd: 'The New Fire was last drilled in the year 2 Reed, 1507. Ten bundles of fifty-two later, 2 Reed runs from 3 October 2026 to 2 October 2027. Nobody has been assigned to the drill.',
  },
  maya: {
    follows: 'count', sky: ['sun', 'venus', 'nothing'], year: 365, span: [-300, null],
    at: 'In the highlands of Guatemala',
    use: 'The Long Count from the first century BC to the tenth century; the 260-day count without a break to this day',
    how: 'Three counts at once. The Long Count gives the days since 11 August 3114 BC, in units of 20, 18, 20, and 20. The haab is a year of 365 days without a leap day. The tzolkin sets thirteen numbers against twenty names and takes 260 days.',
    odd: 'Five rounds of Venus take 2 920 days, and so do eight years of 365. The Dresden Codex spends six pages on the consequences.',
  },
  jd: {
    follows: 'count', sky: ['nothing'], year: null, span: [1583, null],
    at: 'At any observatory',
    use: 'Proposed in 1583, a running day count since 1849; used by every observatory',
    how: 'One number for each day since noon on 1 January 4713 BC. No months, no years, no exceptions: to find the time between two events, subtract. The page you are reading keeps its own time this way and converts on demand.',
    odd: '<span class="sc">Joseph Scaliger</span> multiplied three cycles: 28 years of weekdays, 19 of Moons, 15 of Roman taxes. All three last stood at one in 4713 BC, safely before anything had happened.',
  },
  september: {
    follows: 'count', sky: ['nothing'], year: null, span: [1993, null],
    at: 'On Usenet', says: 'it is still',
    status: ['Before it began, the months still ended.', ''],
    use: 'Since 1 September 1993, by those who were there before',
    how: 'Every September a new class of students found the Internet, behaved badly, and by October had learned its manners. In the autumn of 1993 the providers began to let in everybody else, and October has not come since. The days are simply counted on.',
    odd: 'The name goes back to a posting by <span class="sc">Dave Fischer</span> in January 1994: September 1993 would go down in history as the September that never ended. So far he has been right every day.',
  },
  mars: {
    follows: 'mars', sky: ['mars', 'sun'], year: 686.9711, span: [1985, null], waiting: true,
    at: 'In Jezero crater, sol by sol,',
    status: ['Nobody lives there yet. The date is ready when they do.', ''],
    use: 'Proposed in 1985 by <span class="sc">Thomas Gangale;</span> still without inhabitants',
    how: 'A day on Mars, called a sol, is 39 minutes and 35 seconds longer than ours, and 668.6 of them make a year. Gangale cut the year into twenty-four months of 28 sols, every sixth one a sol shorter, and named them for the zodiac, in Latin and in Sanskrit by turns. The week starts afresh with every month. Year zero is 1609, when <span class="sc">Kepler</span> published the orbit of Mars and the telescope was first pointed at the sky.',
    odd: 'He called it the Darian calendar, after his son Darius. There is a calendar named for a pope, one named for a dictator, and one named for a little boy.',
  },
};

/** The bodies a calendar can look up at, slow or fast, for the coins above the list. */
export const BODIES = [
  {
    id: 'sun', name: 'the Sun', short: 'Sun',
    text: 'The Earth goes round it in 365.2422 days. No calendar can hold the fraction, so each one hides it somewhere: in a leap day, a leap week, or a leap month. Egypt simply ignored it.',
  },
  {
    id: 'moon', name: 'the Moon', short: 'Moon',
    text: 'From new Moon to new Moon takes 29.5306 days. Twelve of them make 354, eleven short of a year. Nineteen years come out almost even, at 235 Moons. Even the Christian calendars look up once a year, to find Easter.',
  },
  {
    id: 'mercury', name: 'Mercury', short: 'Mercury',
    text: 'Three months to the lap and hardly ever out of the Sun’s glare. Nobody counts by it. It has its Wednesday all the same, because the week was dealt out to seven bodies and Mercury was one of them. In English the day is Woden’s, who shared its habit of turning up unannounced.',
  },
  {
    id: 'venus', name: 'Venus', short: 'Venus',
    text: 'Evening star, gone, morning star, gone: the round takes 584 days, and five rounds are eight years of 365 days, exactly. Mesoamerica noticed and planned accordingly. The rest of the world gave it Friday.',
  },
  {
    id: 'mars', name: 'Mars', short: 'Mars',
    text: 'Red, and nearly two years to the lap. One calendar here counts by it and is still waiting for its first user. Its day is Tuesday: Tīw’s in English, <i>mardi</i> in French, and fire’s in Japanese.',
  },
  {
    id: 'jupiter', name: 'Jupiter', short: 'Jupiter',
    text: 'Twelve years to the lap, or 11.86, so that it moves on by about one sign of the zodiac a year. China gave each of those years an animal. India counts five laps as sixty named years, and Tibet took both. Its day is Thursday.',
  },
  {
    id: 'saturn', name: 'Saturn', short: 'Saturn',
    text: 'The slowest, and therefore once the first: the planetary week began on Saturday until the Sun was promoted. Two laps of Saturn and five of Jupiter both come to about sixty years, and India counts by that meeting. French gave its day to the Sabbath, Swedish to the bath.',
  },
  {
    id: 'stars', name: 'the stars', short: 'Stars',
    text: 'Measured against the fixed stars, a year is twenty minutes longer than the year of the seasons. The Earth’s axis swings round once in some 26 000 years, and calendars tied to the stars go with it.',
  },
  {
    id: 'sirius', name: 'Sirius', short: 'Sirius',
    text: 'The brightest star spends seventy days hidden behind the Sun and then comes back at dawn, in antiquity just as the Nile began to rise. Egypt meant that morning to be New Year. The gold mark on the rim shows where the Earth stands on that day.',
  },
  {
    id: 'nothing', name: 'nothing', short: 'Nothing',
    text: 'Some counts have no partner in the sky. 260 days, 210 days, 42 days, eight days: they would run just the same under permanent cloud.',
  },
];

/** Was a calendar in use in a given (astronomical) year? −1 not yet, 0 yes, 1 no longer. */
export function era(id, y) {
  const { span: [from, to], waiting } = ABOUT[id];
  if (y < from || waiting) return -1;
  return to !== null && y > to ? 1 : 0;
}
