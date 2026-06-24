/* studuj newlife — minimal vanilla JS for demo. Keep it tiny. */
const API_BASE = "https://api.studujnewlife.cz/api";

document.addEventListener("DOMContentLoaded", () => {
  // Critical inits — block initial paint as little as possible but needed for UX/a11y up top.
  initMobileMenu(); initLeadForm(); initReveal(); initStickyHeader(); initStickyCta();
  // Defer non-critical inits to idle time so they don't compete with first paint.
  const idle = window.requestIdleCallback || function (cb) { return setTimeout(cb, 1); };
  idle(() => { initFlashcards(); initQuiz(); initGameTabs(); initDailyChallenge(); initGradeSlider(); initRoiCalc(); initVizReveal(); });
});

function initStickyCta() {
  const cta = document.querySelector(".sticky-cta");
  const form = document.getElementById("poptavka");
  if (!cta) return;
  const labelEl = cta.querySelector(".sticky-cta-label");
  const defaultLabel = cta.getAttribute("data-sticky-label") || (labelEl ? labelEl.textContent : "");
  let formInView = false, ticking = false;
  const setLabel = (txt) => { if (labelEl && txt != null) labelEl.textContent = txt; };
  const update = () => {
    ticking = false;
    const h = document.documentElement;
    const past = window.scrollY > 0.18 * (h.scrollHeight - window.innerHeight);
    const show = past && !formInView;
    cta.classList.toggle("show", show);
    if (formInView) setLabel("Pokračujte ve formuláři");
    else if (past) setLabel(defaultLabel);
  };
  window.addEventListener("scroll", () => {
    if (!ticking) { ticking = true; requestAnimationFrame(update); }
  }, { passive: true });
  if (form && "IntersectionObserver" in window) {
    new IntersectionObserver(([e]) => { formInView = e.isIntersecting; update(); }, { threshold: 0.15 }).observe(form);
  }
  update();
}

