# seo agent

## Backlog (top = next)
0a. Doctor to approve branch agent/seo-20261221 (re-applied 21 Dec on current main; replaces agent/seo-20261130, which no longer shares history with main) (layered-anatomy article TH+EN: ligaments stiffen, not loosen + link to the ligament article; EN hair article "best used as" → "used as").
0b. EM Lift (new, promo to 30 Nov) is not on the site (/lifting/, /price/, kb.txt, llms.txt). Propose a branch (lifting section + price rows TH/EN) once the doctor gives the device name + Thai FDA wording; no result/duration/downtime claims.
1. Content: TH+EN "ฟิลเลอร์ขมับ อุดร" page (/filler/temple/). 2026-11-02: NOT drafted — the site has only 3 sentences on temples (pages/filler.html table row + h3 "ฟิลเลอร์ขมับ และแก้มตอบ"), too thin to write a page from site facts without inventing. Need from the doctor (5 lines is enough): who suits it / not, usual amount range, which layer/technique in plain words, downtime, any consented temple PRE/POST case. Then build as branch agent/seo-<date> modelled on pages/filler-chin.html (CHIN_FAQ + crumb_ld + MedicalWebPage in build.py, EN twin in i18n_en.py).
2. Ask doctor (strategy, do not change): titles/URLs use "โบท็อก" (brand-derived word) while the mission says toxin without brand names. Thai search volume is on "โบท็อก"; keep or switch to "ฉีดลดริ้วรอย/โบทูลินัมท็อกซิน"?
3. Set up Google Search Console access so this agent can read real queries/impressions (Adspirer connector has a google_search_console tool — check if the account is linked). Meta pixel now set in `window.VF` (seen 2026-12-07); TikTok still empty.
4. Remaining TH meta descriptions 164–168 codepoints (home, lifting, dissolve page, same-filler article, price 165 incl. prices) — fine visually, trim only if Search Console shows truncation.
5. Remaining long titles (visible chars, tone marks not counted): TH 62–67 (pn article 67, layered 66, price 65, safety 65, doctor 65). EN 61–68 (skin-booster 67, lips 66, hair-evidence 68, hair 67, natural-filler 67). Trim only if Search Console shows truncation.
6. Off-site (12-14: Gowabi now lists B.Mee / The V-Sage / De Charm Udon; Vinfinity absent from Gowabi + WhatClinic results). Thai SERPs for "ฟิลเลอร์ใต้ตา อุดรธานี" / "ฟิลเลอร์ขมับ อุดรธานี" dominated by HDmall; EN by WhatClinic/Thaiger. Hand to marketing agent: claim/verify listings (no paid ads).
7. EN "botox Udon Thani"/"anti-wrinkle Udon Thani" — check SERPs, consider after temple page.
8. Lao (LO) pages do not exist yet — build only has TH/EN. If Vientiane patients matter, plan /lo/ with hreflang lo.
9. Banned-word sweep: agent/seo-20261109 merged 2026-11-16. Left as is (not claims): citations "Expert…", "เสียหายถาวร" (ischemia, safety article), award names, "ดีที่สุด" in study context. To check with doctor: "ยกกระชับทันที" (HArmonyCa, /price/).
9b. After 31 Dec: kb.txt still lists "New Year Makeover (จองถึง 31 ธ.ค. 69) 79,000" (self-dated) and the gift calendar — check on Mon 4 Jan 2027 and propose removal (content → branch). /price/ row and home bands hide themselves (data-until).
10. Physician JSON-LD `award` lists Galderma awards (historical, OK as past awards) — leave.

