const CONFIG = {
  songUrl: null,
  intro: {
    lines: ["happy", "new", "year"],
  },
  letter: {
    heading: "Happy Newyear My Love!",
    paragraphs: [
      "Before you open this, I just want to remind you how much you mean to me and how grateful I am for you. I put this together with so much love, hoping it brings a smile to your face as we welcome the new year.",
      "Thank you for being my favorite person and making every day so special. I hope you love it as much as I love you.",
    ],
  },
  gifts: {
    title: "GIFTS",
    subtitle: "nothing new, still you",
    digits: ["2", "0", "2", "7"],
  },
  wrapped: {
    heading: "Wrapped",
    subheading: "— A little Recap and Stats of Last Year —",
    stats: [
      { label: "BEEN TOGETHER FOR", value: "46 months" },
      { label: "BEST CORE MEMORY TOGETHER", value: "Camotes Island Trip" },
      { label: "WORD / PHRASE OF THE YEAR", value: "“ Do you love me ? ”" },
      { label: "OUR COMFORT SHOW", value: "The Notebook" },
    ],
    soundtrackLabel: "OUR TOP THREE SOUNDTRACK OF THE YEAR 2026",
    albums: [
      { src: null, label: "Album", caption: "Daniel Caesar" },
      { src: null, label: "Album", caption: "Frank Ocean" },
      { src: null, label: "Album", caption: "The Weeknd" },
    ],
  },
  highlights: {
    heading: "Highlights",
    subheading: "my favorite photos from 2026",
    photos: [
      { src: null, label: "Photo 1", caption: "Our latest photobooth photo, and also my favorite." },
      { src: null, label: "Photo 2", caption: "This is one of my favorite fancy monthsary dates with you." },
      { src: null, label: "Photo 3", caption: "You surprised me with flowers on Girlfriend's Day." },
      { src: null, label: "Photo 4", caption: "first long ride" },
      { src: null, label: "Photo 5", caption: "Our most recent monthsary, which was in December." },
    ],
  },
  bucket: {
    heading: "Bucket list",
    subheading: "— Our shared goals this New Year —",
    items: [
      "Have a picnic with homemade food",
      "Take a spontaneous weekend trip",
      "Cook dinner together from scratch",
      "Recreate our first date",
      "Thrift outfits for each other",
      "Hike and camp together",
      "Travel to a new country",
      "Attend live concerts together",
      "Sneak out for a late night drive",
      "Dine at a fancy restaurant",
    ],
  },
  finale: {
    heading: "Happy New year, My love!",
    subheading: "play the song and read the letter",
    songTitle: "Bruno Major - Nothing",
    album: { src: null, label: "Album" },
    paragraphs: [
      "Happy New Year, my love. Looking back on this past year, I feel so lucky to have spent it with you. Even with the distance between us, you always find a way to make me feel close to you and deeply loved. Thank you for being my safe place, my favorite person to talk to, and the sweetest part of every single day.",
      "As we step into 2027, my biggest wish is to make even more memories with you. I cannot wait for more late-night calls, more songs shared, and all the little moments we will get to experience together. No matter what this new year brings, I am just so happy that I get to face it with you by my side.",
      "I am also so proud of everything you have done this year, and I will always be here cheering for you in everything you do next. Here is to keep loving you with my whole heart, through the good days and the hard ones. Here is to us, to a brighter year ahead, and to falling in love with you all over again every day. I love you so much.",
    ],
    signoff: "Love, [Your Name]",
  },
};

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const FADE_OUT = reduceMotion ? 0 : 300;
const FADE_IN = reduceMotion ? 0 : 400;
const GIFTS_HOLD = reduceMotion ? 200 : 1200;
const SLIDE_MS = reduceMotion ? 0 : 350;

const els = {
  card: document.getElementById("card"),
  wrap: document.getElementById("cardWrap"),
  screen: document.getElementById("screen"),
  star: document.getElementById("star"),
  song: document.getElementById("song"),
  bokeh: document.getElementById("bokeh"),
};

