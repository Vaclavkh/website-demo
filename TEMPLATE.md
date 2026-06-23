# Page template — internal build reference

Reference file for the coordinator subagent building landing pages.
**Do not write any code in this file.** Open `index.html` for a fully built reference,
`shared/styles.css` for tokens/components, `shared/app.js` for runtime behavior.

## Hard rules

- Language: Czech (`lang="cs"`).
- Font: Lexend, already loaded via Google Fonts link.
- Stylesheet: `./shared/styles.css` — do not write inline styles unless absolutely needed.
- Script: `./shared/app.js` — already handles lead form, mobile menu, flashcards, quiz. Do not add new scripts.
- Brand wordmark: `NEW<span class="lite">LIFE</span><span class="diamond">◆</span>` — copy verbatim.
- API endpoint for lead form: `POST https://api.studujnewlife.cz/api/web-inquiries`.
- Word count for the prose body of each page: **1300–1600 Czech words** (count only words in `<section class="section-light">` prose block, not nav/footer).
- One `<h1>`, logical h2/h3 hierarchy.
- Each page has the **same header + footer + mobile-menu** as `index.html` — copy verbatim, only change `aria-current="page"` to mark the active nav link.
- Each page has a lead form anchored at `#poptavka` — same fields as `index.html`. Preselect the `subject` field with a sensible default for that page.
- Each page includes a JSON-LD block (`Service`, `Course`, or `FAQPage` + `BreadcrumbList`) in `<head>`.

## Section order per page

1. `<header class="site-header">` — exact copy of `index.html` header. Update `aria-current="page"`.
2. `<section class="hero">` with container, eyebrow, h1, lead, hero-ctas. Keyword in H1.
3. `<section class="section-light">` with `<div class="content prose">` — main body, 1300–1600 words. Sub-headings h2/h3, lists, blockquote, internal links to 2–3 sibling pages.
4. `<section>` Trust / value props — `.grid.grid-4` of `.card` items (use emoji as icon placeholder in `.icon-wrap`).
5. `<section class="section-soft">` Testimonials — `.t-grid` of 3 `.t-card` entries. Reuse two from `index.html` + write one new tied to the page topic.
6. `<section class="section-tinted">` FAQ — `.faq` with 5–7 `<details>` entries. Pull from the suggested questions in the page spec.
7. `<section>` Final CTA with lead form (copy form block from `index.html` `#poptavka`, change default `subject` value).
8. `<footer class="site-footer">` — exact copy of `index.html` footer.

## Style guidance

- Tone: warm, expert, never salesy. Speak to a parent or a 17-year-old, not a marketer.
- Avoid superlatives without proof. Use specific numbers (97 %, 4 200 studentů, 24 h).
- Czech orthography — proper diacritics, no anglicisms.
- Internal links: every page links to at least 3 other pages in the prose body.
- Each h2 should be a question or a clear topic, not marketing fluff.
