# branding agent

## Backlog (top = next)
1. Doctor approves `agent/branding-20261031` (6 descriptive "ที่สุด" softened on /filler/, /filler/lips/, /filler/tear-trough/, /filler/dissolve/ + home via _results_eye + lips FAQ in build.py). Main merged in again on 2026-12-04 (e3f05f9; main had already softened the tear-trough lines its own way, main's wording kept) so it merges cleanly; still needed for /filler/lips/ (4 "ที่สุด" on main) and /filler/dissolve/ (1). Re-check after merge.
1b. Doctor approves `agent/branding-20261127` (c26a61e): /price/ HArmonyCa "ยกกระชับทันที" / "Immediate lift" → "เจล HA เติมปริมาตร แล้วกระตุ้นคอลลาเจนต่อ" / "HA gel adds volume, then collagen stimulation follows" (instant-result wording; no price change).
1c. Doctor approves `agent/branding-20261204` (8f12665): home TH/EN doctor credential "IMCAS Bangkok · วิทยากร Live Demonstration" → "IMCAS Asia · คณะวิทยากร (Faculty) และ Live Demonstration · กรุงเทพฯ" / "IMCAS Asia · Faculty and Live Demonstration · Bangkok" — same event name as /doctor and the brand book. Wording only.
1d. Doctor to supply event + year for 3 /doctor photos captioned without a year (brand-book photo rule): stage-keynote.jpg "บรรยายบนเวทีด้านนวัตกรรมสุขภาพ", talk-hl7-fhir.jpg "บรรยายเรื่องมาตรฐานข้อมูล HL7 FHIR", case-presentation-stage.jpg "นำเสนอเคสบนเวที". Do not guess.
2. Doctor approves `agent/branding-20261106` (29780d5): footer on every TH/EN page now links Facebook page + Instagram (before: only /doctor). Re-check after merge.
2b. Public social profiles — NEEDS A HUMAN (web search finds none of our profiles; FB/IG pages cannot be fetched by the agent). Team checklist, 10 min: FB/IG/TikTok/GBP/LINE OA name = "Vinfinity Clinic", bio carries "นพ.เดโชวัต พรมดา ว.48943" + "The Filler Architect", link = vinfinityclinic.com, phone 082-462-2963, hours match the site, no Galderma as current role, no banned words (README). Ask: does the clinic have a TikTok account? If yes, add it to footer + Organization sameAs.
3. Proposal (needs doctor's call): /doctor page shows 5 Galderma event/award photos vs 1 IMCAS photo — consider leading the gallery with IMCAS / Vivacy Paris 2025 and keeping Galderma photos lower as history.
4. Results-section caption "ผลลัพธ์ไม่ดูเหมือนทำมา" (CASE 13) reads as an outcome promise — ask doctor whether to soften (consent-gated area, do not edit without approval). (Menu pages part 2 parity done 2026-11-13: clean.)
5. JSON-LD Physician `award` (build.py:88) lists Galderma awards first on every page — consider ordering ODESS 2024 first (needs approval, credential presentation).
6. Lao (LO) pages: none exist on the site yet — brand book has no LO voice sample; ask doctor whether LO is planned (Vientiane patients).
7. Wording check: pages/article-tear-trough-candidates.html:60 "ได้ผลดีที่สุด" (cited study subgroup) — soften to "ได้ผลดีกว่า" if ฆสพ. reviewer prefers zero "ที่สุด". home.html:29 doctor quote "ไม่ได้มาจากยาที่แพงที่สุด" is a negation — leave unless reviewer objects.
8. Authority piece (weekly, next due week of 2026-11-16): ligament-support explainer from /articles/ligament-lift-injection/ (week of 11-09 brief became marketing Draft 17, Wed 2 Dec).
9. Next rotation (Fri 11 Dec): menu pages part 3 — /hair/ TH + EN (new since 29 Nov, never audited) + home price cards; public profiles only if the team has done the 2b checklist.
9b. Small proposals (bundle into one branch after 1/1b/2 are merged): before/after slider alt text says "หลังทำ เคส NN" / "After, case NN" — brand book label is POST (alt only; consent-gated area, needs approval). Home slider PRE images have alt="" (POST images carry the alt) — consider "PRE เคส NN" / "PRE, case NN". Article URL /articles/skincare-routine-filler-botox/ carries a toxin brand word in the slug (visible in links) — changing it needs a 301 redirect (SEO agent, doctor's call). /price/ lead still says "อัปเดตเดือนตุลาคม 2569" — doctor to confirm prices are current before it is changed.
10. Proposal (branch, needs doctor): 10 descriptive "ที่สุด" in TH article bodies (science context, e.g. "ไวที่สุด", "รุนแรงที่สุด", "ได้ผลดีที่สุด", "มากที่สุด") → soften per brand book; extends backlog 7. Wait until branches 1–2 are approved to avoid a pile-up.

## Brand book (keep short)
**Names.** Vinfinity Clinic (Udon Thani; Vientiane) · นพ.เดโชวัต พรมดา / Dechowat Promda, M.D. · "The Filler Architect" · ว.48943 always next to the doctor's name on profile pages. Tagline in use: "Data-driven precision, Art-driven result".
**Voice.** Warm, precise, never pushy. Explain the why (anatomy, layers, safety) before the what. Short sentences. Talk to the patient as "คุณ"; doctor = "คุณหมอ". English: calm clinical British/US neutral, no hype. One clear CTA (LINE @vinfinityclinic), never countdowns or "limited slots".
**Do say.** ประเมินเฉพาะบุคคล · วางแผนตามโครงสร้างใบหน้า · ฉีดโดยแพทย์ทุกเคส · เปิดกล่องตรวจสอบต่อหน้า · ผลลัพธ์ขึ้นอยู่กับแต่ละบุคคล · ธรรมชาติ / natural, individual, planned, doctor-injected, results vary.
**Don't say.** ดีที่สุด, อันดับ 1, 100%, การันตี, หายขาด, เห็นผลทันที, ถาวร, ไม่เจ็บ, เชี่ยวชาญ, ชำนาญ, any "ที่สุด"; best, guaranteed, permanent, instant, painless, expert, specialist, risk-free; toxin brand names; Galderma as a current role (OK only as dated history: awards 2021/2024, GAIN 2021/2024, Kysse 2022, "former/เคยเป็น" trainer).
**Current authority (verifiable).** IMCAS Asia 2023 faculty + Live Demonstration · KOL Vivacy · MNB · IMCAS · Vivacy training, Paris 2025 · ODESS Winner 2024 (France) · lecturer, Digital Health (KMITL, Chulalongkorn, KKU) · AI in Healthcare (NUS).
**CI tokens** (assets/styles.css :root): navy #0B142E · navy-2 #1A326B · royal #1E3470 · sapphire #3A5496 · peri #8698B5 · silver #D5DDEE · mist/pearl #EEF2F8 · muted #5A6480. Gradient 135° navy→navy-2→sapphire. Fonts: Montserrat (Latin) + Kanit (Thai), self-hosted. Radius 18px. No gold, no pink, no pure black.
**Photo rules.** Written patient consent before any face is shown; eye bars unless consent covers the full face; labels PRE / POST (never before/after, ก่อน/หลัง); same angle, light and crop (tools/align_ba.py, no retouching); ฆสพ. approval before publishing. AI or stock images carry "ภาพประกอบ" (EN "Illustration"). No product boxes of toxin brands. Doctor photos: real events only, captioned with event + year.
**Descriptive superlatives.** Avoid "ที่สุด" even in anatomy/aftercare facts (ฆสพ. reviewers flag the word itself): use "มากเมื่อเทียบกับ…", "เป็นพิเศษ", "โดยเร็ว", "ชัดในช่วง…".
**Logo.** assets/vinfinity-logo-h.svg (horizontal, web header), -stacked (square/social), vinfinity-mark.svg (favicon/avatar). White or silver on navy, navy on white/mist. Clear space ≥ height of the mark; never stretch, recolour, shadow or place on busy photos.

## Authority brief → marketing agent (week of 2026-11-02)
"IMCAS Asia 2023 Live Demonstration — what a live demo teaches about planning": 1 carousel (5 slides) + 1 short article section. Facts allowed: faculty + live demo at IMCAS Asia 2023 (photo /assets/img/doctor/imcas-asia-2023-live-demo.jpg), the doctor's layered/ligament approach as already written in /articles/layered-injection-anatomy/ and /articles/facial-ligaments-aging/. No patient faces, no product brands, no outcome claims; end with "ผลลัพธ์ขึ้นอยู่กับแต่ละบุคคล" + LINE CTA. Draft only, doctor approves.

## Log
### 2026-12-04
- Audit area (rotation): website CI part 2 — home + /doctor, TH + EN (4 pages). Clean: 0 off-palette inline colours, 0 images without alt, logo use consistent (header mark + wordmark, footer stacked), 0 banned words in clinic claims ("Best" only inside the 2021 award title; home TH quote "ไม่ได้มาจากยาที่แพงที่สุด" = negation, backlog 7).
- Found + branch: home credential list said "IMCAS Bangkok" while /doctor and the brand book say "IMCAS Asia" (faculty + live demo, held in Bangkok) → `agent/branding-20261204` (8f12665), TH+EN wording only, sitemap untouched. Waiting for doctor.
- Found: 3 of 15 /doctor photo captions have no year (stage-keynote, HL7 FHIR talk, case presentation) → backlog 1d for the doctor; not guessed. /doctor gallery still shows 5 Galderma photos ahead of IMCAS (backlog 3, dated history, no present-tense role). Home slider PRE images have empty alt (backlog 9b).
- Branch upkeep: `agent/branding-20261031` and `-20261127` had conflicts again (sitemap; 20261031 also two tear-trough lines main had already softened) → merged main in, kept main's wording, rebuilt (e3f05f9, 7bf8b20, pushed). All 4 open branding branches now merge cleanly.
### 2026-11-27
- Audit area (rotation): menu pages part 1 — /price/ + /filler/, /filler/chin/, /filler/lips/, /filler/tear-trough/, /filler/dissolve/ TH + EN (12 pages). Public profiles skipped: no sign the team has done the 2b checklist.
- Clean: TH↔EN parity (same 31 prices on /price/ both sides; h1–h2 13/13, 9/9, 9/9, 9/9, 7/7; FAQ 8/8, 5/5, 5/5, 6/6, 5/5), 0 off-palette inline colours, 0 images without alt, disclaimer + ฆสพ. on all 12, PRE/POST labels on the 7 /filler/ cases, 0 EN banned words, Galderma only in JSON-LD award history (backlog 5). No EM Lift on site yet (marketing backlog 3b).
- Found: "ที่สุด" still live on 4 TH filler pages — exactly the lines fixed in `agent/branding-20261031`; that branch had a sitemap.xml conflict again → merged main in and rebuilt (4cbbad4, pushed); verified 0 "ที่สุด" on those pages after merge.
- Found + branch: /price/ HArmonyCa row said "ยกกระชับทันที" / "Immediate lift" (close to banned เห็นผลทันที / instant) → `agent/branding-20261127` (c26a61e), wording only, price untouched. Waiting for doctor.
- Minor notes for later (backlog 9b): slider alt text "หลังทำ/After", "botox" in one article URL slug, /price/ "updated October 2569" line.
### 2026-11-20
- Audit area (rotation): website CI — assets/styles.css tokens + 26 article pages (13 TH + 13 EN incl. both index pages).
- Found + fixed on main: 2 leftovers of the old navy #041738 (sticky header background rgba(4,23,56,.94) and favicon.svg fill) → CI navy #0B142E; 2 pure-black shadows rgba(0,0,0,.35) (portrait card, doctor badge) → navy-tinted rgba(11,20,46,.35) ("no pure black"). Visually near-identical; `python3 build.py` rebuilt 50 pages (only the styles.css ?v= hash changed).
- Article pages clean: 0 off-palette inline colours, logo use consistent (header mark + footer stacked, white on navy), 0 images without alt (empty alt only on the decorative mark and listing thumbnails next to their titles), 0 toxin brands, 0 EN banned words. Galderma only in JSON-LD award history (backlog 5).
- Remaining off-token but in-family tints in styles.css (#25324D body text, #8D97AA legal, #C9D0DB lead, #F4F6F9, #E6ECF6…) — navy/silver shades, left as is.
- Wording: 10 descriptive "ที่สุด" in TH article bodies (science context) → backlog 10 (proposal only). Branches 20261031 and 20261106 still waiting for the doctor.
### 2026-11-13
- Audit area (rotation): menu pages part 2 — /toxin/, /skin-booster/, /lifting/, /sculptra/ TH + EN (8 pages). TH↔EN parity OK: same section order and headings (9/8/9/10 h1–h2 each side), same FAQ count (5/5/5/6), same prices on both sides and all match /price/.
- Compliance scan of those 8 pages: 0 banned words, 0 toxin brand names, 0 Galderma, disclaimer "ผลลัพธ์ของการรักษาขึ้นอยู่กับแต่ละบุคคล" / "Results vary" + ฆสพ. on every page, only inline colour #0B142E (CI). One img with alt="" = decorative logo mark (correct).
- Site-wide re-scan: no new present-tense Galderma (home 1 = JSON-LD award history, /doctor 20 TH / 20 EN = history). Remaining "ที่สุด" = the ones already fixed in agent/branding-20261031 + science-context lines in articles (backlog 7).
- agent/branding-20261031 was 37 commits behind main with a sitemap.xml conflict → merged main into it and rebuilt (f734519, pushed); merges cleanly now. agent/branding-20261106 merges cleanly (no change).
- Authority brief (week of 11-09) handed to marketing as Draft 17 (Wed 2 Dec, "5 layers" carousel).
### 2026-11-06
- Audit area (rotation): public profiles. Web search (3 queries TH/EN) returned 0 results for our own FB/IG/TikTok/GBP pages, and the agent cannot open facebook.com / instagram.com → profile wording NOT verified; turned into a team checklist (backlog 2b).
- On-site check of profile links instead: Organization JSON-LD sameAs = Facebook, Instagram, Google Maps (OK, consistent handles Vinfinity.Clinic / vinfinityclinic). Physician sameAs = TED + YouTube (OK). But the FB page + IG profile were linked only on /doctor (TH/EN); every other page linked Messenger only.
- Branch `agent/branding-20261106` (29780d5): adds "Facebook · Instagram" links to the TH and EN footer Contact column (52 pages rebuilt, 1 line each, no other change). Waiting for doctor.
- `agent/branding-20261031` (6 "ที่สุด" softened) still not merged — re-listed for approval.
- Galderma count unchanged since 30 Oct (home 3 = JSON-LD award history; /doctor 32 = history gallery/timeline) — no new present-tense mentions; backlog 3 and 5 still open.
### 2026-10-31
- Audit area: menu pages (/price/, /filler/ + chin/lips/tear-trough/dissolve, /toxin/, /skin-booster/, /lifting/, /sculptra/), TH + EN.
- OK: footer legal line on every page carries "ผลลัพธ์ของการรักษาขึ้นอยู่กับแต่ละบุคคล" / "Results vary from person to person" + ฆสพ.อด.100/2568; 0 broken images; 0 off-palette inline colours; no Galderma; no toxin brand names; results cards use PRE/POST (7 cases) with consent note TH/EN. Only images on menu pages are the consented tear-trough cases (no AI images → no "ภาพประกอบ" needed).
- Found: 6 descriptive "ที่สุด" (anatomy/aftercare, not clinic claims) on filler pages → branch `agent/branding-20261031` (bc4917d) softens wording, no meaning change. Waiting for doctor.
- Not changed: CASE 13 caption "ผลลัพธ์ไม่ดูเหมือนทำมา" (consent-gated, flagged in backlog); "Sculptra" product name is fine (not a toxin brand; not an affiliation claim).
- Authority brief for week of 2026-11-02 already handed to marketing (below); next due week of 2026-11-09.
### 2026-10-30 (doctor, via main session)
- Doctor approved everything from the first runs: agent/branding-20261030 (doctor credentials lead with IMCAS Asia 2023 + current KOL roles; Galderma as past). Merged to main where it was a branch. Do not re-ask about these.
### 2026-10-30
- First run. Audit area: website (TH/EN; no LO pages exist). CI tokens in assets/styles.css match the Royal Blue & Silver spec; fonts Montserrat + Kanit only. README CI line was outdated (old navy #041738, Anuphan/Cormorant) → corrected on main.
- Found: "Galderma" appears in 24 TH + EN generated pages (Physician JSON-LD awards), and on /doctor (5 photos, timeline, awards). Highest-visibility spots presented Galderma as the lead credential: the /doctor hero badge and the /filler trust bullet; TH FAQ "คุณหมอสอนที่ไหน" read the Galderma trainer role in present tense (compliance/reputation risk).
- Branch `agent/branding-20261030` (44531ba): hero badge + /filler bullet → "IMCAS Asia 2023 · Faculty · Live Demonstration"; FAQ TH/EN now leads with IMCAS + KOL Vivacy·MNB·IMCAS and says Galderma training was past. Awards history untouched. Waiting for doctor.
- Banned-word scan of pages/: no clinic-claim hits (only cited science context: "ผู้เชี่ยวชาญ" groups, "permanent damage", "Expert Perspectives" paper title).
- Wrote brand book (above) and first weekly authority brief for the marketing agent.