const FLOW = ["intro", "letter", "wrapped", "highlights", "bucket", "finale"];
let step = 0;
let busy = true;
let photoIndex = 0;
let playing = false;
let checked = CONFIG.bucket.items.map(() => false);

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function stampClip(width, height, tooth = 11) {
  const nx = Math.max(8, Math.round(width / 12));
  const ny = Math.max(10, Math.round(height / 12));
  const sx = width / nx;
  const sy = height / ny;
  const pts = [];

  // Valleys sit on the inset rectangle; peaks reach the outer box.
  pts.push([0, tooth]);
  for (let i = 0; i < nx; i += 1) {
    pts.push([i * sx + sx / 2, 0]);
    pts.push([(i + 1) * sx, tooth]);
  }

  for (let i = 0; i < ny; i += 1) {
    pts.push([width, tooth + i * sy + sy / 2]);
    pts.push([width - tooth, tooth + (i + 1) * sy]);
  }

  for (let i = 0; i < nx; i += 1) {
    pts.push([width - i * sx - sx / 2, height]);
    pts.push([width - (i + 1) * sx, height - tooth]);
  }

  for (let i = 0; i < ny; i += 1) {
    pts.push([0, height - tooth - i * sy - sy / 2]);
    pts.push([tooth, height - tooth - (i + 1) * sy]);
  }

  return `polygon(${pts.map(([x, y]) => `${x.toFixed(2)}px ${y.toFixed(2)}px`).join(", ")})`;
}

function applyStamp() {
  const width = els.card.clientWidth;
  const height = els.card.clientHeight;
  if (width < 8 || height < 8) return;
  els.card.style.clipPath = stampClip(width, height, 11);
}

function phMarkup(item) {
  if (item.src) {
    return `<img class="ph-img" src="${item.src}" alt="${item.label || ""}">`;
  }
  return `<div class="ph" role="img" aria-label="${item.label || "Photo"}">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
      <rect x="3" y="5" width="18" height="14" rx="2"/>
      <circle cx="8.5" cy="10" r="1.4"/>
      <path d="M3 16.5 8 12l3.5 3 3-2.5L21 16.5"/>
    </svg>
    <span>${item.label || "Photo"}</span>
  </div>`;
}

function renderIntro() {
  const [a, b, c] = CONFIG.intro.lines;
  return `<section class="intro">
    <svg class="sparkle" viewBox="0 0 32 32" aria-hidden="true">
      <path fill="currentColor" d="M16 1.5 18.2 13.8 30.5 16 18.2 18.2 16 30.5 13.8 18.2 1.5 16 13.8 13.8z"/>
    </svg>
    <p class="intro-line happy">${a}</p>
    <div class="intro-new">
      <svg class="rays" viewBox="0 0 22 28" aria-hidden="true">
        <path d="M18 6 8 10M19 14H7M18 22 8 18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
      </svg>
      <p class="intro-line new">${b}</p>
      <svg class="rays" viewBox="0 0 22 28" aria-hidden="true">
        <path d="M4 6 14 10M3 14h12M4 22 14 18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
      </svg>
    </div>
    <p class="intro-line year">${c}</p>
    <svg class="flourish" viewBox="0 0 140 24" aria-hidden="true">
      <path d="M8 12c18 10 28-10 46-2 16 8 22-10 40-2 12 6 22-2 38-6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
    </svg>
  </section>`;
}

function renderLetter() {
  const paras = CONFIG.letter.paragraphs.map((p) => `<p class="type">${p}</p>`).join("");
  return `<section class="letter">
    <h1 class="kicker-head">${CONFIG.letter.heading}</h1>
    ${paras}
  </section>`;
}

