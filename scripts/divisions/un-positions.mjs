// The UN's position on disputed areas, where it differs from Natural Earth's
// default (de facto) borders or says more than its terse notes. The site is
// about peoples; state borders are a reference, and UN definitions supersede
// any government's.
//
// Keys are Natural Earth `BRK_NAME`s in ne_10m_admin_0_disputed_areas, plus
// `Palestine` (the admin-0 country, which Natural Earth puts under Israel).
//
// * `state`: ADM0_A3 of the state the UN recognises: the area joins that
//   state's shape. `NO_STATE`: no state's shape. Absent: stays with
//   Natural Earth's holder.
// * `kind`: card heading (`occupied`, `breakaway`, `non-self-governing`,
//   `disputed`); `resolved` merges the area into `state` with no overlay.
// * `note`: shown in the inspector. `source`: what the position rests on.
//
// Every other noted claim keeps Natural Earth's holder and note.

/** The area belongs to no state's shape. */
export const NO_STATE = '';

const GEORGIA = {
  kind: 'breakaway',
  note: 'Breakaway region under Russian-backed authorities; the UN affirms the territorial integrity of Georgia.',
  source: 'UN General Assembly resolutions on Abkhazia and South Ossetia (annual since 2008)',
  state: 'GEO',
};
const UKRAINE_2022 = {
  kind: 'occupied',
  note: 'Occupied by Russia; its 2022 annexation is invalid.',
  source: 'UN General Assembly resolution ES-11/4 (2022)',
  state: 'UKR',
};
const PALESTINE = {
  kind: 'occupied',
  note: 'Occupied by Israel since 1967; part of the occupied Palestinian territory.',
  source: 'UN Security Council resolutions 242 (1967) and 2334 (2016)',
  state: 'PSX',
};
const CHAGOS = {
  kind: 'occupied',
  note: 'Administered by the United Kingdom; part of Mauritius according to the UN.',
  source: 'UN General Assembly resolution 73/295 (2019)',
  state: 'MUS',
};
const SAHARA = {
  kind: 'non-self-governing',
  note: 'Non-self-governing territory, its status pending self-determination; largely administered by Morocco, the rest by the Sahrawi Republic.',
  source: 'UN list of Non-Self-Governing Territories',
  state: NO_STATE,
};

export const UN_POSITIONS = {
  'Abkhazia': GEORGIA,
  // The Republic of Artsakh dissolved on 1 January 2024; Natural Earth predates that.
  'Artsakh': { kind: 'resolved', state: 'AZE' },
  'Br. Indian Ocean Ter.': CHAGOS,
  'Crimea': {
    kind: 'occupied',
    note: 'Occupied by Russia since 2014; its annexation is invalid.',
    source: 'UN General Assembly resolution 68/262 (2014)',
    state: 'UKR',
  },
  'Diego Garcia NSF': CHAGOS,
  'Donetsk People\'s Republic': UKRAINE_2022,
  'East Jerusalem': PALESTINE,
  'Falkland Is.': {
    kind: 'non-self-governing',
    note: 'Non-self-governing territory administered by the United Kingdom; claimed by Argentina as the Malvinas.',
    source: 'UN list of Non-Self-Governing Territories; General Assembly resolution 2065 (1965)',
  },
  'Gibraltar': {
    kind: 'non-self-governing',
    note: 'Non-self-governing territory administered by the United Kingdom; claimed by Spain.',
    source: 'UN list of Non-Self-Governing Territories',
  },
  'Golan Heights': {
    kind: 'occupied',
    note: 'Occupied by Israel since 1967; its annexation is null and void.',
    source: 'UN Security Council resolution 497 (1981)',
    state: 'SYR',
  },
  'Kosovo': {
    kind: 'disputed',
    note: 'Declared independence from Serbia in 2008, recognised by some states; not a UN member.',
    source: 'UN Security Council resolution 1244 (1999)',
    state: NO_STATE,
  },
  'Luhansk People\'s Republic': UKRAINE_2022,
  'Mayotte': {
    kind: 'occupied',
    note: 'Administered by France; the UN affirms the sovereignty of the Comoros over it.',
    source: 'UN General Assembly resolution 31/4 (1976)',
    state: 'COM',
  },
  'Mount Scopus': PALESTINE,
  'N. Cyprus': {
    kind: 'breakaway',
    note: 'Self-declared state recognised only by Türkiye; the declaration is legally invalid.',
    source: 'UN Security Council resolution 541 (1983)',
    state: 'CYP',
  },
  'No Man\'s Land (Fort Latrun)': PALESTINE,
  'No Man\'s Land (Jerusalem)': PALESTINE,
  'Palestine': {
    ...PALESTINE,
    note: 'State of Palestine, a UN non-member observer state; occupied by Israel since 1967.',
    source: 'UN General Assembly resolution 67/19 (2012); Security Council resolution 2334 (2016)',
  },
  'Shebaa Farms': {
    kind: 'occupied',
    note: 'Occupied by Israel; claimed by Lebanon. The UN treats it as Syrian territory.',
    source: 'UN Security Council resolution 425 (1978) and the 2000 Blue Line',
    state: 'SYR',
  },
  'Somaliland': {
    kind: 'breakaway',
    note: 'Self-declared state, unrecognised; the UN affirms the territorial integrity of Somalia.',
    source: 'UN Security Council resolutions on Somalia',
    state: 'SOM',
  },
  'South Ossetia': GEORGIA,
  'Taiwan': {
    kind: 'disputed',
    note: 'Self-governing as the Republic of China; the UN seats the People\'s Republic as the only representative of China.',
    source: 'UN General Assembly resolution 2758 (1971)',
    state: 'CHN',
  },
  'Transnistria': {
    kind: 'breakaway',
    note: 'Breakaway region; the UN affirms the territorial integrity of Moldova.',
    source: 'UN General Assembly resolution 72/282 (2018)',
    state: 'MDA',
  },
  'W. Sahara': SAHARA,
};
