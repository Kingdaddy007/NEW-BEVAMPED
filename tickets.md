# BEVAMPED redesign tickets for review

Prepared 28 November 2026 from the latest recorded feedback and the current implementation. The breakdown was approved to begin, then implementation was stopped at the user's request for handoff to another team. All acceptance checks remain pending. Read BEVAMPED-MASTER-BUILD-HANDOFF.md for the interrupted working-tree state and execution direction.

## Recovery checkpoint

The existing site is preserved at commit `40d3242602025e36550780315929207e1dc18052` on remote branch `codex/archive-before-rework-2026-11-28` in Kingdaddy007/NEW-BEVAMPED. The working branch remains `codex/living-aperture`. The archive precedes this draft.

## Direction to explore

BEVAMPED brings the standard of someone's work into clear view. I propose making that transformation visible through framing, light and spatial alignment. A surface approaches, its edge changes shape, and the work settles into a readable composition. Typography arrives with the surface and holds long enough to read. Each page has its own arrangement and atmosphere within the same family of movement.

Two bounded studies will challenge the current design before a direction is extended throughout the site.

**Study A — light through layered surfaces, recommended.** Broad translucent surfaces shift past each other. Their overlap changes the light and reveals real project imagery. A curved opening extends into the next section. Pointer movement changes a shallow reflection. For navigation, the selected image or menu entry establishes the opening through which the destination appears. The motion expresses clarity becoming visible.

**Study B — an editorial surface in tension.** A continuous surface gently inclines and bends with scrolling. Type and project images sit at different depths and come into alignment when their section becomes readable. The next page appears as the surface turns. This develops the bending behavior the user liked and tests whether stronger spatial continuity gives it enough character.

Both studies use BEVAMPED's existing brass logo, ink, plum, paper and ivory. Exact colors will be taken from the active tokens and checked in context. Project imagery retains its own colors. The active stylesheet also has bronze and stone accents whose usage needs harmonization. Large animated fields must leave the text readable. The home opening retains the phrase “Closing the perception gap.”

The November 27 brand reference provides positioning and honest proof requirements. Its preference for restraint now needs interpretation alongside the user's explicit request for more expressive movement. The proposal is expressive transitions and responsive surfaces with settled reading states. This is a design recommendation for review.

## What the inspection established

- The project is a Vite multi-page site with shared header, footer, page motion and media behavior.
- The current route transition is a plum and bronze curtain. It is implemented but the user rejects its character.
- Shared section edges use CSS clipping calculated from scroll position. Some atmospheric layers use canvas. “Canvas UI” in the feedback describes the visible behavior and does not mandate a renderer for every element.
- Case openings currently play short excerpts once. Three full recordings are hidden in expandable sections. Desktop and mobile recordings exist for Studio Bespoke, Laterite and XBD. The XBD desktop recording is about 86 MB, so playback delivery deserves explicit work.
- The cases currently end in clickable next-project links. Continuing to scroll does not navigate automatically.
- The original site has six process stages covering diagnosis, storyboarding, asset curation, motion, engineering and deployment. The updated brand document groups the work into four stages. Both are available to inform the new Approach content.
- The current contact form opens an email draft. Its presentation must communicate that behavior accurately.
- The supplied Good Fella screenshots show project context, challenge, solution, media and outcomes. They establish a useful storytelling sequence. Their animation timing cannot be verified from still screenshots.

## Delivery and review rules

Every ticket delivers a complete visible behavior, including its relevant copy, layout and interaction. Each has three acceptance checks. Check functionality with browser automation and inspect captured motion sequences for creative judgment. A passing script establishes behavior, while visual approval establishes taste.

For every changed route, check desktop at 1440×900, mobile at 390×844 and narrow mobile at 320×740. Verify keyboard access, reduced motion, reverse and fast scrolling, and visible content after media failure. Run the production build after each integrated slice. Retain the new form alongside the existing implementation during development, migrate routes in small batches, then remove the superseded code after route coverage passes.