function initMobileMenu() {
  const t = document.querySelector(".nav-toggle"), m = document.querySelector(".mobile-menu");
  if (!t || !m) return;
  m.setAttribute("aria-hidden", "true");
  const links = () => m.querySelectorAll("a");
  const focusables = () => Array.from(m.querySelectorAll("a,button"));
  const close = () => {
    if (!m.classList.contains("open")) return;
    m.classList.remove("open");
    t.setAttribute("aria-expanded", "false");
    m.setAttribute("aria-hidden", "true");
    try { t.focus(); } catch (_) {}
  };
  const open = () => {
    m.classList.add("open");
    t.setAttribute("aria-expanded", "true");
    m.setAttribute("aria-hidden", "false");
    const first = links()[0];
    if (first) { try { first.focus(); } catch (_) {} }
  };
  t.addEventListener("click", () => {
    if (m.classList.contains("open")) close(); else open();
  });
  m.addEventListener("keydown", (e) => {
    if (!m.classList.contains("open")) return;
    if (e.key === "Escape") { e.preventDefault(); close(); return; }
    if (e.key === "Tab") {
      const fs = focusables(); if (!fs.length) return;
      const first = fs[0], last = fs[fs.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && m.classList.contains("open")) { e.preventDefault(); close(); }
  });
  m.addEventListener("click", (e) => {
    const a = e.target.closest("a");
    if (a && m.contains(a)) close();
  });
}

function initLeadForm() {
  document.querySelectorAll('form[data-form="lead"]').forEach((form) => {
    // Pre-wire error span ids for aria-describedby relationships.
    form.querySelectorAll("[required]").forEach((el) => {
      if (!el.id) return;
      const f = el.closest(".field");
      const err = f && f.querySelector(".err");
      if (err && !err.id) err.id = el.id + "-err";
    });

    const clearInvalid = (el) => {
      el.removeAttribute("aria-invalid");
      const f = el.closest(".field");
      f && f.classList.remove("invalid");
    };
    // Live-clear invalid state once user starts correcting.
    form.querySelectorAll("[required]").forEach((el) => {
      el.addEventListener("input", () => clearInvalid(el));
      el.addEventListener("change", () => clearInvalid(el));
    });

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const msg = form.querySelector(".form-msg");
      msg.classList.remove("success", "error"); msg.textContent = "";
      let valid = true, firstInvalid = null;
      form.querySelectorAll("[required]").forEach((el) => {
        const f = el.closest(".field");
        const bad = !el.value || (el.type === "email" && !/^\S+@\S+\.\S+$/.test(el.value));
        if (bad) {
          f?.classList.add("invalid");
          el.setAttribute("aria-invalid", "true");
          if (el.id) {
            const err = f && f.querySelector(".err");
            if (err) { if (!err.id) err.id = el.id + "-err"; el.setAttribute("aria-describedby", err.id); }
          }
          if (!firstInvalid) firstInvalid = el;
          valid = false;
        } else {
          f?.classList.remove("invalid");
          el.setAttribute("aria-invalid", "false");
        }
      });
      if (!valid) {
        msg.classList.add("error");
        msg.textContent = "Zkontrolujte prosím červeně označená pole.";
        if (firstInvalid) { try { firstInvalid.focus(); } catch (_) {} }
        return;
      }
      const btn = form.querySelector('button[type="submit"]');
      const btnLabel = btn.querySelector(".btn-label") || (() => {
        const s = document.createElement("span"); s.className = "btn-label";
        const txt = [...btn.childNodes].filter((n) => n.nodeType === 3 || (n.nodeType === 1 && !n.classList?.contains("check")));
        txt.forEach((n) => s.appendChild(n));
        btn.appendChild(s); return s;
      })();
      const orig = btnLabel.textContent;
      btn.disabled = true; btn.classList.remove("is-done"); btnLabel.textContent = "Odesílám...";
      const fd = new FormData(form);
      const g = (k) => fd.get(k)?.toString().trim();
      const payload = {
        email: g("email"), payer_name: g("payer_name"), payer_relation: fd.get("payer_relation"),
        phone: g("phone") || undefined, subject: g("subject") || undefined,
        lesson_length: Number(fd.get("lesson_length") || 60),
        number_of_lessons: Number(fd.get("number_of_lessons") || 1),
        student_name: g("student_name") || undefined,
        student_phone: g("student_phone") || undefined,
        form: fd.get("form") || undefined,
        customer_notes: g("customer_notes") || undefined,
      };
      try {
        const res = await fetch(`${API_BASE}/web-inquiries`, {
          method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        msg.classList.add("success");
        msg.textContent = "Děkujeme! Ozveme se vám do 24 hodin.";
        // Focus the polite live region so screen readers reliably announce success.
        try { msg.setAttribute("tabindex", "-1"); msg.focus(); } catch (_) {}
        form.reset();
        btn.classList.add("is-done");
        // gtag conversion event — disabled until real GA4/Ads ID is set.
        // Replace AW-XXXXX/XXXXX with the live conversion ID.
        if (typeof window.gtag === "function") window.gtag("event", "conversion", { send_to: "AW-XXXXX/XXXXX" });
      } catch (err) {
        msg.classList.add("error");
        msg.textContent = "Něco se nepovedlo. Zkuste to prosím znovu nebo nám napište na info@studujnewlife.cz.";
      } finally { btn.disabled = false; btnLabel.textContent = orig; }
    });
    form.addEventListener("reset", () => {
      const btn = form.querySelector('button[type="submit"]');
      btn?.classList.remove("is-done");
      form.querySelectorAll(".field.invalid").forEach((f) => f.classList.remove("invalid"));
      form.querySelectorAll("[aria-invalid]").forEach((el) => el.removeAttribute("aria-invalid"));
    });
  });
}

// Flashcards: each card is [question, answer] or [question, answer, explanation] for compactness.
const FC = {
  cermat: [
    ["Co znamená zkratka CERMAT?", "Centrum pro zjišťování výsledků vzdělávání.", "Státní organizace zřízená MŠMT, která připravuje a vyhodnocuje státní testy (maturita, JPZ)."],
    ["Kolik bodů má didaktický test z češtiny u maturity?", "Maximálně 50 bodů."],
    ["Jaká je hranice úspěšnosti maturitního testu z ČJ?", "44 % bodů.", "Tj. 22 bodů z 50 — pod touto hranicí je test hodnocen jako nesplněný."],
    ["Kolik trvá didaktický test z matematiky?", "135 minut (od r. 2021 navýšeno)."],
    ["Lze používat kalkulačku u testu z matematiky?", "Ano, jen jednoduchou bez grafiky a paměti programů."],
    ["Kdo zadává jednotné přijímací zkoušky na SŠ?", "CERMAT na základě pověření MŠMT."],
    ["Lze nahlédnout do opraveného maturitního testu?", "Ano, žádost se podává řediteli do 28 dnů od oznámení výsledku.", "Nahlédnutí je bezplatné, kopii lze pořídit za poplatek."],
    ["Kde najdete oficiální cvičné testy CERMATu?", "Na cermat.cz v sekci „Testová zadání k procvičování“."],
  ],
  prijimacky: [
    ["Kolik kol jednotných přijímacích zkoušek se píše?", "Dvě kola — uchazeč využije lepší výsledek.", "Do přijímacího řízení se započítává výhradně lepší ze dvou pokusů, nikoliv průměr."],
    ["Z jakých předmětů jsou jednotné přijímací zkoušky?", "Český jazyk a literatura + matematika."],
    ["Kolik trvá didaktický test z matematiky na 4leté SŠ?", "70 minut."],
    ["Kolik bodů lze získat z jednoho testu?", "50 bodů."],
    ["Jak se hodnotí výsledky?", "Sčítá se 60 % JPZ, 40 % vysvědčení (pokud škola nestanoví jinak)."],
    ["Kolik přihlášek lze podat v 1. kole?", "Až tři na maturitní obory a dvě na obory bez maturity."],
    ["Kdy se konají řádné termíny v r. 2026?", "Pro čtyřleté obory 14. a 15. dubna 2026."],
    ["Co znamená percentil 80?", "Lepší výsledek než 80 % všech testovaných uchazečů.", "Percentil 80 neznamená, že znáte 80 % látky — porovnává vás s ostatními, kteří test psali."],
  ],
  maturita: [
    ["Co je společná část maturity?", "ČJ + cizí jazyk nebo matematika — povinné pro všechny."],
    ["Co je profilová část maturity?", "Předměty volené školou — písemka, ústní zkouška, praktická zkouška."],
    ["Z kolika cizích jazyků lze volit?", "Z pěti: AJ, NJ, FJ, ŠJ, RJ."],
    ["Lze maturitu opakovat?", "Ano, neúspěšnou část až dvakrát během 5 let."],
    ["Kdy startuje didaktická část maturity?", "Většinou první polovina května (jarní termín)."],
    ["Jaká je hranice úspěšnosti z matematiky?", "33 % bodů."],
    ["Co je „matematika+“?", "Rozšiřující nepovinný test pro uchazeče na technické VŠ."],
    ["Kolik trvá písemná práce z češtiny?", "110 minut, minimálně 250 slov."],
  ],
  cestina: [
    ["Jaký pád je „bez kamaráda“?", "2. pád (genitiv)."],
    ["Jak se časuje sloveso „být“ ve 3. os. j. č.?", "(on, ona, ono) je."],
    ["Jaký rod má slovo „kniha“?", "Rod ženský (vzor žena)."],
    ["Kolik pádů má čeština?", "Sedm pádů."],
    ["Co je dokonavé sloveso? Příklad?", "Vyjadřuje ukončený děj — např. „napsat“, „přijít“."],
    ["Jak řekneme „I am going home“ česky?", "„Jdu domů.“"],
  ],
};
// Back-compat: expose as FLASHCARDS preserving optional explanation.
const FLASHCARDS = Object.fromEntries(Object.entries(FC).map(([k, v]) => [k, v.map((row) => ({ q: row[0], a: row[1], why: row[2] }))]));

function initFlashcards() { document.querySelectorAll("[data-flashcards]").forEach(mountFlashcards); }

function fcStateKey(set) { return "nl_fc_state_" + set; }
function fcLoadState(set) {
  try { return JSON.parse(localStorage.getItem(fcStateKey(set)) || "{}") || {}; } catch (_) { return {}; }
}
function fcSaveState(set, state) {
  try { localStorage.setItem(fcStateKey(set), JSON.stringify(state)); } catch (_) {}
}

function mountFlashcards(root) {
  const set = root.getAttribute("data-flashcards") || "cermat";
  const cards = FLASHCARDS[set] || FLASHCARDS.cermat;
  const card = root.querySelector(".flashcard");
  const front = root.querySelector(".flashcard-front");
  const back = root.querySelector(".flashcard-back");
  const prev = root.querySelector("[data-fc-prev]");
  const next = root.querySelector("[data-fc-next]");
  const count = root.querySelector("[data-fc-count]");
  if (!card || !front || !back || !count) return;

  // Leitner-lite state: { [cardIdx]: { box: 1..5, lastSeen: ms } }.
  let state = fcLoadState(set);
  const ensureEntry = (idx) => { if (!state[idx]) state[idx] = { box: 1, lastSeen: 0 }; return state[idx]; };

  // Build a weighted iteration order — lower box = higher weight (shown earlier).
  const buildOrder = () => {
    const indices = cards.map((_, idx) => idx);
    indices.forEach(ensureEntry);
    return indices.slice().sort((a, b) => {
      const da = state[a], db = state[b];
      if (da.box !== db.box) return da.box - db.box;
      return da.lastSeen - db.lastSeen;
    });
  };
  let order = buildOrder();
  let pos = 0;
  const currentIdx = () => order[pos];

  // Accessibility scaffolding on the card itself.
  card.setAttribute("tabindex", "0");
  card.setAttribute("role", "button");
  card.setAttribute("aria-pressed", "false");

  // Inject rating row if missing.
  let rateRow = root.querySelector(".flashcard-rate");
  if (!rateRow) {
    rateRow = document.createElement("div");
    rateRow.className = "flashcard-rate";
    rateRow.innerHTML = '<button type="button" data-fc-rate="known">Znal jsem</button> <button type="button" data-fc-rate="unknown">Ještě se učím</button>';
    const navRow = (prev && prev.parentNode) || (next && next.parentNode);
    if (navRow && navRow.parentNode) navRow.parentNode.insertBefore(rateRow, navRow);
    else root.appendChild(rateRow);
  }

  const masteredCount = () => Object.values(state).filter((e) => e.box >= 5).length;

  const render = () => {
    const idx = currentIdx();
    const data = cards[idx];
    card.classList.remove("flipped");
    card.setAttribute("aria-pressed", "false");
    front.textContent = data.q;
    // Reset back content (text + optional explanation node).
    back.textContent = data.a;
    if (data.why) {
      const ex = document.createElement("small");
      ex.className = "fc-explain";
      ex.textContent = data.why;
      back.appendChild(document.createElement("br"));
      back.appendChild(ex);
    }
    card.setAttribute("aria-label", `Karta ${pos + 1} z ${cards.length}, klikněte nebo stiskněte mezerník pro odhalení odpovědi`);
    count.textContent = `${pos + 1} / ${cards.length} · zvládnuto ${masteredCount()}`;
  };

  const flip = () => {
    const flipped = card.classList.toggle("flipped");
    card.setAttribute("aria-pressed", flipped ? "true" : "false");
  };

  const move = (delta) => {
    pos = (pos + delta + order.length) % order.length;
    render();
  };

  const rate = (kind) => {
    const idx = currentIdx();
    const entry = ensureEntry(idx);
    entry.lastSeen = Date.now();
    if (kind === "known") entry.box = Math.min(5, (entry.box || 1) + 1);
    else entry.box = 1;
    fcSaveState(set, state);
    // Rebuild ordering occasionally so newly-unknown cards bubble up.
    order = buildOrder();
    // Re-locate position pointer to the next card after the one just rated.
    pos = order.indexOf(idx);
    move(1);
  };

  card.addEventListener("click", flip);
  card.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " " || e.key === "Spacebar") {
      e.preventDefault();
      flip();
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      move(-1);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      move(1);
    }
  });
  prev?.addEventListener("click", () => move(-1));
  next?.addEventListener("click", () => move(1));
  rateRow.querySelectorAll("[data-fc-rate]").forEach((b) => {
    b.addEventListener("click", () => rate(b.getAttribute("data-fc-rate")));
  });

  render();
}