function renderGifts() {
  const tiles = CONFIG.gifts.digits.map((d) => `<div class="tile">${d}</div>`).join("");
  return `<section class="gifts">
    <h1 class="gifts-title">${CONFIG.gifts.title}</h1>
    <p class="gifts-sub">${CONFIG.gifts.subtitle}</p>
    <div class="tiles">${tiles}</div>
  </section>`;
}

function renderWrapped() {
  const stats = CONFIG.wrapped.stats
    .map(
      (s) => `<article class="stat">
        <p class="stat-label">${s.label}</p>
        <p class="stat-value${s.value.length <= 24 ? " is-tight" : ""}">${s.value}</p>
      </article>`
    )
    .join("");
  const albums = CONFIG.wrapped.albums
    .map(
      (a) => `<figure class="album">
        ${phMarkup(a)}
        <figcaption class="album-cap">${a.caption}</figcaption>
      </figure>`
    )
    .join("");
  return `<section class="wrapped">
    <h1 class="kicker-head">${CONFIG.wrapped.heading}</h1>
    <p class="subhead">${CONFIG.wrapped.subheading}</p>
    <div class="stats">${stats}</div>
    <div class="sound">
      <p class="sound-label">${CONFIG.wrapped.soundtrackLabel}</p>
      <div class="albums">${albums}</div>
    </div>
  </section>`;
}

function renderHighlights() {
  const photo = CONFIG.highlights.photos[photoIndex];
  const dots = CONFIG.highlights.photos
    .map((_, i) => `<button class="dot${i === photoIndex ? " is-on" : ""}" type="button" data-dot="${i}" aria-label="photo ${i + 1}"></button>`)
    .join("");
  return `<section class="highlights">
    <h1 class="kicker-head">${CONFIG.highlights.heading}</h1>
    <p class="subhead">${CONFIG.highlights.subheading}</p>
    <div class="polaroid-row" id="polaroidRow">
      <button class="nav-arrow prev" type="button" data-dir="-1" aria-label="previous photo">
        <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path fill="currentColor" d="M15.5 5 8 12l7.5 7 1.4-1.4L10.8 12l6.1-5.6z"/></svg>
      </button>
      <figure class="polaroid" id="polaroid">
        ${phMarkup(photo)}
        <figcaption class="caption">${photo.caption}</figcaption>
      </figure>
      <button class="nav-arrow next" type="button" data-dir="1" aria-label="next photo">
        <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path fill="currentColor" d="M8.5 5 16 12l-7.5 7-1.4-1.4L13.2 12 7.1 6.4z"/></svg>
      </button>
    </div>
    <div class="dots">${dots}</div>
  </section>`;
}

function renderBucket() {
  const pills = CONFIG.bucket.items
    .map((item, i) => {
      const delay = reduceMotion ? 0 : i * 60;
      return `<button class="pill${checked[i] ? " is-checked" : ""}" type="button" data-pill="${i}" style="animation-delay:${delay}ms">
        <span class="pill-text">${item}</span>
        <span class="pill-marks" aria-hidden="true">
          <span class="mark check">✓</span>
          <span class="mark x">×</span>
        </span>
      </button>`;
    })
    .join("");
  return `<section class="bucket">
    <h1 class="kicker-head">${CONFIG.bucket.heading}</h1>
    <p class="subhead">${CONFIG.bucket.subheading}</p>
    <div class="pills">${pills}</div>
  </section>`;
}