Proposed local tracker destination after review is `tickets.md`. No tracker configuration was found in the inspected project locations. Publication to external issues is a separate choice.

## T01 — Compare two complete motion directions on an XBD passage

**Blocked by** None.

Build two reviewable treatments of the opening film, first explanation and transition into the team sequence. Each includes atmospheric background, title arrival, a reading hold and an exit. This provides a useful comparison against the saved version before committing the whole site to the existing bend.

**Boundary** One passage and two treatments. Full-page rollout belongs to the later tickets.

- [x] Both studies use the same real XBD content and brand palette and can be viewed beside the archived treatment.
- [x] Each demonstrates arrival, settled reading, forward and reverse exit on desktop and mobile, with captured motion evidence and a readable reduced-motion version.
- [x] Record the selected direction and its measured frame behavior, or record the specific revision needed before rollout.

## T02 — Open a compact, distinctive navigation menu

**Blocked by** None.

Replace the permanently exposed navigation with the BEVAMPED signature, Menu and “Let's work together.” Open a spacious navigation composition in which the active destination gains depth and a softly moving light edge. Keep Work, Approach, About, Commission and Contact easy to find. Remove the “All work” back link from the case openings when the shared navigation is available.

**Boundary** Navigation behavior and labels. Destination page content has its own tickets.

- [x] Every primary page and case has the compact header and all destinations are reachable through the menu with an active-page state.
- [x] Opening, closing, Escape, keyboard focus, focus return and touch navigation work, with scroll position preserved on dismissal.
- [x] Links remain available when scripting fails, long menu labels fit on a phone, and the overlay cannot trap the visitor after repeated open/close actions.

## T03 — Move between pages through a changing opening

**Blocked by** T01 for the selected movement treatment.

Replace the rejected curtain. A selected project frame expands into the destination cover. A text navigation action opens a curved area of light from the selected item, then resolves into the next page's background. The destination's title enters only after its reading surface is established. Start with a roughly 650–900 ms total transition and adjust against actual playback and loading.

**Boundary** Shared route transitions. Automatic next-project progression belongs to T10.

- [x] Header, menu, inline and project links reach their correct destinations with the selected treatment and without a flash of an unrelated background.
- [x] Back/Forward, direct URLs, modified clicks, same-page anchors and failed or delayed loads preserve expected navigation and release any overlay.
- [x] A mobile transition recording and reduced-motion check show immediate access to the destination with no duplicate opening or stuck state.

## T04 — Browse four living project previews in Work

**Blocked by** None.

Give each project a wide frame that enters individually, turns gently toward the viewer and settles. Play a seamless 2–4 second muted loop in view. Use Quantum Africa's headset moment, Laterite's cinematic opening, Studio Bespoke's room or opening composition, and XBD's Spatial Mastery sequence. The background gains slow light and depth within the shared palette. Replace the rectangular cursor badge with a restrained curved highlight at the image edge and a clearly visible “Explore project” link. Touch users see the action directly.

**Boundary** The Work listing and its preview assets. Case recordings are addressed separately.

- [x] All four correct project clips loop automatically in view, pause offscreen and open the corresponding case through a visible action.
- [x] Project entries have sequential reveal and exit behavior, and the desktop hover response has a usable keyboard and touch equivalent.
- [x] Failed autoplay preserves a correctly sized poster, only visible previews decode, and desktop/mobile captures show no overflow or duplicated media edges.

## T05 — Watch the full recording immediately inside a project

**Blocked by** None.

Make the first large screen play the supplied full website recording, silently and inline, continuing through the complete recording and looping while visible. Apply to Studio Bespoke, Laterite and XBD. Remove the expandable “Watch the full website recording” section. Preserve a clean film surface. Put an accessible site-wide motion preference in the menu so motion can be controlled without an overlay button on each film. Resume from the previous position after an ordinary offscreen pause.

**Boundary** Existing full recordings. Quantum's missing full walkthrough is handled in T09.