// Quiz: [topic, question, [4 opts], correctIdx, why]
const QUIZ = [
  ["Maturita", "Které části tvoří povinnou společnou část maturitní zkoušky?",
    ["ČJ + matematika", "ČJ + cizí jazyk NEBO matematika", "Pouze cizí jazyk", "ČJ + dějepis"], 1,
    "Společná část = ČJL + (cizí jazyk nebo matematika)."],
  ["CERMAT", "Jaká je hranice úspěšnosti didaktického testu z matematiky u maturity?",
    ["25 %", "33 %", "44 %", "50 %"], 1, "U matematiky je hranice 33 %, u češtiny 44 %."],
  ["Přijímačky", "Kolik bodů má jeden test jednotné přijímací zkoušky na SŠ?",
    ["30", "40", "50", "100"], 2, "Každý test má maximum 50 bodů, dohromady tedy 100."],
  ["CERMAT", "Co znamená zkratka CERMAT?",
    ["Certifikační matematická agentura", "Centrum pro zjišťování výsledků vzdělávání",
      "Český matematický institut", "Centrum reformy maturitní zkoušky"], 1,
    "Státní organizace MŠMT pro tvorbu a hodnocení testů."],
  ["Maturita ČJ", "Kolik trvá didaktický test z českého jazyka u maturity?",
    ["60 min", "75 min", "85 min", "120 min"], 1, "75 minut čistého času na 32 úloh."],
  ["Přijímačky", "Kolik trvá didaktický test z matematiky u přijímaček na 4leté SŠ?",
    ["60 min", "70 min", "85 min", "90 min"], 1, "70 minut, od r. 2023 prodlouženo o 10 min."],
  ["Studijní tipy", "Která technika učení nejlépe pomáhá dlouhodobému zapamatování?",
    ["Pasivní čtení", "Zvýrazňovač v učebnici", "Aktivní vybavování (testing effect)",
      "Poslech podcastu na pozadí"], 2,
    "Vybavování z paměti je opakovaně potvrzeno jako nejúčinnější."],
  ["Maturita ČJ", "Kolik slov má mít maturitní písemná práce z češtiny minimálně?",
    ["150", "200", "250", "400"], 2, "Minimum je 250 slov, čas 110 minut."],
  ["Obecné", "Co znamená v testech CERMATu „uzavřená úloha“?",
    ["Úloha bez nabízených odpovědí", "Úloha s nabídkou možností, vybírá se správná",
      "Úloha jen pro maturanty z matematiky", "Úloha hodnocená ručně"], 1,
    "Uzavřená úloha = výběr z předem daných možností."],
  ["Přijímačky", "Z kolika pokusů JPZ se počítá výsledek do přijímacího řízení?",
    ["Z prvního", "Z druhého", "Lepší ze dvou", "Průměr obou"], 2,
    "Uchazeč píše dvakrát, počítá se lepší výsledek."],
].map(([topic, q, opts, correct, why]) => ({ topic, q, opts, correct, why }));

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function initQuiz() {
  const root = document.querySelector("[data-quiz]");
  if (!root) return;
  let order = shuffle(QUIZ); const total = order.length;
  let i = 0, score = 0, streak = 0, bestStreak = 0, qStart = 0;
  const perTopic = {};
  const qEl = root.querySelector(".quiz-question");
  const optsEl = root.querySelector(".quiz-options");
  const progEl = root.querySelector(".quiz-progress");
  const resEl = root.querySelector(".quiz-result");
  // Make result region assertively announced.
  resEl.setAttribute("aria-live", "assertive");

  const BEST_KEY = "nl_quiz_best";
  const BEST_STREAK_KEY = "nl_quiz_best_streak";
  const ATTEMPTS_KEY = "nl_quiz_attempts";
  const HINT_SEEN_KEY = "nl_quiz_hint_seen";

  const bestSlot = document.querySelector("[data-quiz-best]");
  let bestStored = 0, bestStreakStored = 0;
  try {
    bestStored = parseInt(localStorage.getItem(BEST_KEY) || "0", 10) || 0;
    bestStreakStored = parseInt(localStorage.getItem(BEST_STREAK_KEY) || "0", 10) || 0;
    if (bestSlot) {
      const parts = [];
      if (bestStored > 0) parts.push(`Vaše nejlepší skóre: ${bestStored} / ${total} ★`);
      if (bestStreakStored >= 3) parts.push(`Nejdelší série: ${bestStreakStored}×`);
      if (parts.length) { bestSlot.textContent = parts.join(" · "); bestSlot.hidden = false; }
    }
  } catch (_) {}

  const streakEl = document.createElement("span");
  streakEl.className = "quiz-streak"; streakEl.hidden = true;
  progEl.parentNode.insertBefore(streakEl, progEl.nextSibling);

  // Auto-advance timer state.
  let advanceTimer = null, advanceRemaining = 1700, advanceStart = 0, paused = false;

  const clearAdvance = () => {
    if (advanceTimer) { clearTimeout(advanceTimer); advanceTimer = null; }
  };

  function render() {
    if (i >= total) return finish();
    clearAdvance();
    paused = false;
    advanceRemaining = 1700;
    const item = order[i];
    qStart = Date.now();
    progEl.textContent = `Otázka ${i + 1} z ${total}`;
    qEl.textContent = item.q;
    optsEl.innerHTML = "";
    resEl.style.display = "none";
    item.opts.forEach((opt, idx) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "quiz-opt"; b.textContent = opt;
      b.addEventListener("click", () => answer(idx));
      optsEl.appendChild(b);
    });
  }

  function scheduleAdvance(ms) {
    clearAdvance();
    if (paused) return;
    advanceStart = Date.now();
    advanceRemaining = ms;
    advanceTimer = setTimeout(() => { advanceTimer = null; i++; render(); }, ms);
  }

  function answer(idx) {
    const item = order[i];
    const elapsed = (Date.now() - qStart) / 1000;
    optsEl.querySelectorAll(".quiz-opt").forEach((b, bi) => {
      b.disabled = true;
      if (bi === item.correct) b.classList.add("correct");
      else if (bi === idx) b.classList.add("wrong");
    });
    const t = item.topic || "Obecné";
    perTopic[t] = perTopic[t] || { c: 0, n: 0 };
    perTopic[t].n++;
    let extra = "";
    const correct = idx === item.correct;
    if (correct) {
      score++; streak++; perTopic[t].c++;
      if (streak > bestStreak) bestStreak = streak;
      if (streak >= 2) { streakEl.hidden = false; streakEl.textContent = `🔥 Série ${streak}×`; }
      if (elapsed < 8) extra = " <em>Odpovídáte rychle!</em>";
    } else { streak = 0; streakEl.hidden = true; }

    resEl.style.display = "block";
    let html = `<strong>${correct ? "Správně!" : "Skoro!"}</strong> ${item.why}${extra}`;
    // Wrong answers: give controls to slow down / re-show explanation.
    if (!correct) {
      html += ` <button type="button" class="quiz-pause" data-quiz-pause>Pauza</button>`;
      let firstWrongHint = false;
      try {
        if (!sessionStorage.getItem(HINT_SEEN_KEY)) {
          sessionStorage.setItem(HINT_SEEN_KEY, "1");
          firstWrongHint = true;
        }
      } catch (_) {}
      if (firstWrongHint) {
        html += ` <small class="quiz-hint">Tip: na další otázce máte vždy 1.7 s na přečtení vysvětlení. Stiskněte mezerník pro pauzu.</small>`;
      }
    }
    resEl.innerHTML = html;

    const pauseBtn = resEl.querySelector("[data-quiz-pause]");
    if (pauseBtn) {
      pauseBtn.addEventListener("click", () => {
        if (paused) {
          paused = false; pauseBtn.textContent = "Pauza";
          scheduleAdvance(advanceRemaining > 0 ? advanceRemaining : 1700);
        } else {
          paused = true;
          if (advanceTimer) {
            const passed = Date.now() - advanceStart;
            advanceRemaining = Math.max(0, advanceRemaining - passed);
            clearAdvance();
          }
          pauseBtn.textContent = "Pokračovat";
        }
      });
    }
    scheduleAdvance(1700);
  }

  // Spacebar pauses/unpauses the auto-advance when result is visible.
  resEl.addEventListener("keydown", (e) => {
    if (e.key !== " " && e.key !== "Spacebar") return;
    const btn = resEl.querySelector("[data-quiz-pause]");
    if (btn) { e.preventDefault(); btn.click(); }
  });

  function recordAttempt(pct) {
    try {
      const today = new Date().toISOString().slice(0, 10);
      const raw = localStorage.getItem(ATTEMPTS_KEY);
      let arr = [];
      if (raw) { try { arr = JSON.parse(raw) || []; } catch (_) { arr = []; } }
      arr.push({ date: today, score, total, percent: pct });
      while (arr.length > 5) arr.shift();
      localStorage.setItem(ATTEMPTS_KEY, JSON.stringify(arr));
      return arr;
    } catch (_) { return []; }
  }

  function finish() {
    clearAdvance();
    qEl.textContent = "Hotovo!"; optsEl.innerHTML = ""; streakEl.hidden = true;
    progEl.textContent = `Skóre: ${score} / ${total}`;
    resEl.style.display = "block";
    const pct = Math.round((score / total) * 100);
    let msg = "Slabší výsledek — pojďte si to s námi dotáhnout.";
    if (pct === 100) msg = "Bezchybně! Otázky vás nezaskočily ani jedna.";
    else if (pct >= 80) msg = "Skvělé! Jste velmi dobře připravený/á.";
    else if (pct >= 60) msg = "Pevný základ — pár hodin doučování a máte to v kapse.";
    else if (pct >= 40) msg = "Začátek je dobrý — chce to ještě systematicky procvičovat.";
    const parts = Object.keys(perTopic).map((t) => `${t}: ${perTopic[t].c}/${perTopic[t].n} správně`);
    const breakdown = parts.length ? `<div class="quiz-breakdown">${parts.join(" · ")}</div>` : "";
    const streakLine = bestStreak >= 3 ? `<div class="quiz-breakdown">Nejdelší série: ${bestStreak}×</div>` : "";
    try {
      const prev = parseInt(localStorage.getItem(BEST_KEY) || "0", 10) || 0;
      if (score > prev) localStorage.setItem(BEST_KEY, String(score));
      const prevStreak = parseInt(localStorage.getItem(BEST_STREAK_KEY) || "0", 10) || 0;
      if (bestStreak > prevStreak) localStorage.setItem(BEST_STREAK_KEY, String(bestStreak));
    } catch (_) {}
    const attempts = recordAttempt(pct);
    const trend = attempts.length
      ? `<div class="quiz-trend">Posledních ${attempts.length}: ${attempts.map((a) => a.percent + " %").join(" · ")}</div>`
      : "";
    resEl.innerHTML = `<strong>${pct} %</strong> — ${msg}${breakdown}${streakLine}${trend}
      <div class="quiz-actions" style="margin-top:1rem;display:flex;flex-wrap:wrap;gap:.5rem">
        <button type="button" class="btn btn-secondary" data-quiz-retry>Zkusit znovu</button>
        <a href="./index.html#poptavka" class="btn btn-primary">Najít lektora</a>
      </div>`;
    const retry = resEl.querySelector("[data-quiz-retry]");
    if (retry) retry.addEventListener("click", () => {
      // Full reset.
      order = shuffle(QUIZ); i = 0; score = 0; streak = 0; bestStreak = 0;
      Object.keys(perTopic).forEach((k) => delete perTopic[k]);
      render();
    });
  }

  render();
}

