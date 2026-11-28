# BEVAMPED redesign — return package

Prepared 28 November 2026 for review against `BEVAMPED-MASTER-BUILD-HANDOFF.md` (lines 218–226). All 20 tickets in `tickets.md` were independently verified in a real browser by the verifier role; creative approval remains the user's.

## 0. Where things are

| Item | Value |
| --- | --- |
| Repository | `C:/Users/Oviks/Documents/BEVAMPED-living-aperture` |
| Branch | `codex/living-aperture` |
| Starting checkpoint | `40d3242602025e36550780315929207e1dc18052` (also on remote `codex/archive-before-rework-2026-11-28`) |
| Milestone commit | One local commit on top of the checkpoint. Its hash is the branch HEAD (`git rev-parse HEAD`) and is reported on the swarm board. Nothing was pushed. |
| Production build preview | `http://127.0.0.1:4198/` — `vite preview` serving `dist/` (this is what the verifier measured) |
| Dev server | `http://127.0.0.1:4196/` — `vite` dev server on the working tree, also serves `/studies/t01.html` |
| Interrupted-edit backup | `scratch/interrupted-backup/` (patch plus three untracked files; `RESEARCH-TRUTH-SHEET.md` holds the brand, terms and FAQ research) |
| Media provenance | `scratch/media-sheets/CLIP-INVENTORY.md`, `MEDIA-TIMESTAMP-MAP.md` |
| Ticket status | `tickets.md` (59 checks ticked, 1 open: T14 portrait) |

## 1. Chosen direction and departures

**Study A — light through layered surfaces**, combined with Study B's `plateauPhase()` discipline (a guaranteed zero-drift reading hold). Reasons recorded from T01 (#28, verified #40):

- Overlapping warm translucent planes and a curved opening express "making real work visible" without card gutters or Good Fella-style effects.
- It extends to route transitions (T03), the two footer edges (T18) and each page's own atmosphere (T19) while staying one recognisable grammar.
- Study B's hinged sheets left dark gaps between sections, which fought continuous pages such as Commission and the footer, and needed the perspective halved on phones.
- Frame behaviour: Study A p95 17.5 ms desktop and 16.9 ms mobile with no long tasks, inside the 18.5 ms ceiling set by the baseline.

Departures from the handoff proposals:

- The shared contract lives in `src/utils/motion-contract.ts` (promoted from `src/studies/`), per the `src/utils` boundary in `AGENTS.md`.
- Case openings are cropped to the recorded frame (the Studio Bespoke and XBD recordings carry 86 px black bars top and bottom) rather than letterboxed.
- Quantum's headset caption labels the interior as illustrative concept imagery.
- The Contact form is described as opening an email draft before submission, with direct email, booking and WhatsApp alongside it.

Shared contract: `document.documentElement.dataset.motion` (`auto` | `paused`), `localStorage['bevamped-motion']`, window events `bevamped-motion-change`, `bevamped-play-media`, `bevamped-autoplay-blocked`, plus OS `prefers-reduced-motion`. `commitCaseHandoff()` in `src/showroom/page-curtain.ts` carries the case-to-case handoff.

## 2–3. Capture index

