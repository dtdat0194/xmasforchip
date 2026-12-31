/** Every name, line of copy, stat, photo slot, and list item lives here. */
export const CONFIG = {
  to: "Chip",
  from: "Dat",
  yearClosing: 2026,
  yearOpening: 2027,

  sky: {
    hint: "tap the sky",
    tapsToContinue: 3,
  },

  midnight: {
    greeting: "happy new year, Chip",
  },

  letter: {
    greeting: "Chip,",
    paragraphs: [
      "I keep a private list of ordinary hours that turned out to matter. A call that ran past midnight. A song you sent with no caption. The way a quiet room felt finished once you were in it.",
      "This year asked a lot, and you met it without making a speech about it. I noticed. I am still noticing.",
      "If 2027 is loud, I want the same person beside me. If it is gentle, I want that too. Either way, I am glad the year has your name in it.",
    ],
    signoff: "- Dat",
  },

  receipt: {
    header: "*** 2026 // CHIP & DAT ***",
    items: [
      { label: "late night calls", value: "365" },
      { label: "songs shared", value: "127" },
      { label: "inside jokes", value: "inf" },
      { label: "months together", value: "46" },
      { label: "favorite memory", value: "Camotes Island" },
      { label: "phrase of the year", value: "Do you love me?" },
      { label: "comfort show", value: "The Notebook" },
    ],
    bars: [
      { label: "happiness", filled: 10, total: 10, pct: "100%" },
      { label: "patience", filled: 8, total: 10, pct: "80%" },
      { label: "adventure", filled: 9, total: 10, pct: "90%" },
    ],
    tear: "- - - - - - - - - - - - - -",
    total: "TOTAL: one very good year",
    footer: "keep the receipt. it was a good year.",
  },

  photos: [
    {
      src: null,
      label: "photo 1",
      caption: "the photobooth strip I still keep",
    },
    {
      src: null,
      label: "photo 2",
      caption: "a fancy monthsary, just because",
    },
    {
      src: null,
      label: "photo 3",
      caption: "flowers on Girlfriend's Day",
    },
    {
      src: null,
      label: "photo 4",
      caption: "the first long ride, windows down",
    },
  ],

  bucket: {
    title: "2027, together",
    items: [
      "picnic with homemade food",
      "a spontaneous weekend trip",
      "cook dinner from scratch",
      "recreate our first date",
      "thrift outfits for each other",
      "hike and camp together",
      "travel somewhere new",
      "a late night drive, no plan",
    ],
  },

  wish: {
    prompt: "make a wish for 2027 >",
    skip: "[ skip ]",
    send: "[ send > ]",
  },

  finale: {
    line1: "HAPPY",
    line2: "NEW",
    line3: "YEAR",
    line4: "CHIP",
    signoff: "- Dat",
    replay: "[ replay ]",
  },
};