- [x] All three openings advance past the former short-clip endpoint, reach later parts of the full source, loop at the end and require no click under normal autoplay conditions.
- [x] Desktop/mobile sources are selected appropriately, offscreen and background-tab playback pauses, and only the visible recording loads for playback.
- [x] The film surface has no playback button overlay or duplicate hidden full player, while motion preference, reduced-motion and rejected-autoplay states remain usable through the menu or an appropriate fallback.

## T06 — Tell Studio Bespoke's story through moving details

**Blocked by** None.

Pair a clear design brief with footage of the project index, Mira Villa transformation and a verified closing/footer moment. Each excerpt sits in a deliberately composed frame with a concise explanation of the visitor problem and the design decision. A broad shot establishes context before a close view demonstrates the interaction. Reconsider the current captions against what each clip actually shows.

**Boundary** Studio Bespoke case content and section clips. Shared playback and route navigation belong to T05 and T03.

- [x] The case identifies its concept status and BEVAMPED's role accurately and explains the brief, decisions and demonstrated result without unsupported outcomes.
- [x] At least three distinct real sections are evidenced, including moving project-index and Mira Villa details, with source timestamps retained for verification.
- [x] Each explanation remains readable while its associated clip plays, and mobile presents every section in a coherent order without hover dependence.

## T07 — Give Laterite a distinct project narrative

**Blocked by** None.

Explain the opening's pacing and the progression into the work using the actual recording. Select further moments only after viewing the source. Pair wide compositions with focused moving excerpts so the case explains how the experience unfolds. Keep the case's identity visible within BEVAMPED's shared presentation.

**Boundary** Laterite story and media selection.

- [x] The case states verified scope and concept/client status and provides a clear brief and explanation of at least three evidenced design decisions.
- [x] Opening and deeper interaction excerpts match the actual site, with recorded source timestamps and intentional crop choices.
- [x] The complete case reads and plays coherently at desktop and mobile sizes, with captions adjacent to the relevant evidence.

## T08 — Show how XBD's people and services move

**Blocked by** None.

Use the actual XBD site from repository 002. Show the team expanding around Ellen and the spatial galleries for Masterplan & Landscape, Architecture and Interiors. Where movement explains the design, capture it as a short clip. Explain hierarchy, relationships and browsing behavior with plain language. Frame inferred design rationale as an interpretation until supported by project records or the user.

**Boundary** XBD case story and genuine interaction captures.

- [x] Team and all three service-gallery examples are sourced from the correct XBD build, and at least the team and a service gallery are shown moving.
- [x] The narrative identifies the challenge, BEVAMPED's verified contribution and what the interactions help visitors understand, with unsupported historical intentions flagged for review.
- [x] Service evidence remains legible on mobile and each clip enters and leaves cleanly without overlapping the next section.

## T09 — Make Quantum Africa's case specific and credible

**Blocked by** None.

Use the supplied summit Vercel deployment as the redesign source. Capture a complete walkthrough if a suitable recording cannot be located. Lead with the headset experience and connect the earlier site's limitations to concrete changes in imagery, message and navigation. Replace the generic opening label with a descriptive project introduction grounded in the actual event and work. Attribute criticism of the earlier version to the user's brief where appropriate.

**Boundary** Quantum case, full walkthrough and verified narrative. Claims about ticket sales or event outcomes require evidence.

- [x] The captured or located recording matches the specified Vercel redesign and includes the headset sequence and subsequent site content.
- [x] The case explains the initial communication problem, redesign decisions and visible result with verified project facts and clearly identified concept imagery.
- [x] The full recording works in the opening, and supporting examples show meaningful differences between the earlier and redesigned experience on desktop and mobile.

## T10 — Continue scrolling into the next project

**Blocked by** T03 and T05. Quantum's full-media handoff additionally requires T09.