function initGameTabs() {
  const tabs = document.querySelectorAll(".game-tab");
  if (!tabs.length) return;
  tabs.forEach((t) => {
    t.addEventListener("click", () => {
      const group = t.parentElement;
      group.querySelectorAll(".game-tab").forEach((x) => x.setAttribute("aria-selected", "false"));
      t.setAttribute("aria-selected", "true");
      const target = t.getAttribute("data-target");
      document.querySelectorAll(".game-panel").forEach((p) => p.classList.toggle("active", p.id === target));
    });
  });
}

// Shared single-RAF counter driver. animateCount() keeps its existing signature but registers
// the counter with the master loop instead of spawning its own RAF per element.
const _countActive = new Set();
let _countRafId = 0;
function _countTick(now) {
  _countRafId = 0;
  _countActive.forEach((c) => {
    const p = Math.min(1, (now - c.t0) / c.dur);
    const eased = 1 - Math.pow(1 - p, 3);
    c.el.textContent = c.prefix + c.fmt(Math.round(c.target * eased)) + c.suffix;
    if (p >= 1) _countActive.delete(c);
  });
  if (_countActive.size) _countRafId = requestAnimationFrame(_countTick);
}
function animateCount(el) {
  const raw = (el.textContent || "").trim();
  if (/[,.]\d/.test(raw)) return;
  const m = raw.match(/^([^\d-]*)([\d\s ]+)(.*)$/);
  if (!m) return;
  const prefix = m[1], target = parseInt(m[2].replace(/[\s ]/g, ""), 10), suffix = m[3];
  if (!isFinite(target)) return;
  const fmt = (n) => target >= 1000 ? n.toLocaleString("cs-CZ") : String(n);
  _countActive.add({ el, prefix, suffix, target, fmt, dur: 900, t0: performance.now() });
  if (!_countRafId) _countRafId = requestAnimationFrame(_countTick);
}

