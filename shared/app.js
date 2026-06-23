/* studuj newlife — minimal vanilla JS for demo. Keep it tiny. */
const API_BASE = "https://api.studujnewlife.cz/api";

document.addEventListener("DOMContentLoaded", () => {
  initMobileMenu(); initLeadForm(); initFlashcards(); initQuiz(); initGameTabs();
  initReveal(); initStickyHeader(); initStickyCta();
});

function initStickyCta() {
  const cta = document.querySelector(".sticky-cta");
  const form = document.getElementById("poptavka");
  if (!cta) return;
  let formInView = false, ticking = false;
  const update = () => {
    ticking = false;
    const h = document.documentElement;
    const past = window.scrollY > 0.3 * (h.scrollHeight - window.innerHeight);
    cta.classList.toggle("show", past && !formInView);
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
  t.addEventListener("click", () => {
    const o = m.classList.toggle("open");
    t.setAttribute("aria-expanded", o ? "true" : "false");
  });
}

function initLeadForm() {
  document.querySelectorAll('form[data-form="lead"]').forEach((form) => {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const msg = form.querySelector(".form-msg");
      msg.classList.remove("success", "error"); msg.textContent = "";
      let valid = true;
      form.querySelectorAll("[required]").forEach((el) => {
        const f = el.closest(".field");
        if (!el.value || (el.type === "email" && !/^\S+@\S+\.\S+$/.test(el.value))) {
          f?.classList.add("invalid"); valid = false;
        } else f?.classList.remove("invalid");
      });
      if (!valid) { msg.classList.add("error"); msg.textContent = "Zkontrolujte prosím červeně označená pole."; return; }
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
        phone: g("phone") || undefined, subject: g("subject"),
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
        form.reset();
        btn.classList.add("is-done");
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
    });
  });
}