All paths are under `C:\Users\Oviks\.gemini\antigravity\brain\<folder>\`. Folders: **N** `97a8aa94-c3cf-49d9-bd7d-e8d4bea31b32` (nav), **M** `63af84b1-4fe6-4cef-bada-3030301c700c` (motion), **C** `785ce3c5-4385-4bf5-93bd-e1b4929d8052` (case media), **S** `9b29c881-93b4-45c1-aacd-2c7de3d0ee3b` (studio pages), **V** `a3c57a68-c0e1-41d2-a271-802ae1044340` (verifier). The independent captures in V are the ones to open first.

| Area | Desktop | Mobile / narrow |
| --- | --- | --- |
| Baseline (checkpoint) | V `baseline-40d3242-xbd-1440x900.png` | V `baseline-40d3242-xbd-390x844.png` |
| Motion study A / B (T01) | V `verify-t01-study-a-arrival.png`, `-transition.png`, `-team.png`, `verify-t01-study-b-transition.png`, `verify-t01-reduced-motion.png` | V `verify-t01-study-a-mobile-390x844.png` |
| XBD journey, full recording | V `verify-t05-xbd-collective-desktop.png`, `redesign-final-xbd-1440x900.png` | V `verify-t05-xbd-mobile-390.png`, `-320.png`, `redesign-final-xbd-390x844.png` |
| Autoplay-rejected fallback | V `verify-t05-xbd-autoplay-fallback.png` | — |
| Menu | V `verify-t02-desktop-home-open.png` | V `verify-t02-mobile_320-docked.png`; N `t02-mobile-390-menu-open.png`, `t02-mobile-320-menu-open.png` |
| No-JS header | V `verify-t02-nojs-1440-fixed.png` | V `verify-t02-nojs-320-fixed.png` |
| Page transition | V `verify-t03-desktop-project-depart.png`, `verify-t03-desktop-aperture-depart.png` | V `verify-t03-mobile-390-depart.png`, `-arrived.png` |
| Next-project continuation | V `verify-t10-handoff-charging-1440.png`; C `t10-next-study-handoff.png` | — |
| Home hero, process, rotating section, studio | V `verify-home-hero-settled-1440.png`, `verify-home-t12-settled-1440.png`, `verify-home-t13-studio-spread-fixed.png` | V `verify-home-t12-390.png` |
| Home questions | M `home-t16-faq-desktop.png` | — |
| Work | V `verify-t04-work-1440.png` | V `verify-t04-work-390.png`; C `t04-work-narrow-320.png` |
| Studio Bespoke / Laterite / XBD cases | V `verify-t06-bespoke-excerpt.png`, `verify-t08-xbd-masterplan.png`; C `t07-laterite-spreads-desktop.png`, `t08-xbd-team-desktop.png` | — |
| Quantum Africa | V `verify-t09-quantum-opening-1440.png`, `verify-t09-quantum-compare-1440.png` | V `verify-t09-quantum-mobile-390.png` |
| Approach | V `verify-studio-approach-1440-settled.png`; S `studio-approach-desktop-stage1.png`, `-stage4.png` | S `studio-approach-mobile390.png` |
| About | V `verify-studio-about-1440-fixed.png`; S `studio-about-desktop-founder.png` | S `studio-about-mobile390.png` |
| Commission and its questions | V `verify-studio-commission-tiers.png`, `verify-studio-commission-faq.png` | S `studio-commission-mobile390-tiers.png` |
| Contact | V `verify-studio-contact-ready.png` | V `verify-studio-contact-320.png` |
| Footer, upper boundary | V `verify-t18-footer-upper-1440.png`; wide laptop V `verify-t18-footer-wide-1680-settled.png` | M `t18-footer-mobile-320.png` (both boundaries at 320×740) |
| Footer, lower boundary | V `verify-t18-footer-lower-1440.png` | M `t18-footer-mobile-390.png` |

Motion was verified by measurement and sequence checks on the board (scroll sweeps, playback timestamps, overlay state), not from stills alone. No screen recording of a transition exists; that is a gap worth reviewing in person.

## 4. Media inventory

Full tables are in `scratch/interrupted-backup/RESEARCH-TRUTH-SHEET.md` §4 and `scratch/media-sheets/CLIP-INVENTORY.md`. Summary:

**Full recordings** (`public/more-than-a-gallery/projects/`, silent H.264, all with `moov` before `mdat`):

| File | Size | Frame | Duration |
| --- | --- | --- | --- |
| `xbd-collective-desktop.mp4` | 82.42 MB | 1920×1078 @ 60 fps | 171.13 s |
| `xbd-collective-mobile.mp4` | 31.74 MB | 1280×718 @ 30 fps | 171.13 s |
| `studio-bespoke-desktop.mp4` | 21.72 MB | 1920×1078 @ 60 fps | 65.55 s |
| `studio-bespoke-mobile.mp4` | 15.48 MB | 1280×718 @ 30 fps | 65.57 s |
| `laterite-desktop.mp4` / `laterite-mobile.mp4` | 5.55 MB each (byte-identical) | 1280×640 @ 30 fps | 50.37 s |

**Excerpts cut from those recordings** (`public/aperture/clips/`, 1280×604 for Bespoke and XBD after cropping the black bars, 1280×640 for Laterite, 30 fps, silent, fast-start):

| Clip | Source and timestamps |
| --- | --- |
| `bespoke-work-preview.mp4` | studio-bespoke-desktop 1.5–4.5 s |
| `bespoke-index.mp4` | studio-bespoke-desktop 22.0–27.0 s |
| `bespoke-mira-villa.mp4` | studio-bespoke-desktop 29.0–38.0 s |
| `bespoke-footer.mp4` | studio-bespoke-desktop 62.0–65.5 s |
| `laterite-work-preview.mp4` | laterite-desktop 3.5–7.5 s |
| `laterite-opening.mp4` | laterite-desktop 2.0–10.0 s |
| `laterite-rooms.mp4` | laterite-desktop 14.0–21.0 s |
| `laterite-reserve.mp4` | laterite-desktop 28.0–33.5 s |
| `laterite-diagnostic.mp4` | laterite-desktop 39.5–44.5 s |
| `xbd-work-preview.mp4` | xbd-collective-desktop 5.5–9.5 s |
| `xbd-team-ellen.mp4` | xbd-collective-desktop 83.5–89.5 s |
| `xbd-masterplan-motion.mp4` | xbd-collective-desktop 111.0–118.0 s |
| `xbd-architecture-motion.mp4` | xbd-collective-desktop 144.0–150.5 s |

**Quantum Africa**, captured live on 28 Nov 2026 with Chrome 158 (Playwright screencast piped to ffmpeg; the page's study-tools panel hidden):

| File | Source | Result |
| --- | --- | --- |
| `quantum-walkthrough-desktop.mp4` | `https://quantum-africa-summit-2026.vercel.app/` | 10.88 MB, 1280×720, 78.9 s, hero through closing |
| `quantum-walkthrough-mobile.mp4` | same, 390×844 touch | 6.54 MB, 63.97 s |
| `quantum-work-preview.mp4` | cut from the desktop capture, 5.5–9.0 s | 3.5 s headset-to-courtyard |
| `quantum-earlier-desktop.webp` | `https://summit.quantumafricaai.com/` | earlier site hero |
| `quantum-redesign-vr.webp`, `quantum-redesign-voices.webp` | the redesign | stills for the before/after |