The final screen becomes the next case's opening composition. “Keep scrolling to explore [project]” makes the behavior clear. Additional deliberate downward scrolling advances the route while the same title and image stay aligned. Retain click, tap and keyboard access. Preserve reverse scrolling until navigation is committed. Back returns to the prior case without immediately triggering another navigation.

**Boundary** Case-to-case progression. Studio pages retain their shared footer.

- [x] Each of the four case endings advances exactly once after deliberate continued downward input and matches the destination opening without a visible jump.
- [x] Reversing before commitment cancels progression, restored scroll positions do not trigger navigation, and Back returns to the previous case reliably.
- [x] Keyboard, touch and reduced-motion visitors have an explicit working next-project action, including when the next page or its media loads slowly.

## T11 — Explain the Approach through a visible working sequence

**Blocked by** None.

Recover the original process's useful substance and align it with the updated four stages. Show a direction brief forming from the client's priorities, material gathering into a page narrative, an actual browser composition taking shape, and the final experience being checked on different screens. Pair each stage with what the client contributes, what BEVAMPED does and what they review. Remove the detached “From drawing to room” demonstration from this page. Use a distinct illuminated working surface with scroll-driven composition.

**Boundary** Approach page and its process explanation. It does not redefine commercial scope.

- [x] All four stages explain client contribution, studio action and reviewable output, with traceability to the updated brand process and relevant original copy.
- [x] Each stage has a visual action that demonstrates its meaning, and scrolling reveals the full sequence without mandatory step clicks.
- [x] Mobile retains the demonstrations and concise readable text, and every stage remains reachable by keyboard and direct anchor.

## T12 — Make the homepage process understandable at a glance

**Blocked by** None.

Recompose How We Work around a compact progression from initial clarity to an actual finished page. Use representative content that changes as it travels through the stages. Reduce the volume of simultaneous text. Give headings, subtext and punctuation distinct timing with a clear settled state. This is the homepage invitation into the process, so each beat should answer one visitor question.

**Boundary** Homepage process section.

- [x] A visitor can see the four-stage progression and reach the full Approach page from a clear action.
- [x] Each beat pairs a visible transformation with a short explanation, including mobile where the current feedback reports missing visuals.
- [x] Fast/reverse scroll, resized viewports and reduced motion retain all stage content without overlapping or hidden text.

## T13 — Develop the homepage's rotating section and studio reveal

**Blocked by** None.

Retain “One link you can send with confidence” as the starting thought and explore a stronger connection between the moving composition and what a client understands. The composition opens to reveal positioning, relevant work and a clear next step within one destination. Rewrite supporting text into everyday language. Make the studio reveal visible and explained before interaction. Explore depth through light and occlusion around actual work, with a clear route back.

**Boundary** This homepage passage and its studio interaction.

- [x] The sequence communicates who the client is, why their work is worth considering and how to contact them using readable representative content.
- [x] The rotating composition has explicit entry, readable hold and exit, while the studio entry and exit are discoverable on touch and keyboard.
- [x] Mobile and reduced-motion views retain the same story and all actions, with no hidden content that requires discovering an unlabeled control.

## T14 — Make About feel like the studio and its founder

**Blocked by** None for layout and copy. Final portrait treatment requires an approved real photograph or clip.

Replace “One opening, two views” with a coherent account of the studio's purpose, founder and way of working. Compose a portrait area with shallow depth and moving light around the real image. Let a short founder statement connect the person to the brand. Prepare the layout using an explicitly identified asset placeholder until a suitable real portrait is available. Keep biographical claims grounded in what the user has supplied.

**Boundary** About story and portrait composition. Producing a synthetic person or invented biography is outside this ticket.

- [x] The page explains what BEVAMPED stands for, who leads it and how clients work with the studio using supported facts.
- [x] The unrelated project example is replaced and the portrait composition is demonstrated on desktop and mobile, with any outstanding asset requirement recorded.
- [ ] Final portrait acceptance requires the user's real approved asset, accurate alternative text and a stable reduced-motion layout. *(Open: layout, temporary-portrait state and reduced-motion stability verified; waiting for the user's real approved photograph/clip and alt text.)*