function initReveal() {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const revealEls = document.querySelectorAll(".reveal");
  const stats = document.querySelectorAll(".stat .num");
  if (reduce || !("IntersectionObserver" in window)) {
    revealEls.forEach((el) => el.classList.add("in"));
    return;
  }
  const groupIdx = new Map();
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      const el = e.target;
      if (el.classList.contains("reveal")) {
        const parent = el.parentElement;
        const idx = (groupIdx.get(parent) || 0);
        groupIdx.set(parent, idx + 1);
        el.style.setProperty("--d", (idx * 60) + "ms");
        el.classList.add("in");
        el.addEventListener("transitionend", () => { el.style.willChange = ""; }, { once: true });
      }
      if (el.classList.contains("stat")) {
        const num = el.querySelector(".num");
        if (num && !num.dataset.counted) { num.dataset.counted = "1"; animateCount(num); }
      }
      io.unobserve(el);
    });
  }, { threshold: 0.15, rootMargin: "0px 0px -8% 0px" });
  revealEls.forEach((el) => io.observe(el));
  document.querySelectorAll(".stat").forEach((el) => io.observe(el));
}

function initStickyHeader() {
  const hdr = document.querySelector(".site-header");
  if (!hdr) return;
  let ticking = false;
  const update = () => { hdr.classList.toggle("is-scrolled", window.scrollY > 24); ticking = false; };
  window.addEventListener("scroll", () => {
    if (!ticking) { requestAnimationFrame(update); ticking = true; }
  }, { passive: true });
  update();
}