function renderFinale() {
  const paras = CONFIG.finale.paragraphs.map((p) => `<p class="type">${p}</p>`).join("");
  const title = CONFIG.finale.songTitle;
  return `<section class="finale">
    <h1 class="kicker-head">${CONFIG.finale.heading}</h1>
    <p class="subhead">${CONFIG.finale.subheading}</p>
    <div class="player${playing ? " is-playing" : ""}" id="player">
      ${phMarkup(CONFIG.finale.album)}
      <div class="player-meta">
        <div class="marquee"><span class="marquee-track"><span>${title}</span><span>${title}</span></span></div>
        <button class="play" id="playBtn" type="button" aria-label="${playing ? "pause" : "play"}">
          ${playing
            ? `<svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true"><path fill="currentColor" d="M7 5h3.5v14H7zm6.5 0H17v14h-3.5z"/></svg>`
            : `<svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true"><path fill="currentColor" d="M8 5.5v13l11-6.5z"/></svg>`}
        </button>
      </div>
      <div class="vinyl" aria-hidden="true"></div>
    </div>
    <div class="final-letter">
      ${paras}
      <p class="signoff">${CONFIG.finale.signoff}</p>
    </div>
  </section>`;
}

const RENDER = {
  intro: renderIntro,
  letter: renderLetter,
  gifts: renderGifts,
  wrapped: renderWrapped,
  highlights: renderHighlights,
  bucket: renderBucket,
  finale: renderFinale,
};

function bindScreen(name) {
  if (name === "highlights") bindHighlights();
  if (name === "bucket") bindBucket();
  if (name === "finale") bindPlayer();
}

function showStar(name) {
  els.star.hidden = name === "gifts" || name === "finale";
}

async function swapTo(name) {
  els.screen.classList.add("is-out");
  await wait(FADE_OUT);
  els.screen.innerHTML = RENDER[name]();
  bindScreen(name);
  showStar(name);
  els.screen.classList.remove("is-out");
  await wait(FADE_IN);
}

async function playGiftsThen(nextName) {
  await swapTo("gifts");
  await wait(GIFTS_HOLD + (reduceMotion ? 0 : 700));
  await swapTo(nextName);
}

async function advance() {
  if (busy) return;
  busy = true;
  const next = FLOW[step + 1];
  if (!next) {
    busy = false;
    return;
  }
  if (next === "intro" || next === "letter") {
    step += 1;
    await swapTo(next);
  } else {
    step += 1;
    await playGiftsThen(next);
  }
  busy = false;
}

function bindHighlights() {
  const row = document.getElementById("polaroidRow");
  const polaroid = document.getElementById("polaroid");
  let startX = null;
  let sliding = false;

  async function go(dir) {
    if (sliding) return;
    sliding = true;
    const next = (photoIndex + dir + CONFIG.highlights.photos.length) % CONFIG.highlights.photos.length;
    polaroid.classList.add(dir > 0 ? "is-left" : "is-right");
    await wait(SLIDE_MS);
    photoIndex = next;
    const photo = CONFIG.highlights.photos[photoIndex];
    polaroid.innerHTML = `${phMarkup(photo)}<figcaption class="caption">${photo.caption}</figcaption>`;
    polaroid.classList.remove("is-left", "is-right");
    polaroid.classList.add(dir > 0 ? "is-right" : "is-left");
    polaroid.getBoundingClientRect();
    polaroid.classList.remove("is-left", "is-right");
    document.querySelectorAll(".dot").forEach((dot, i) => {
      dot.classList.toggle("is-on", i === photoIndex);
    });
    sliding = false;
  }

  row.querySelectorAll(".nav-arrow").forEach((btn) => {
    btn.addEventListener("click", () => go(Number(btn.dataset.dir)));
  });
  document.querySelectorAll(".dot").forEach((dot) => {
    dot.addEventListener("click", async () => {
      const i = Number(dot.dataset.dot);
      if (i === photoIndex || sliding) return;
      const dir = i > photoIndex ? 1 : -1;
      sliding = true;
      polaroid.classList.add(dir > 0 ? "is-left" : "is-right");
      await wait(SLIDE_MS);
      photoIndex = i;
      const photo = CONFIG.highlights.photos[photoIndex];
      polaroid.innerHTML = `${phMarkup(photo)}<figcaption class="caption">${photo.caption}</figcaption>`;
      polaroid.classList.remove("is-left", "is-right");
      polaroid.classList.add(dir > 0 ? "is-right" : "is-left");
      polaroid.getBoundingClientRect();
      polaroid.classList.remove("is-left", "is-right");
      document.querySelectorAll(".dot").forEach((d, idx) => {
        d.classList.toggle("is-on", idx === photoIndex);
      });
      sliding = false;
    });
  });
  row.addEventListener("pointerdown", (e) => {
    startX = e.clientX;
  });
  row.addEventListener("pointerup", (e) => {
    if (startX == null) return;
    const dx = e.clientX - startX;
    startX = null;
    if (dx > 40) go(-1);
    if (dx < -40) go(1);
  });
}

function bindBucket() {
  document.querySelectorAll(".pill").forEach((pill) => {
    pill.addEventListener("click", () => {
      const i = Number(pill.dataset.pill);
      checked[i] = !checked[i];
      pill.classList.toggle("is-checked", checked[i]);
    });
  });
}

function bindPlayer() {
  const btn = document.getElementById("playBtn");
  const player = document.getElementById("player");
  if (CONFIG.songUrl) {
    els.song.src = CONFIG.songUrl;
  }
  btn.addEventListener("click", async () => {
    playing = !playing;
    player.classList.toggle("is-playing", playing);
    btn.setAttribute("aria-label", playing ? "pause" : "play");
    btn.innerHTML = playing
      ? `<svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true"><path fill="currentColor" d="M7 5h3.5v14H7zm6.5 0H17v14h-3.5z"/></svg>`
      : `<svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true"><path fill="currentColor" d="M8 5.5v13l11-6.5z"/></svg>`;
    if (!CONFIG.songUrl) return;
    try {
      if (playing) await els.song.play();
      else els.song.pause();
    } catch {
      playing = false;
      player.classList.remove("is-playing");
    }
  });
}