The Quantum recording is a capture of the deployed redesign, not a recording supplied by the user. XBD gallery stills `xbd-masterplan.webp`, `xbd-architecture.webp`, `xbd-interiors.webp` and `xbd-people.webp` were verified on disk. Source for XBD is the recording; repository `Kingdaddy007/002` (main `5f963ec`, 7 July 2026) was inspected but nothing was captured from it.

## 5. Facts and assets awaiting you

1. **Founder portrait or short clip (T14).** About shows an explicitly labelled temporary portrait state. Final acceptance needs your approved image and alt text.
2. **Public founder name and biography.** The page uses only studio-level statements; nothing biographical is published.
3. **Quantum Africa status.** Earlier copy called it a "client website", "event website" and "summit website redesign". The case now says "Summit website redesign" neutrally. Confirm whether it was commissioned or a concept, and whether any outcome claim may be made (none is).
4. **XBD design rationale.** Statements about why XBD's structure was chosen are framed as interpretation until you or project records confirm them.
5. **Studio Bespoke Work preview moment.** The opening-room clip (1.5–4.5 s) is used; the Mira Villa morph (33.5–36.5 s) is the alternative.
6. **Public pricing and Personal Flagship tiers.** The site keeps quote-on-first-call and the 50% deposit. The older ₦ price bands and "spots left" badges were deliberately not carried over.
7. **FAQ wording change.** The original answer for "why 4–6 weeks" credited an "AI-accelerated" system. It was replaced with scope, readiness and review factors. Say if you want the original claim back.

## 6. Build and browser results