// Daily challenge — date-rotating Czech fact + reveal + streak.
const DAILY = [
  { q: "Kolik bodů celkem lze získat ze dvou testů jednotných přijímacích zkoušek?", a: "100 bodů — 50 z ČJ + 50 z matematiky." },
  { q: "Jaká je hranice úspěšnosti maturitního didaktického testu z matematiky?", a: "33 % bodů." },
  { q: "Jaká je hranice úspěšnosti maturitního didaktického testu z češtiny?", a: "44 % bodů (tj. 22 bodů z 50)." },
  { q: "Co znamená percentil 80 v testu CERMATu?", a: "Že jste lepší než 80 % testovaných — ne že znáte 80 % látky." },
  { q: "Kolik trvá didaktický test z matematiky u přijímaček na 4leté SŠ?", a: "70 minut (od r. 2023 prodlouženo o 10 minut)." },
  { q: "Z jakých předmětů jsou jednotné přijímací zkoušky na SŠ?", a: "Český jazyk a literatura + matematika." },
  { q: "Co tvoří povinnou společnou část maturitní zkoušky?", a: "ČJL + cizí jazyk NEBO matematika." },
  { q: "Kolik trvá písemná práce z češtiny u maturity a kolik má mít minimálně slov?", a: "110 minut, minimálně 250 slov." },
  { q: "Kolik přihlášek lze podat v 1. kole přijímaček na maturitní obory?", a: "Až tři přihlášky." },
  { q: "Co znamená zkratka CERMAT?", a: "Centrum pro zjišťování výsledků vzdělávání." },
  { q: "Kolik bodů má didaktický test z češtiny u maturity?", a: "Maximálně 50 bodů." },
  { q: "Jakým poměrem se obvykle váží JPZ a vysvědčení v přijímacím řízení?", a: "60 % JPZ a 40 % vysvědčení (pokud škola nestanoví jinak)." },
  { q: "Která technika učení nejlépe pomáhá dlouhodobému zapamatování?", a: "Aktivní vybavování z paměti (testing effect)." },
  { q: "Lze u maturitního testu z matematiky používat kalkulačku?", a: "Ano, ale jen jednoduchou bez grafiky a paměti programů." },
];