## T15 — Make Commission a useful, expressive comparison

**Blocked by** None.

Keep the promising Commission opening and rebuild the engagement section. Explore a set of unfolding editorial surfaces, each revealing who the engagement suits, its scope and what happens next. Ambient light shifts across the section as the reader progresses. Maintain a readily scannable comparison and visible labels for Portfolio, Showroom and Retainer. Check all commercial statements against the existing approved material.

**Boundary** Commission layout and existing offer explanation. Pricing and business-policy changes require separate agreement.

- [x] All three engagements show intended fit, included scope and existing timing terms with source verification for commercial claims.
- [x] Each engagement has a visible, usable next action and a distinct arrival/settle/exit sequence without requiring hover to compare scope.
- [x] Mobile displays every offer and its terms without horizontal clipping, inaccessible stacked panels or moving text during reading.

## T16 — Give questions a responsive, tactile interaction

**Blocked by** None.

On homepage and Commission, introduce a small light deformation along the active question. Opening a question releases the answer with a measured reveal while its marker changes shape. The answer remains still for reading. Reuse the useful questions from the original site and check answers against current terms. Treat pointer behavior as enhancement, with equally clear focus and tap responses.

**Boundary** FAQ content and behavior on the two pages.

- [x] Every retained question opens and closes by mouse, touch and keyboard with correct expanded state and readable answer content.
- [x] Pointer/focus and open/close states visibly respond, repeated fast toggles settle correctly, and reduced motion preserves the state changes.
- [x] The original question inventory is reconciled, omissions are explained, and all payment, timing and scope answers are checked against current approved terms.

## T17 — Turn Contact into a welcoming place to begin

**Blocked by** None.

Use “Let's work together” as the proposed lead and create a distinct composition with an illuminated surface behind the form. Focus changes the light subtly while fields stay anchored. Clearly explain what information helps the first conversation. Make the form, email route and existing booking route easy to use. Match button motion to the shared light-and-depth language.

**Boundary** Contact presentation and the existing submission mechanism. A new backend or external delivery service is a separate decision.

- [x] Labels, validation and available contact routes work on desktop, touch and keyboard, with form values preserved after validation errors.
- [x] The current email-draft action is stated accurately and opens a correctly encoded draft, with a usable direct-email alternative.
- [x] The background, field focus and CTA respond visibly without shifting input targets, reducing text contrast or hiding validation messages.

## T18 — Complete the footer's arrival and departure on every studio page

**Blocked by** T01 for the selected section-edge treatment.

Treat the invitation and footer links as a continuous closing composition. A changing edge introduces the invitation, and a second shaped transition reveals the lower navigation and legal area. Use autonomous light movement with optional pointer influence. Keep the wordmark proportionate, actions unmistakable and layout comfortable on wide laptops. Apply the same behavior wherever the studio footer appears. Project cases retain their next-project ending.

**Boundary** Shared studio footer and its integration.

- [x] Home, Work, Approach, About, Commission and Contact show the same footer behavior and working contact, social and legal links.
- [x] Both the upper and lower footer boundaries use the chosen movement treatment, with captured forward and reverse scroll evidence and no remaining accidental dividing rule.
- [x] Wide laptop and mobile layouts keep all links visible and clickable, ambient light works without a pointer, and motion preferences are honored.

## T19 — Carry the selected visual language through every page

**Blocked by** T01. Can migrate each route as its individual ticket lands.

Extend the chosen edges, light behavior, heading reveals, supporting-text timing and action feedback across homepage, inner pages and cases. Give each page its own composition within the shared palette. Case video stages receive depth and atmosphere. Work and About receive distinct background treatments. Buttons show a contained light response and slight depth change while their clickable bounds stay fixed. Remove superseded styles and handlers only after route coverage is verified.

**Boundary** Integration and consistency. New sections or services fall outside this ticket.