- `npm run build` exits 0 and produces all 15 entries: `/`, `/work/`, the four cases, `/approach/`, `/about/`, `/commission/`, `/contact/`, `flagship/`, `flagship/work.html`, `privacy.html`, `legal.html`, `more-than-a-gallery/`.
- The verifier loaded every primary and case route at 1440×900, 1680×960, 390×844 and 320×740: 0 console errors, 0 page errors, 0 broken images, 0 horizontal overflow. Keyboard, reduced motion, paused motion, Back/Forward, no-JS header, rejected autoplay and 404 media were each exercised on the relevant routes (#35, #39, #47, #52, #54, #56, #58, #60).
- Defects found during verification and fixed before sign-off: Approach heading clipping and About opening overlap (#51 → #55 → #58); Home studio "Spread" title straddling the photo seam (#53 → #57 → #60); no-JS header covering the heading (#25 → #36 → #39).

**Performance (T20).** Environment: Windows 11, 8 logical cores, headless Chrome 158 via Playwright, localhost, same script as the baseline (`scratch/measure_baseline.py`), 40 steps down and 15 up at 60 ms. The host dropped from 60 Hz to 30 Hz vsync between the baseline and final captures, so absolute frame times are not comparable across the two runs. A back-to-back run in the same power state is the fair comparison.

Back-to-back, desktop 1440×900, same 30 Hz state:

| Route | Checkpoint p50 / p95 / max (scroll long tasks) | Redesign p50 / p95 / max (scroll long tasks) | p95 change |
| --- | --- | --- | --- |
| `/` | 49.9 / 181.2 / 783.2 ms (1 / 69 ms) | 33.3 / 67.8 / 250.0 ms (3 / 183 ms) | −62.6% |
| `/work/xbd-collective/` | 33.3 / 33.5 / 116.6 ms (0) | 33.3 / 33.5 / 36.8 ms (0) | 0% |
| `/contact/` | 33.3 / 33.5 / 66.7 ms (0) | 33.3 / 63.0 / 67.0 ms (1 / 54 ms) | +29.5 ms, one dropped 30 Hz frame |

Media transferred during the sweep (redesign against the 60 Hz checkpoint run):

| Route | Redesign | Checkpoint |
| --- | --- | --- |
| `/` | 2214.1 KB | 2642.6 KB (−16.2%) |
| `/work/` | 3765.0 KB | 647.7 KB (now plays four real MP4 previews) |
| `/work/xbd-collective/` | 3334.1 KB | 1556.9 KB (full 171 s recording plus three motion clips; 2.64 MB of video over the sweep) |
| `/approach/` | 815.2 KB | 524.8 KB |
| `/commission/`, `/contact/` | 442.7 KB | 442.7 KB |

Mobile 390×844 held base-tick parity on all five inner routes with 0 scroll long tasks.

## 7. Known defects and incomplete checks

1. **T14 check 3 is open** until your portrait and alt text arrive (reproduce: open `/about/`; the portrait stage is a labelled placeholder).
2. **Desktop frame skips on editorial pages.** Under 30 Hz headless software compositing, `/work/`, `/approach/`, `/commission/` and `/contact/` occasionally quantise a single frame from 33.3 to 66.6 ms (0 scroll long tasks in the main sweep). Suspected cause: full-viewport blur and filter layers. Spot-check on a 60 Hz machine before publishing.
3. **Home on desktop** logged 3–4 scroll long tasks (about 180–230 ms total) under single-browser isolation. It is faster than the checkpoint at p95 but not free of long tasks.
4. **XBD tail seeking.** The 82 MB, 60 fps recording streams with range requests and fast-start, but seeking near its end is slow. An optional 30 fps transcode (`xbd-collective-desktop-web.mp4`, about 38 MB) was not produced; the original is untouched.
5. **`/studies/t01.html` at 320×740:** the "Study B · Tension Surface" tab text clips about 6 px past its pill.
6. **Not measured:** a real phone, a wide laptop beyond 1680×960, slow network throttling and a screen recording of motion. The dev server on 4196 is not a production build.
7. **Copy** was verified for function and accuracy against approved terms, not for final wording; the founder-voice copy on About and the Contact guidance are drafts for your edit.