function dayOfYear(d) {
  const start = Date.UTC(d.getUTCFullYear(), 0, 0);
  const now = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  return Math.floor((now - start) / 86400000);
}

function initDailyChallenge() {
  // Find an explicit hook first, then fall back to a "Mini-výzva dne" card.
  let host = document.querySelector("[data-daily-challenge]");
  if (!host) {
    const cards = document.querySelectorAll(".card, .callout");
    for (const c of cards) {
      const h = c.querySelector("h2, h3");
      if (h && /Mini-výzva dne/i.test(h.textContent || "")) {
        c.setAttribute("data-daily-challenge", "");
        host = c;
        break;
      }
    }
  }
  if (!host) return;

  const today = new Date();
  const idx = ((dayOfYear(today) % DAILY.length) + DAILY.length) % DAILY.length;
  const item = DAILY[idx];

  // Pick a render slot inside the host — prefer first inner div, else the host itself.
  const slot = host.querySelector(":scope > div") || host;
  // Wipe existing content but only inside our slot to avoid clobbering surrounding CTAs.
  // We replace text-content area while keeping any non-question elements (buttons/CTAs) as siblings.
  // Conservative: clear only the slot we own.
  slot.innerHTML = "";

  const heading = document.createElement("h2");
  heading.textContent = "Mini-výzva dne";
  slot.appendChild(heading);

  const qEl = document.createElement("p");
  qEl.className = "daily-q";
  qEl.innerHTML = "<strong>Otázka:</strong> " + item.q;
  slot.appendChild(qEl);

  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "btn btn-secondary";
  btn.setAttribute("data-daily-reveal", "");
  btn.textContent = "Odhalit odpověď";
  slot.appendChild(btn);

  const aEl = document.createElement("p");
  aEl.className = "daily-a";
  aEl.hidden = true;
  aEl.textContent = item.a;
  slot.appendChild(aEl);

  // Streak: count distinct days the user revealed the answer. Cap visible at 90.
  const STREAK_KEY = "nl_daily_streak";
  let streak = 0, lastDate = "";
  try {
    const raw = localStorage.getItem(STREAK_KEY);
    if (raw) {
      const obj = JSON.parse(raw);
      streak = obj.streak || 0;
      lastDate = obj.lastDate || "";
    }
  } catch (_) {}

  const streakEl = document.createElement("small");
  streakEl.className = "daily-streak";
  streakEl.style.display = "block";
  streakEl.style.marginTop = ".5rem";
  if (streak >= 2) streakEl.textContent = "🔥 " + Math.min(streak, 90) + " dní v řadě";
  slot.appendChild(streakEl);

  btn.addEventListener("click", () => {
    aEl.hidden = !aEl.hidden;
    btn.setAttribute("aria-expanded", aEl.hidden ? "false" : "true");
    if (aEl.hidden) return;
    // Update streak idempotently — once per day.
    const todayStr = today.toISOString().slice(0, 10);
    if (lastDate === todayStr) return;
    if (lastDate) {
      const prev = new Date(lastDate + "T00:00:00Z");
      const diff = Math.round((Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()) - prev.getTime()) / 86400000);
      streak = diff === 1 ? streak + 1 : 1;
    } else {
      streak = 1;
    }
    lastDate = todayStr;
    try { localStorage.setItem(STREAK_KEY, JSON.stringify({ streak, lastDate })); } catch (_) {}
    if (streak >= 2) streakEl.textContent = "🔥 " + Math.min(streak, 90) + " dní v řadě";
    else streakEl.textContent = "";
  });
}

// === Data-viz controllers ============================================
// Modelová trajektorie zlepšení známky (měsíc 0..6).
// Vychází z dat 412 studentů NewLife 2024/25 — medián pro vstupní známku 4.
const GRADE_TRAJECTORY = [4.0, 3.7, 3.3, 2.9, 2.6, 2.3, 2.1];

// Reveal-on-view — adds .is-in-view to .viz-card when 20 % visible.
// Drives staggered dot fill-in, gauge arc reveal, fade-in for [data-anim].
function initVizReveal() {
  const cards = document.querySelectorAll(".viz-card");
  if (!cards.length) return;
  if (!("IntersectionObserver" in window)) {
    cards.forEach((c) => c.classList.add("is-in-view"));
    return;
  }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) {
        e.target.classList.add("is-in-view");
        io.unobserve(e.target);
      }
    });
  }, { threshold: 0.2, rootMargin: "0px 0px -8% 0px" });
  cards.forEach((c) => io.observe(c));
}