- [x] A route-by-route capture sheet covers all ten primary/case routes, showing section transitions, title/subtext timing, backgrounds and interactive states.
- [x] The logo colors match the established mark, typography stays legible, selected motion appears at relevant boundaries, and content remains available during reduced motion or renderer failure.
- [x] Each migrated route builds and passes its interaction checks before superseded code is removed, with no duplicate listeners, competing animations or media surfaces left behind.

## T20 — Verify the complete experience and publish the local review build

**Blocked by** T02–T19 for final acceptance. Measurements begin with the first changed route.

Run representative journeys through discovery, project reading, next-project progression, process, scope and contact. Compare the new motion against the archived version on the same machine and browser. Record performance with actual clips playing. Resolve heavy sections before presenting the review build. The deliverable is the local review site and evidence of completed tickets.

**Boundary** Local validation and review delivery. Production deployment is a separate user decision.

- [x] The production build contains all primary, case, legal and existing additional entry points, and every primary navigation journey passes without page errors or broken media.
- [x] Desktop/mobile journeys, keyboard access, reduced motion, network delay and Back/Forward pass, including the full-recording and next-project behaviors.
- [x] Record p95 frame intervals, long tasks and media transfer for representative sections against the saved baseline, resolve regressions exceeding 10% under matched conditions, and provide motion captures for visual review with any residual limitation stated.

## Dependency review and proposed order

The hard dependencies are T01 → T03, T18 and T19, plus T03 + T05 → T10. Quantum's full-media continuation also needs T09. T20 is the final integration gate across T02–T19. These edges are acyclic.

T01, T02, T04–T09 and T11–T17 can start independently. Recommended working order is T01, T02, T05 and one fully revised XBD case, followed by Work, the other cases and next-project navigation. Then revise Approach and the related homepage passages, followed by About, Commission, questions, Contact and the footer. Apply T19 incrementally and measure continuously for T20. Suggested order expresses creative efficiency rather than extra blocking requirements.

## Decisions and assets still needed

- Ticket size and blocking edges need the user's review before tracker publication, as required by the explicitly invoked skill.
- The founder portrait remains an asset dependency for final About completion. Its surrounding design can proceed.
- Studio Bespoke's Work preview can start from the current room/opening footage. The preferred exact moment remains open for visual judgment.
- Quantum needs a full walkthrough located or captured. Three other projects already have full recordings.
- Unknown project history, attribution, commercial results and founder biography need confirmed source material before being presented as facts.
- Creative approval remains open even after automated acceptance checks pass.

## Verification summary (local review build)

Independent verification by @verifier on production `dist/` (Chrome 158.0.8127.37, 1440×900, 1680×960, 390×844, 320×740, keyboard, reduced motion, paused motion). Each ticket's three acceptance checks were run in a real browser; creative approval remains the user's.

| Tickets | Verified in board post |
| --- | --- |
| T01 | #40 |
| T02 | #39 |
| T03 | #47 |
| T05 | #35 |
| T04, T06, T07, T08, T09, T10 | #56 |
| T11, T14 | #58 (after clipping fixes from #51/#55) |
| T12, T16 (Home), T18, Home T19 | #54 |
| T13 | #60 (after Spread-mode fix from #53/#57) |
| T15, T16 (Commission), T17 | #52 |
| T19, T20 | #60 |

Open items (not blocked by code):
- **T14 check 3** stays unchecked: the founder portrait is an explicitly labelled temporary state until the user supplies a real approved photograph or clip and alt text.
- Facts awaiting the user: public founder name and biography, Quantum Africa commissioned-versus-concept status, public pricing or Personal Flagship tiers, XBD inferred design rationale, Studio Bespoke Work preview moment.
- T20 was measured on a host that dropped from 60 Hz to 30 Hz vsync between the baseline and final captures, so a same-state back-to-back comparison was also run (see RETURN-PACKAGE.md). Desktop single-frame skips on editorial pages should be spot-checked on 60 Hz hardware.