function fitStage() {
  const stage = document.getElementById("stage");
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  if (vw <= 430 && vh <= 932) {
    stage.style.width = "100%";
    stage.style.height = "100dvh";
    stage.style.setProperty("--stage-scale", "1");
    return;
  }
  stage.style.width = "430px";
  stage.style.height = "932px";
  const scale = Math.min(vw / 430, vh / 932);
  stage.style.setProperty("--stage-scale", String(scale));
}

function startBokeh() {
  const canvas = els.bokeh;
  const ctx = canvas.getContext("2d");
  const dots = [];
  let raf = 0;

  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }

  function spawn(n) {
    dots.length = 0;
    for (let i = 0; i < n; i += 1) {
      dots.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        r: 8 + Math.random() * 22,
        v: 0.12 + Math.random() * 0.28,
        a: 0.18 + Math.random() * 0.14,
      });
    }
  }

  function frame() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const d of dots) {
      d.y -= d.v;
      if (d.y < -d.r) {
        d.y = canvas.height + d.r;
        d.x = Math.random() * canvas.width;
      }
      const g = ctx.createRadialGradient(d.x, d.y, 0, d.x, d.y, d.r);
      g.addColorStop(0, `rgba(138, 58, 62, ${d.a})`);
      g.addColorStop(1, "rgba(138, 58, 62, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.fill();
    }
    raf = requestAnimationFrame(frame);
  }

  resize();
  spawn(18);
  if (reduceMotion) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const d of dots) {
      ctx.fillStyle = `rgba(138, 58, 62, ${d.a})`;
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    frame();
  }

  window.addEventListener("resize", () => {
    resize();
    fitStage();
    applyStamp();
  });

  return () => cancelAnimationFrame(raf);
}

async function boot() {
  fitStage();
  applyStamp();
  new ResizeObserver(applyStamp).observe(els.card);
  startBokeh();
  els.screen.innerHTML = renderIntro();
  showStar("intro");
  try {
    await document.fonts.ready;
  } catch {
    /* fonts are optional */
  }
  applyStamp();
  await wait(reduceMotion ? 0 : 80);
  els.wrap.classList.add("is-in");
  await wait(reduceMotion ? 0 : 1450);
  busy = false;
}

els.star.addEventListener("click", advance);
boot();