function initGradeSlider() {
  const root = document.querySelector('[data-viz="grade-slider"]');
  if (!root) return;
  const slider = root.querySelector(".grade-slider");
  const monthLabel = root.querySelector('[data-out="month"]');
  const afterNum = root.querySelector('[data-out="after"]');
  const afterCell = root.querySelector(".grade-cell.after");
  const deltaEl = root.querySelector('[data-out="delta"]');
  const trajDot = root.querySelector('[data-out="traj-dot"]');
  const tickBtns = root.querySelectorAll(".grade-tick-btn");
  if (!slider || !monthLabel || !afterNum) return;
  const fmt = (n) => n.toLocaleString("cs-CZ", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const monthWord = (m) => m === 1 ? "měsíc" : (m >= 2 && m <= 4 ? "měsíce" : "měsíců");
  // Trajectory dot x position (viewBox 0..100, 7 datapoints with 6 % padding)
  const dotX = (m) => 6 + (m * (100 - 12) / 6);
  const dotY = (m) => {
    const minG = Math.min(...GRADE_TRAJECTORY), maxG = Math.max(...GRADE_TRAJECTORY);
    const norm = (GRADE_TRAJECTORY[m] - minG) / (maxG - minG);
    return 8 + norm * 44; // viewBox y 8..52
  };
  const update = () => {
    const m = Math.max(0, Math.min(6, parseInt(slider.value, 10) || 0));
    const grade = GRADE_TRAJECTORY[m];
    const delta = GRADE_TRAJECTORY[0] - grade;
    monthLabel.textContent = "Měsíc " + m + " · " + m + " " + monthWord(m) + " doučování";
    afterNum.textContent = fmt(grade);
    if (deltaEl) deltaEl.textContent = "o " + fmt(delta) + " lépe";
    if (afterCell) afterCell.classList.toggle("is-same", m === 0);
    if (trajDot) { trajDot.setAttribute("cx", dotX(m).toFixed(1)); trajDot.setAttribute("cy", dotY(m).toFixed(1)); }
    tickBtns.forEach((b) => b.classList.toggle("is-active", parseInt(b.dataset.month, 10) === m));
    slider.setAttribute("aria-valuetext",
      "Měsíc " + m + ", známka " + fmt(grade) + ", zlepšení o " + fmt(delta));
  };
  slider.addEventListener("input", update);
  tickBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      slider.value = btn.dataset.month;
      slider.dispatchEvent(new Event("input"));
      slider.focus();
    });
  });
  update();
}

function initRoiCalc() {
  const root = document.querySelector('[data-viz="roi-calc"]');
  if (!root) return;
  const emp = root.querySelector('[data-in="employees"]');
  const hrs = root.querySelector('[data-in="hours"]');
  const fmtIn = root.querySelector('[data-in="format"]');
  const outMonthly = root.querySelector('[data-out="monthly"]');
  const outYearly = root.querySelector('[data-out="yearly"]');
  const outPerEmp = root.querySelector('[data-out="per-emp"]');
  const headline = root.querySelector(".calc-headline");
  const segEmp = root.querySelector('[data-seg="emp"]');
  const segHrs = root.querySelector('[data-seg="hours"]');
  const segRate = root.querySelector('[data-seg="rate"]');
  const deltaEl = root.querySelector(".calc-delta");
  const deltaVal = root.querySelector('[data-out="format-delta"]');
  if (!emp || !hrs || !fmtIn) return;
  // Sazby orientační, B2B trh ČR 2025; finální nabídka po konzultaci.
  const RATES = { online: 850, in_person: 1200 };
  const MONTHS_PER_YEAR = 10; // akademický rok bez letní pauzy
  const money = (n) => new Intl.NumberFormat("cs-CZ", { style: "currency", currency: "CZK", maximumFractionDigits: 0 }).format(n);
  const clamp = (el, lo, hi) => {
    let v = parseInt(el.value, 10);
    if (isNaN(v)) v = lo;
    v = Math.max(lo, Math.min(hi, v));
    if (el.value !== String(v)) el.value = v;
    return v;
  };
  let flashTimer;
  const flash = () => {
    if (!headline) return;
    headline.classList.add("is-flash");
    clearTimeout(flashTimer);
    flashTimer = setTimeout(() => headline.classList.remove("is-flash"), 240);
  };
  const update = () => {
    const e = clamp(emp, 1, 200);
    const h = clamp(hrs, 1, 40);
    const rate = RATES[fmtIn.value] || RATES.online;
    const monthly = e * h * rate;
    if (outMonthly) outMonthly.textContent = money(monthly);
    if (outYearly) outYearly.textContent = money(monthly * MONTHS_PER_YEAR);
    if (outPerEmp) outPerEmp.textContent = money(h * rate);
    // Breakdown bar — proportional weights of the three multiplicands,
    // normalized so the bar is always full. Pure visual decomposition.
    if (segEmp && segHrs && segRate) {
      const total = e + h + (rate / 100); // scale rate to comparable magnitude
      segEmp.style.flexGrow = e / total;
      segHrs.style.flexGrow = h / total;
      segRate.style.flexGrow = (rate / 100) / total;
    }
    // Format-delta hint — compare current monthly vs the other format.
    if (deltaEl && deltaVal) {
      const other = fmtIn.value === "online" ? "in_person" : "online";
      const diff = e * h * RATES[other] - monthly;
      const sign = diff > 0 ? "+" : "−";
      deltaVal.textContent = sign + " " + money(Math.abs(diff));
      deltaEl.classList.add("is-on");
      deltaEl.querySelector('[data-out="format-label"]').textContent =
        other === "online" ? "online formátu" : "prezenční formy";
    }
    flash();
  };
  [emp, hrs, fmtIn].forEach((el) => {
    el.addEventListener("input", update);
    el.addEventListener("change", update);
  });
  update();
}