## Log
### 2026-10-31 (commit eaf176e)
- Main (technical): trimmed 12 TH meta descriptions 171–189 → 136–165 codepoints in build.py (filler, price, sculptra, toxin, lips, doctor + 6 articles). Prices and facts unchanged; only "ที่ Vinfinity Clinic อุดรธานี"/"โดย นพ.…" tails and filler words removed. Article JSON-LD descriptions follow the same vars.
- Main (same commit): footer stacked logo now loading="lazy" decoding="async" on all TH/EN pages (only below-fold image without it). Remaining 130 non-lazy imgs = header logos + hero/article cover images (above the fold, correct).
- Rebuild also refreshed sitemap lastmod (39 URLs → 2026-10-28, from the tear-trough case-33 commit that hadn't been rebuilt).
- Audit: 51 pages, 0 duplicate titles/descriptions, 0 broken internal links, all JSON-LD parses, canonical everywhere except /menu/ (noindex, intended).
- Live: production dpl_DhDnp2J4fLDh4hMUgNKNfmrsGZRi (commit dcd6569) READY; /price/ renders 200 with valid schema.
- Resolved old question: "สกินบูสเตอร์เริ่ม 8,900" matches Ejal 40 (8,900/ครั้ง) on the price page — not a conflict with Vitaran 9,990.
- Keyword: "ฟิลเลอร์ขมับ อุดรธานี" — no Udon clinic page ranks (HDmall/KTC/gangnamunni only) → backlog #1 for next week.
### 2026-10-30 (doctor)
- English consultations: yes. medicalSpecialty "Dermatology": keep. Remove these from the backlog.
### 2026-10-30 (doctor, via main session)
- Doctor approved everything from the first runs: agent/seo-20261030 (Vitaran/PN section on skin-booster TH/EN). Merged to main where it was a branch. Do not re-ask about these.
### 2026-10-30
- Main (technical, commit a949aac): short search titles for all 12 EN articles (80–102 → 52–65 chars, via `_SEO_TITLES` in i18n_en.py; on-page H1 and JSON-LD headline unchanged) and 3 TH articles (facial-ligaments 85→52, sculptra-ellanse 80→66, filler-long-term 78→69) in build.py.
- Main (same commit): sitemap.xml now carries hreflang pairs (th/en/x-default `xhtml:link`) for all 50 URLs, generated in `write_sitemap()`; xmllint OK. Backlog item 10 done.
- Audit: 51 pages, 0 duplicate titles/descriptions, all JSON-LD parses, canonical everywhere except /menu/ (noindex, intended). Images: all served as WebP, largest 217 KB — backlog item 8 closed.
- Live: latest production deployment dpl_78wHx26xU8tqirKk1NAwB5H3TnPK (commit 00e50f7) READY; /skin-booster/ renders 200 with valid schema. GA4 ID is now set (G-390ZZ2GPSP).
- Keyword check: web search "Vitaran อุดรธานี คลินิก" shows no clinic page ranking for it (only unrelated directories) → opportunity.
- Branch agent/seo-20261030 (commit 8ffb2c3, needs doctor approval): Vitaran (PN) section on /skin-booster/ TH+EN using only facts already on the site (20 mg/mL, Vitaran I/II, price 9,990 / 8,990 for 4+, Lift & Glow, Foundation programs) + link to PN article.
- Found: skin-booster FAQ "เริ่มต้น 8,900 บาทต่อครั้ง" vs price page Vitaran 9,990/box — not changed (prices are doctor-only); asked in backlog.
### 2026-10-29 (doctor, via main session)
- Approved and merged agent/seo-20261029 (banned-word fixes) to main. Galderma trainer lines on /doctor/ (TH/EN) changed to past tense. Still open: medicalSpecialty "Dermatology" — waiting for the doctor's answer, do not change yet.
### 2026-10-29
- First run: audited 51 built pages. No duplicate titles/descriptions, all canonical + hreflang (th/en/x-default) present and correct, every indexable page in sitemap, all JSON-LD parses, 0 broken internal links, robots.txt OK. /menu/ is noindex on purpose. Alt="" only on decorative logo mark and duplicate before/after slider images (intended).
- Live check: vinfinityclinic.com is blocked from this sandbox (proxy 403); checked production deployment dpl_CdimzPFThsfo1rMgRVEJccdbixGa (READY, commit be3aaa6) via Vercel — /filler/tear-trough/ renders 200 with full JSON-LD.
- Main (technical, commit 1fefdc9): shortened TH home + doctor titles, 13 EN titles (e.g. home 82→62 chars, price 91→58, doctor 89→60); trimmed TH home/price meta descriptions; removed "เห็นผลทันที" from TH chin meta and "visible straight away" from EN chin meta (banned claims). Files: build.py, i18n_en.py + rebuilt HTML.
- Branch agent/seo-20261029 (commit 4c36fd2, needs doctor approval): body/FAQ wording without banned words on filler-chin, sculptra, collagen-stimulator article and 2 FAQ answers in build.py (เห็นผลทันที → เห็นการเปลี่ยนแปลงหลังฉีด, ผลดีที่สุด → ผลดี, ถาวร → อยู่จนกว่าจะผ่าตัดเอาออก).
- Found: analytics IDs empty; sitemap lastmod stale and hand-maintained; medicalSpecialty "Dermatology" in schema unverified; no Vitaran/PN named on skin-booster pages.
- Manual test run (same day): sitemap.xml is now generated by build.py (`write_sitemap()`), from every TH page + EN twin built that run. lastmod = last git commit of the page's body template, priority and article images kept. Result: 50 URLs, same set as before; lastmod now real (home/price 2026-10-06 → 2026-10-25, after the Vitaran price change; articles 10-03 → 10-07…10-10). Validated with xmllint.
- Branch agent/seo-20261029 still waiting for the doctor (preview vinfinityclinic-site-hkc8aojeq-dechowat-9677s-projects.vercel.app).

### 2026-11-02 (commit 493780a)
- Main (technical): EN titles shortened — tear-trough 70→62 ("Tear Trough Filler Udon Thani: Who It Suits"), Sculptra 68→60 ("Sculptra Udon Thani: Price & How It Works"), toxin 68→57 ("Anti-Wrinkle & Jaw Slimming Udon Thani") in i18n_en.py; H1/body unchanged. Rebuild also refreshed sitemap lastmod (2026-10-28 → 10-29 for pages touched by a shared-template commit).
- Audit: 52 built files (51 pages + 404), 0 duplicate titles/descriptions, all JSON-LD parses, canonical + hreflang th/en/x-default on every indexable page, html lang correct, 1 H1 per page (except /menu/, noindex, intended), 0 broken internal links, 0 missing images, sitemap 50 URLs all exist, robots.txt OK (AI bots allowed).
- Images: largest served WebP 217 KB (vivacy-paris); JPG fallbacks 310/280 KB only load where WebP unsupported — OK.
- Live: production dpl_5srCqKRrU4x2QiBSHBx7xj7Qweie (commit 493780a) READY; /en/filler/tear-trough/ 200 with new title and valid schema.
- Weekly content proposal (temple filler page) not drafted — site facts too thin; questions for the doctor in backlog #1.
- LO: still no /lo/ pages (backlog #8).

### 2026-11-09
- Audit after rebuild (main a530d15): 53 HTML files, 0 duplicate titles/descriptions, all JSON-LD parses, canonical + hreflang on every indexable page, 1 H1 per page, 0 broken internal links, sitemap 50 URLs all exist and valid, robots OK, largest image 310 KB (JPG fallback). No source change needed on main; only long titles already in backlog 5.
- FOUND (security): production static site dpl_CNPVhnJyn9TmHt3tj1CtdQeA7aeg serves repo source. Fetched 200: /line-app/lib/promos.ts (SQL + business logic), /build.py, /tools/reel_ligaments/reel.html. Cause: .vercelignore only lists ops/. Pattern scan of tracked files: no real credentials found (.env.example only); no patient data files tracked. Not a proof that nothing sensitive exists in the 185 line-app files.
- Branch agent/security-20261109 (13532aa): vercel.json redirects /line-app/*, /tools/*, /pages/*, /build.py, /i18n_en.py, /README.md to /. Not merged: deployment config is outside the agent's main-branch list. Do NOT use .vercelignore for this: first attempt (e7280c2) made the vinfinity-line preview fail (ERROR), since that project builds from the same repo. Preview checks of 13532aa: both projects READY, source paths return the home page, robots.txt 200. Older immutable deployment URLs still hold the files.
- Branch agent/seo-20261109: banned words — chin FAQ "ผลถาวรกว่า" → "ผลอยู่จนกว่าจะผ่าตัดเอาออก", EN articles index "Instant volume…" → "Volume after injection…".
- Weekly page proposal: temple page still blocked on the doctor's 5 lines (backlog 1). LO: still none (backlog 8).

### 2026-11-16
- Found: this sandbox clone was shallow, so build.py's sitemap lastmod (last git commit of each page body) took the clone boundary as the date. The committed sitemap carried such boundary dates (2026-10-28/29/30) from earlier shallow runs. With full history the real dates are earlier (e.g. home 2026-10-25, tear-trough/toxin/lips 2026-10-07, lifting 2026-10-03).
- Main (technical): write_sitemap() in build.py now detects a shallow clone and keeps the previous lastmod for unchanged pages instead of writing the boundary date; sitemap.xml rebuilt from full history (39 lastmod values corrected, 50 URLs, xmllint OK).
- Audit after rebuild: 52 HTML pages, 327 images (0 missing alt), 0 duplicate titles/descriptions, all JSON-LD parses, canonical + hreflang on every indexable page, 1 H1 per page, 0 broken internal links/assets, every sitemap URL exists, robots.txt OK (AI bots allowed). Largest images: vivacy-paris.jpg 310 KB, doctor/gain-2021-trophy.jpg 280 KB (JPG fallbacks).
- Live: production dpl_5JEgAoWAXXntYX7aS7KnCQbihBxY (commit 9efd109) READY; /lifting/ 200 with title, canonical, hreflang, 4 JSON-LD blocks. Security: /line-app/lib/promos.ts still 200 — agent/security-20261109 still unmerged (backlog 0).
- Weekly page proposal: none drafted — temple page still waits for the doctor's 5 lines (backlog 1); EM Lift page waits for device/FDA wording (backlog 0b). LO pages: still none (backlog 8).
### 2026-11-16 (doctor approved, same day)
- Merged agent/security-20261109 to main (52089f0): vercel.json redirects /line-app/*, /tools/*, /pages/*, /build.py, /i18n_en.py, /README.md to /. Production dpl_4aPsNYsK9drWixxVMKeCt73VJVkL READY; /line-app/lib/promos.ts and /build.py now return the home page, robots.txt 200. vinfinity-line production dpl_9vHrxBr1W6XJsdNRef3Yz6q1a4Xw READY on the same commit. Older immutable deployment URLs still hold the files.
- Merged agent/seo-20261109 (0d1b68f): chin FAQ "ผลถาวรกว่า" → "ผลอยู่จนกว่าจะผ่าตัดเอาออก"; EN articles index "Instant volume" → "Volume after injection". Sitemap regenerated; audit clean (52 pages, 0 issues).

### 2026-11-23
- Rebuild on main (cf4db45, shallow clone): `python3 build.py` produced 0 file changes — the shallow-clone sitemap guard from 11-16 works (50 URLs, lastmod kept).
- Audit of built pages: 52 HTML pages, 327 images (0 missing alt), 0 duplicate titles/descriptions, all JSON-LD parses, canonical + hreflang on every indexable page, 1 H1 per page, 0 broken internal links/assets, every sitemap URL exists, robots.txt OK (AI bots allowed). Largest assets: vivacy-paris.jpg 302 KB, doctor/gain-2021-trophy.jpg 273 KB (JPG fallbacks; WebP served). No source fix needed.
- Expired promo check: no "15,990" (Sculptra) anywhere on built pages / kb.txt / llms.txt. EM Lift still absent from site (backlog 0b, waits for device + FDA wording).
- Live: production dpl_46S9uUPwMghdGZcnMReXUUCypJWY (commit cf4db45) READY; /articles/ligament-lift-injection/ 200 with title, canonical, hreflang th/en/x-default, 4 JSON-LD blocks.
- Weekly page proposal: none — temple page still waits for the doctor's 5 lines (backlog 1), EM Lift for device/FDA wording (backlog 0b). LO pages still none (backlog 8).

### 2026-11-30
- Rebuild on main (8284674, shallow clone): `python3 build.py` → 0 file changes; sitemap 56 URLs (hair + hair-evidence + natural-filler added since 11-23), xmllint OK.
- Audit of built pages: 58 HTML files, 356 images (0 missing alt), 0 duplicate titles/descriptions, all JSON-LD parses, canonical + hreflang th/en/x-default on every indexable page, 1 H1 per page, 0 broken internal links/assets (2 false positives: 404 has no description; JS string in /menu/), every sitemap URL exists, robots.txt OK (AI bots allowed). Largest assets unchanged: vivacy-paris.jpg 310 KB, gain-2021-trophy.jpg 280 KB (JPG fallbacks). No technical fix needed on main.
- New pages checked: /hair/ TH title 47 / EN 67 visible chars; /articles/hair-loss-treatment-evidence/ TH 51 / EN 68; /articles/natural-looking-filler/ TH 57 / EN 67 — EN over 60 added to backlog 5 (trim only if Search Console shows truncation).
- Banned-word sweep of new pages: EN hair article "PRP is best used as an add-on" → fixed on branch; "61–100%" = study statistic (kept); "Best Result on Difficult Case" = past award name in Physician JSON-LD (kept, backlog 10).
- Weekly content proposal: branch agent/seo-20261130 (56cda94) — /articles/layered-injection-anatomy/ TH+EN now says ligaments stiffen rather than loosen, with a link to /articles/facial-ligaments-aging/ (closes marketing backlog 2d once approved). Not merged.
- Live: production dpl_gAN7V6BzbW6Ldpa8koUQmNvnCnFf (commit 8284674) READY; /articles/hair-loss-treatment-evidence/ 200 with title, canonical, hreflang, 4 JSON-LD blocks. Temple page (backlog 1) and EM Lift section (0b) still wait for the doctor. LO pages still none (backlog 8).

### 2026-12-07
- Rebuild on main (c6d65b7): `python3 build.py` → 0 file changes; sitemap 56 URLs, xmllint OK.
- Audit of built pages: 58 HTML files, 356 images (0 missing alt), 0 duplicate titles/descriptions, all JSON-LD parses, canonical + hreflang th/en/x-default on every indexable page, 1 H1 per page, 0 broken internal links/assets, every sitemap URL exists; 225 hreflang/og:image targets all exist. robots.txt OK (AI bots allowed). Largest assets unchanged: vivacy-paris.jpg 302 KB, gain-2021-trophy.jpg 273 KB (JPG fallbacks). No technical fix needed on main.
- Expired promos: no Sculptra 15,990 / EM Lift 4,500 on built pages, kb.txt or llms.txt. Gift bar removes itself after 31 Dec 23:59 (data-until) — no action.
- Live: production dpl_H8mEC9ARXwqBNdufYMBshpB1Zic4 (commit c6d65b7) READY; /price/ 200 with title, canonical, hreflang, 4 JSON-LD blocks. Meta pixel ID now set; TikTok empty (backlog 3).
- Weekly page proposal: none — temple page (backlog 1) and EM Lift section (0b) still wait for the doctor; agent/seo-20261130 still unmerged (0a). LO pages still none (backlog 8).

### 2026-12-14
- Rebuild on main (6b70129, shallow clone): `python3 build.py` → 0 file changes; sitemap 56 URLs, xmllint OK.
- Audit of built pages: 58 HTML files, 357 images (0 missing alt), 233 JSON-LD blocks all parse, 0 duplicate titles/descriptions, canonical + hreflang th/en/x-default on every indexable page, 1 H1 per page, 0 broken internal links/assets, every sitemap URL exists, hreflang/og:image targets exist. robots.txt OK (AI bots allowed). Largest assets: vivacy-paris.jpg 302 KB, gain-2021-trophy.jpg 273 KB, gain-2021-award-stage.jpg 237 KB (JPG fallbacks; WebP served). No technical fix needed on main.
- Expired promos: no Sculptra 15,990 / EM Lift 4,500 / 18,000 on built pages, kb.txt or llms.txt; Stylage Special Lips (ends 15 Dec) is not on any built page, so nothing to remove after it ends. Gift bar data-until 31 Dec 23:59 on / and /price/.
- Live: production dpl_6yKt7S6YVHRKyGGiNUQKUvyuqkQd (commit 6b70129) READY; /filler/lips/ 200 with title, canonical, hreflang, 5 JSON-LD blocks.
- Weekly page proposal: none — temple page (backlog 1) and EM Lift section (0b) still wait for the doctor; agent/seo-20261130 still unmerged (0a). LO pages still none (backlog 8).

### 2026-12-21
- Rebuild on main (0053544, shallow clone): `python3 build.py` → 0 file changes; sitemap 56 URLs, xmllint OK.
- Audit of built pages: 58 HTML files, 357 images (0 missing alt), 233 JSON-LD blocks all parse, 0 duplicate titles/descriptions, canonical + hreflang th/en/x-default on every indexable page, 1 H1 per page, 0 broken internal links/assets (1 false positive: JS string in /menu/), every sitemap URL exists. robots.txt OK (AI bots allowed). Largest assets unchanged: vivacy-paris.jpg 302 KB, gain-2021-trophy.jpg 273 KB (JPG fallbacks; WebP served).
- Found: /price/ "New Year Makeover 79,000" row had no expiry (home bands do). Main (technical, 1748810): the row now carries data-until 2026-12-31T23:59:59+07:00 and removes itself after that, same mechanism as the home bands. Price and wording unchanged. Tested with Playwright clock: 21 Dec → row shown (4 rows); 1 Jan 00:01 → row gone (3 rows), no "79,000" on the page.
- Branch agent/seo-20261221 (c5c82af, needs doctor approval): re-applied the 30 Nov content fix onto current main (layered-anatomy article TH+EN: ligaments stiffen, not loosen + link; EN hair article "best used as" → "used as"). Preview READY dpl_7mwmdezk9UTyERGnDsV1NRXRFusn. Old agent/seo-20261130 can be deleted once this is merged.
- Weekly page proposal: none — temple page (backlog 1) and EM Lift section (0b) still wait for the doctor. LO pages still none (backlog 8).