// Flashcards: each card is [question, answer] for compactness.
const FC = {
  cermat: [
    ["Co znamená zkratka CERMAT?", "Centrum pro zjišťování výsledků vzdělávání."],
    ["Kolik bodů má didaktický test z češtiny u maturity?", "Maximálně 50 bodů."],
    ["Jaká je hranice úspěšnosti maturitního testu z ČJ?", "44 % bodů."],
    ["Kolik trvá didaktický test z matematiky?", "135 minut (od r. 2021 navýšeno)."],
    ["Lze používat kalkulačku u testu z matematiky?", "Ano, jen jednoduchou bez grafiky a paměti programů."],
    ["Kdo zadává jednotné přijímací zkoušky na SŠ?", "CERMAT na základě pověření MŠMT."],
    ["Lze nahlédnout do opraveného maturitního testu?", "Ano, žádost se podává řediteli do 28 dnů od oznámení výsledku."],
    ["Kde najdete oficiální cvičné testy CERMATu?", "Na cermat.cz v sekci „Testová zadání k procvičování“."],
  ],
  prijimacky: [
    ["Kolik kol jednotných přijímacích zkoušek se píše?", "Dvě kola — uchazeč využije lepší výsledek."],
    ["Z jakých předmětů jsou jednotné přijímací zkoušky?", "Český jazyk a literatura + matematika."],
    ["Kolik trvá didaktický test z matematiky na 4leté SŠ?", "70 minut."],
    ["Kolik bodů lze získat z jednoho testu?", "50 bodů."],
    ["Jak se hodnotí výsledky?", "Sčítá se 60 % JPZ, 40 % vysvědčení (pokud škola nestanoví jinak)."],
    ["Kolik přihlášek lze podat v 1. kole?", "Až tři na maturitní obory a dvě na obory bez maturity."],
    ["Kdy se konají řádné termíny v r. 2026?", "Pro čtyřleté obory 14. a 15. dubna 2026."],
    ["Co znamená percentil 80?", "Lepší výsledek než 80 % všech testovaných uchazečů."],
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
// Back-compat: expose as FLASHCARDS with original q/a shape.
const FLASHCARDS = Object.fromEntries(Object.entries(FC).map(([k, v]) => [k, v.map(([q, a]) => ({ q, a }))]));

function initFlashcards() { document.querySelectorAll("[data-flashcards]").forEach(mountFlashcards); }

function mountFlashcards(root) {
  const set = root.getAttribute("data-flashcards") || "cermat";
  const cards = FLASHCARDS[set] || FLASHCARDS.cermat;
  let i = 0;
  const card = root.querySelector(".flashcard");
  const front = root.querySelector(".flashcard-front");
  const back = root.querySelector(".flashcard-back");
  const prev = root.querySelector("[data-fc-prev]");
  const next = root.querySelector("[data-fc-next]");
  const count = root.querySelector("[data-fc-count]");
  if (!card || !front || !back || !count) return;
  const render = () => {
    card.classList.remove("flipped");
    front.textContent = cards[i].q;
    back.textContent = cards[i].a;
    count.textContent = `${i + 1} / ${cards.length}`;
  };
  card.addEventListener("click", () => card.classList.toggle("flipped"));
  prev?.addEventListener("click", () => { i = (i - 1 + cards.length) % cards.length; render(); });
  next?.addEventListener("click", () => { i = (i + 1) % cards.length; render(); });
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
  const order = shuffle(QUIZ), total = order.length;
  let i = 0, score = 0, streak = 0, bestStreak = 0, qStart = 0;
  const perTopic = {};
  const qEl = root.querySelector(".quiz-question");
  const optsEl = root.querySelector(".quiz-options");
  const progEl = root.querySelector(".quiz-progress");
  const resEl = root.querySelector(".quiz-result");

  const BEST_KEY = "nl_quiz_best";
  const bestSlot = document.querySelector("[data-quiz-best]");
  try {
    const best = parseInt(localStorage.getItem(BEST_KEY) || "0", 10);
    if (bestSlot && best > 0) {
      bestSlot.textContent = `Vaše nejlepší skóre: ${best} / ${total} ★`;
      bestSlot.hidden = false;
    }
  } catch (_) {}

  const streakEl = document.createElement("span");
  streakEl.className = "quiz-streak"; streakEl.hidden = true;
  progEl.parentNode.insertBefore(streakEl, progEl.nextSibling);

  function render() {
    if (i >= total) return finish();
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
    if (idx === item.correct) {
      score++; streak++; perTopic[t].c++;
      if (streak > bestStreak) bestStreak = streak;
      if (streak >= 2) { streakEl.hidden = false; streakEl.textContent = `🔥 Série ${streak}×`; }
      if (elapsed < 8) extra = " <em>Odpovídáte rychle!</em>";
    } else { streak = 0; streakEl.hidden = true; }
    resEl.style.display = "block";
    resEl.innerHTML = `<strong>${idx === item.correct ? "Správně!" : "Skoro!"}</strong> ${item.why}${extra}`;
    setTimeout(() => { i++; render(); }, 1700);
  }

  function finish() {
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
      const prev = parseInt(localStorage.getItem(BEST_KEY) || "0", 10);
      if (score > prev) localStorage.setItem(BEST_KEY, String(score));
    } catch (_) {}
    resEl.innerHTML = `<strong>${pct} %</strong> — ${msg}${breakdown}${streakLine}<div style="margin-top:1rem"><a href="./index.html#poptavka" class="btn btn-primary">Chci se připravit</a></div>`;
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

function animateCount(el) {
  const raw = (el.textContent || "").trim();
  if (/[,.]\d/.test(raw)) return;
  const m = raw.match(/^([^\d-]*)([\d\s ]+)(.*)$/);
  if (!m) return;
  const prefix = m[1], target = parseInt(m[2].replace(/[\s ]/g, ""), 10), suffix = m[3];
  if (!isFinite(target)) return;
  const dur = 900, t0 = performance.now();
  const fmt = (n) => target >= 1000 ? n.toLocaleString("cs-CZ") : String(n);
  const tick = (t) => {
    const p = Math.min(1, (t - t0) / dur);
    const eased = 1 - Math.pow(1 - p, 3);
    el.textContent = prefix + fmt(Math.round(target * eased)) + suffix;
    if (p < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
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
