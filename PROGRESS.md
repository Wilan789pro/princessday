# Task 10 – Fire, and the dark-screen bug: progress

Branch `feature/polish-3` (from main 4aa5e2a). Ship once, at the end. `JOURNEY_EPOCH` bumped to `2026-12-07a`.

- [x] 1 Dark screen after opening the chamber.
  - Root cause (reproduced): a tab opened before a deploy asks for the old hashed chunk names (`Constellation-DdRisCxU.js`, `Constellation-BPQCbfpY.css`). GitHub Pages no longer has them (404), so React.lazy rejects ("Unable to preload CSS" / "Failed to fetch dynamically imported module"). With no error boundary React unmounts the whole tree: `#root` has 0 children and only the dark blue page background is left. Reloading works because the fresh index.html names the new chunks. Reproduced on Chromium and WebKit with a real build, a renamed "redeploy" and the chamber opened in the old tab (screenshot: a solid dark blue page).
  - Not the cause (checked): 20× chamber open/close on Pixel Chromium and iPhone 17 WebKit (20/20 healthy each), slow 3G (never blank, settles in ~8 s), a tab frozen in the background mid-transition (recovers).
  - Fix (`src/utils/chunks.tsx`): a failed chunk or Vite's `vite:preloadError` reloads the page once, guarded by a sessionStorage stamp (`prism:chunk-reload`, once per 10 minutes, so never a loop), and keeps her place (`prism:resume`: the stars, the realm and the open gift). Every lazy part uses a resilient `lazy` inside a `ChunkBoundary`: if it still fails, "The stars are still settling ✨" with "Try again" (imports afresh) and "Reload the page". index.html has the same guarded reload for a page whose app cannot even start (it stands down once the app has booted).
  - After the fix (both engines): stale tab opens the chamber → one reload, back in the stars (and in the realm/gift she had open); a chunk missing for good → the fallback, and "Try again" recovers once the chunk is there; a stale index whose main bundle is gone → one reload, the app starts.
  - Tests: `utils/chunks.test.tsx` (the stale-deploy reload and its guard, the resume point, a failed import showing the fallback, "Try again" re-importing, every lazy part wrapped).
- [x] 2 Fire in the Flight: `gifts/dragons/FlameStream.tsx`, a cartoon flame stream – a tapered cone of layered flame (red-orange, orange, a yellow-white core, a soft glow), flickering edges with licking tongues, embers, a burst of sparks where it lands and a smoke puff as it lets go. It leaves from a marker in her dragon's head, read every frame, so it stays on the mouth while she flies, bobs and nods (measured: ~1 unit from the mouth for the whole breath). One breath lasts ~0.68 s. Rate limit (one per 0.6 s) and the reduced-motion warm glow kept.
- [x] 3 Fire in the Lanterns: on DRACARYS her head turns (about the top of the neck) to aim at the next unlit lantern, the same stream travels to it and sweeps across the next ones in turn; each lantern lights only when the flame touches it (a white-gold flash, its glow blooms, then it floats up). One breath at a time. Lanterns are lit across the lake from left to right, so a sweep moves between neighbours. Unlit lanterns are soft cream paper. Reduced motion: lit at once with the still warm glow, as before.
- [x] 4 Feathered wings: no more ladder-like stick. The arm bone is gone from the feathered wing; one slim, smooth, tapered leading edge (no joints) lies over the feather bases, the coverts run all along the arm, and the far wing is one soft silhouette (no outlines between its feathers, no sky between them).
- [x] Tests: `gifts/task10.test.tsx` (timeline 0.6–0.8 s, sweep and touches, the cone and its layers, follows the mouth, lanterns lit only on touch, cream paper, flash and bloom, the wing).

# Task 09 – Spoiler-free subtitles, Star Jar reading, cake decorations: progress

Branch `feature/polish-2` (from main b95b0f4). Ship once, at the end. `JOURNEY_EPOCH` bumped to `2026-12-06a`.

- [x] 1 No spoilers in realm copy. New realm lines (content/gifts.ts):
  - Her Kingdom: "A castle on the hill, its windows lit for her."
  - Her Heart: "Something kept safe, just for her."
  - Her Dragon: "Something stirs beneath the mountain."
  - The Lounge: "Fairy lights, a soft sofa, and the night to herself."
  - THE 25th STAR: "The last star – and the brightest."
  - The Lounge page no longer opens as "1D Lounge – A girl’s first love" (that named the gift inside while it was sealed); the realm stays "The Lounge" and the gift keeps its "1D Lounge – A girl’s first love" title inside. `openName`/`openLine` removed from realms.
  - `SPOILER_WORDS` per realm + `constellation/spoilers.test.tsx`: each line and the page's heading on arrival contain none of the realm's banned words or its gifts' title words; sealed cards, "Not yet…" and the star reveal line are neutral. ("star" is the sky's own word and is not banned.)
  - The Kingdom page's moon moved to the upper left (it sat under the close X).
- [x] 2 Star Jar: tapping the jar floats a star up that unfolds into the reason, on an overlay centred on screen over a soft dim veil: "Reason N of 25", her words, "Fold it away ✨". Escape and a tap outside close it too (capture-phase keys, so only the reason closes). On close the star flies to its place in the heart; a lit star in the heart is a button that reopens its reason. Fits iPhone 17 and 360 px (max-height 100svh, the text scrolls inside the card only if needed). Focus goes to the button and returns to the jar / star. Reduced motion: a fade. The old in-page card and its arrows are gone.
- [x] 3 Cake decorations (gifts/kingdom/cakeDecor.tsx, original SVG): a gold glittered "25" topper on two picks on the top tier (4 candles there now, 9 on the middle ledge – still 25); "Princess Prism" piped in a hand-drawn single-stroke script (no font: same on every phone) with a drawn heart and diamond each side and a tiny piped ™; sugar hearts and diamonds on the middle and top tiers, each between two candles. Test: candles clear of the topper and picks, sugar never behind a candle, script within the tier, no emoji/text glyphs.
- [x] 4 Ship. Typecheck, 354 tests, both builds (main chunk 154.55 kB gzip). Journey QA on iPhone 17 WebKit from a fresh profile: 101/101 (no-spoiler lines on every realm page, the moon clear of the X, the Star Jar overlay – every reason in view with no page scroll, closed by the button, Escape and a tap outside, reopened from a star in the heart – and the cake decorations). Epoch wipe passed. Star Jar overlay with a very long reason fits at 360 px and on iPhone 17 (text scrolls inside the card only). Cake screenshots: lit, blowing out, fireworks.
  - Found and fixed on the way: at 360 px the "Continue ✨" button appearing on her first tap wrapped to a second row and the centred panel jumped 20 px mid-tap, so a tap on "Light the candles" could miss. Continue's place is now kept (invisible) from the start. Hold to blow also completes on release if held ≥ 1 s even when the phone ran no frame in between.

# Task 08 – Polish from the owner's phone test: progress

Branch `feature/polish` (from main 178d9cc). Ship once, at the end. New check profile: Playwright "Pixel 7" (Chromium), normal and force-dark, next to iPhone 17 (WebKit).

- [x] 1 Data reset – `src/utils/epoch.ts`, applied first thing in `main.tsx` (`utils/epochBoot.ts`), before any store is read.
  - `JOURNEY_EPOCH = '2026-12-05a'` (bumped in this task); stored in `prism:epoch`. A different (or missing) stored epoch wipes every post-birthday key from local and session storage, then records the new epoch.
  - Wiped (`POST_BIRTHDAY_KEYS`): journey, visited, constellation-seen, avatar v2 (+ legacy v1), Atelier portrait, cake wish, love letter, Star Jar, Open When, bracelets, dragon, and every legacy gift key (surprise, legend, dessert, grimoire, tea, passport, dreams, journal, mixtape, capsule).
  - Kept (`KEPT_KEYS`): sound, reached25, star entrance, bouquet, star wish, garden secrets, owner key, the epoch itself. `epoch.test.ts` lists both exactly and fails if a new key is in neither list.
  - "Lock again" now also wipes every post-birthday key (owner retests from a true fresh start).
  - **Bump `JOURNEY_EPOCH` on every release up to and including the 17 December final deploy. Never bump it after 18 Dec 00:00 (Mauritius) – it would erase her progress.**
  - Freeze guards: (1) at runtime nothing is ever wiped once `now ≥ BIRTHDAY_MS` (the new epoch is only recorded); (2) `epoch.test.ts` – run by CI before every deploy – requires the epoch to be a pre-birthday date (`2026-12-01a` … `2026-12-17z`), and from the birthday on requires `FROZEN_EPOCH` to be set and equal to `JOURNEY_EPOCH`. **In the 17 December release set `FROZEN_EPOCH = JOURNEY_EPOCH`**; any later change of either fails the build.
  - Fresh-start check (production preview, Pixel 7 + iPhone 17): stale bracelet / hatched dragon / avatar / journey from an "older release" wiped, earlier gifts kept, the egg unhatched.
- [x] 2 Cake music – her song fades the ambience out over 0.5 s and keeps it silent; it comes back over 2 s when the song ends, or after the candles are blown once the fireworks have settled (celebration 1.1 s + 6.2 s show); leaving the cake also restores it. The mute toggle now also mutes the song itself (a media element outside the synth).
- [x] 3 Royal Atelier
  - Sunglasses + crown: folded and hooked on the neckline by one temple, lenses hanging just below the edge with a soft shadow (every gown neckline and the jacket); without a crown they stay pushed up on her head. Accessible name: "Sunglasses: hooked on her neckline".
  - Details in their own zones: Print on the bodice and skirt fabric only, lighter (17 px repeat) and inset from the neckline / waist / hem; Diamonds = a jewelled band of small brilliants along the neckline and the waist (light SVG); Sparkle only along the hem edge (glints + tiny dots). Render test with all three on, every silhouette × colour.
  - Captions wrap to two lines instead of being cut ("Sparkle hem" in full at 360 px).
  - Fringe: one smooth closed curve of tapered cubic strands, parted, one soft wisp – the scribble lines are gone.
  - Arms: a gentle curve and taper (slimmer at the wrist), softer hands with a thumb.
- [x] 4 The Flight – the dragon now lives inside the world svg, so it stands exactly on the ground.
  - Before take-off: standing on a grassy hill at dusk (the sky now runs dusk → night), wings folded, Princess Prism in the saddle.
  - Take-off: crouch (0–0.45 s), wings spread, two strong flaps (0.6 s each), a dust-and-sparkle puff, lift-off; then the flight.
  - Landing: a glide down to the lake shore, a landing puff, wings open, then folded; it ends standing, never hovering.
  - Tap to breathe fire: a playful flame arcs from the mouth to the tapped point with warm sparkles where it lands; at most one per 0.6 s; never pauses the flight; one-time hint "Tap the sky to breathe fire 🔥". Reduced motion (the panorama): a small warm glow at the tap point.
  - Rider ×1.53 (0.3 → 0.46), leaning 9° forward, her front arm reaching to the saddle handle (computed from the pose), hair streaming back.
  - Moon: the crescent only (no disc). Ripples: soft irregular arcs, gently drifting (`Ripples.tsx`, shared with the Lanterns). Clouds drift behind the pair.
- [x] 5 The 25 Lanterns – the dragon is drawn after every lantern (always in front); lanterns rise behind it, the distant (higher) ones smaller and dimmer; no saddle in this scene; the same ripples.
- [x] 6 Grown dragon art – see the iteration log below.
- [x] 7 Grey discs – root cause and fix below.
- [x] 8 THE 25th STAR – her name ❤️💎 Princess Prism 💎❤️™ under her, same style and baseline as her dragon's name; eyebrow "Star V"; the tiny wrist bracelet removed.
- [x] 9 Design Your Dragon – two tabs: Look (wings, horns, eyes, pattern, name) and Colours (body, belly, wings, horns).
- [x] 10 Ship. Typecheck, 340 tests, both builds (main chunk 154.55 kB gzip). Journey QA on iPhone 17 WebKit from a fresh profile: 90/90. Epoch wipe on Pixel 7 Chromium and iPhone 17 WebKit. Flight (take-off, tap-fire, landing) on WebKit and Pixel 7 normal, force-dark and reduced motion. Lanterns, glows and the Atelier at 360 px force-dark. No console errors. The Flight clock now takes steps of up to 250 ms per frame (was 100), so take-off keeps real time on slow devices.

### Grey discs (Android): root cause and fix
Every "glow" that showed as a grey circle was a flat, semi-transparent solid circle (the realm stars' r=4.6 at 30 %, the finale lanterns' r=3 at 18 %, the Flight moon's r=34 at 18 %, plus the torch, the Lounge bulbs, the bracelet charm, the realm page lamp and the gift-frame halo) – not a glow at all, but a hard-edged disc. Reproduced in Chromium (Pixel 7, normal and force-dark) as visible discs; our page declares `color-scheme: only dark`, so Chrome's own auto-dark leaves it alone, but a browser dark mode that recolours anyway (Samsung Internet) turns those discs grey and opaque. Fix: a shared `components/Glow.tsx` – a radial gradient that fades to a fully transparent edge (colour set through style, so CSS variables work) – used for every such site; repeated glows share one gradient. The moon disc is simply gone. A test walks every component and fails on any large, faint, flat-filled circle.

### Grown dragon – iteration log (Task 08)
1. Iteration 1 (`private/dragon-stages.png` with a new "ready to fly" cell): the wing arm became one slim tapering bone (shoulder 10.5 → elbow 7 → wrist 4.2, with a gentle bow and a joint bump); feathered wings cut to 5 primaries / 6 secondaries / one covert row over the arm; the neck thickened to 70 (stand) / 62 (fly) at the chest with a slower taper; a real fairy down-stroke pose; a folded wing pose; the rider ×1.53. Review: the neck now flows into the chest and the classic arm reads as a bone – but standing, she sat on the neck and covered the dragon's head, and the feathered wing still read as a fan.
2. Iteration 2: the standing seat moved back onto the shoulders (236,140 → 206,146); feathers cut again to 4 long primaries, 5 secondaries and 5 coverts, narrower and longer. Review: clear rows of long feathers; she sits on the back with the head free. Kept.

# Task 07 – Skin tone, grown dragon redesign, any dragon colour: progress

Branch `feature/dragon-art` (from main 4529711). Ship once, at the end.

- [x] A skin tone: `src/avatar/likeness.ts` now skin #FFAD7A, skinShade #CE9573, blush #DF8168 (lip, hair, hairSheen, eyes, liner unchanged). Checked on iPhone 17 (WebKit) in the Atelier, the Lounge (seated), the Lanterns boat and the finale.
- [x] B grown dragon redesigned (`GrownDragon.tsx`); hatchling and young unchanged in shape; fairy wing kept in style, scaled.
  - Face: her hatchling's – big almond eyes in her eye style (sparkle / starry / happy; no slit pupils), the far eye just visible past the brow, cheek blush, short rounded snout with a smile, belly-coloured ear fins, her horns / crown scaled up.
  - Body: tubes along Bézier spines – a long S-curved neck, lifted chest, head ≈ 1/5 of the body; a rounded muscular thigh with knee, hock and foot; forelegs with elbows; a tail tapering to an arrowhead spade (stripes: a fin); belly plates follow the neck's curve.
  - Wings on a real skeleton (shoulder → elbow → wrist → 4 fingers): classic = scalloped translucent membrane with a darker inner shade and a thumb claw; feathered = primaries, secondaries and two covert rows; both wings drawn, the far one darker and partly hidden.
  - Flying: a strong curved body, legs tucked, the tail streaming in an S; Princess Prism (her saved look, `Rider.tsx`) seated in the saddle, hand on its handle, hair flowing back. Live: up / down wing positions alternate (CSS, 1.5 s) with a body bob; still under reduced motion.
  - Life when standing: breath, tail sway, an occasional wing ruffle, blinks. `proud` (head raised, wings half-spread) in the finale and the Lanterns (the flame now leaves the raised head).
  - Review loop (`private/dragon-stages.png`, same layout: 5 colourways × hatchling / young / grown / grown flying with her):
    1. Iteration 1 – new anatomy, face and classic wing worked; but the feathered wing fanned out like a palm (primaries spanning ~120°), the tail tip read as a rotated square, the head was still small, the far foreleg poked out in front, and she stood stiffly on top of the saddle. Black dragons lost their eye outline.
    2. Iteration 2 – feathered wing rebuilt as rows (primaries fan ~35° from the hand, secondaries hang from the forearm to a scalloped trailing edge, two covert rows over them); a long arrowhead spade; head 0.8 → 0.96 (standing) / 0.9 (flying); far legs tucked behind; rider smaller (0.36 → 0.3) with the saddle's front drawn over her lap; a light eye ring on dark dragons.
    3. Iteration 3 – the dangling stirrup (read as a pole) removed; the saddle handle moved under her hand; motion added (breath, sway, ruffle, blink, flap + bob, hair).
- [x] C any colour: `src/gifts/dragons/colour.ts` – 17 body swatches (ruby, heart-rose, rose, ember, sunflower, mint, emerald, lagoon, sky, midnight, lilac, plum, onyx, snow, gold, silver, diamond – iridescent), plus belly (10), wing colour (11) and horn colour (8) swatches, "Matches" (follow the body) and "Any colour ✨" (native `<input type="color">` over its own swatch). Tones in OKLCH: light, deep, and an outline that is a darker ink line when the colour stands clear of the night sky (≥ 3:1 vs #060c22), otherwise a lighter rim. Dragon object stores hex (`body`, `belly`/`membrane`/`accent` = null while derived); old palette ids migrate to their exact colours; corrupt colours fall back. Used by every stage and scene (Design, Feed & Grow, Flight, Lanterns, finale) and the bracelet's dragon charm.
- [x] D ship – typecheck; 317 tests pass (2 skipped; new colour.test.tsx: derivation extremes + 200 random colours, migration, corrupt fallback, every stage × wing type × 20 random colours, flap only when live, picker); both builds. Playwright on iPhone 17 (WebKit): Atelier, Lounge (seated), Design (swatch → saved, Any colour → saved, 70 × 76 px swatch), Feed & Grow, Flight (flap alternates up/down, hair flows), Lanterns (proud, flame from the raised head), finale (proud); 360 px force-dark (black dragon), 412 px (white dragon), reduced motion (diamond dragon, static) – no console errors, no overflow. Full journey QA on the production build: 84/84 (the QA now waits for the first Flight caption instead of reading it at a fixed 4 s; occasional Star I timing flakes were checked against a main build – identical close timings). Main chunk 154.12 kB gzip (unchanged); GrownDragon shared chunk 7.61 kB, DesignDragon 3.51, Flight 6.41, Lanterns 3.17, FeedGrow 3.07 kB gzip.

# Task 06 – The Journey: progress

Branch `feature/journey` (from main fba24b8). Spec: the Task 06 brief in the session transcript ("Claude Code Task 06 — The Journey").
Resume from the first unchecked box. Ship points: after Part A + Star I, after Stars II + III, and at the end.

## Plan / checklist

- [x] A registry reorder (Kingdom → Heart → Dragon → Lounge → 25th STAR); Sweetest Surprise + Next Chapter removed (ids + keys legacy)
- [x] A journey store `prism:journey:v1` {done, seen, all} (registered, sanitized), gift-in-order unlock, realm reveal on return to the stars
- [x] A hidden names: locked stars "Star III, still sleeping" (numeral + "Not yet…"), locked gift cards "?"; test that no names reach the markup
- [x] A GiftFrame "Continue ✨" (moment reached, any interaction, or 20 s) → next gift / back to the stars
- [x] A owner "Owner: unlock all" toggle by Lock again; Lock again also clears the journey
- [x] A royal name in copy (no "your princess")
- [x] B1 cake: mp3 song (BASE_URL, preload on open), 25 candles over 10 s, mic blow (calibrate + RMS ≥ 400 ms, never recorded) / hold fallback, fireworks canvas, balloons, sound prompt, reduced motion
- [x] B2 Atelier hearts & diamonds: Heart & Diamond Crown, diamond tiara, hearts & diamonds print (all gowns), diamond hem, heart studs, diamond drops, heart pendant, cheek gem / beauty mark; "This is my look ✨"
- [x] B3 letter moves to Star I; moment = opened + scrolled to the end
- [x] SHIP 1 — QA (WebKit iPhone 17, production build): hidden names, candles 25 in 10 s, hold-to-blow, fireworks + balloons, moments + Continue, Heart reveal, reload persistence, unlock all, Lock again; no console errors. Main chunk 153.89 → 154.11 kB gzip. Placeholder gifts (Star Jar, Open When, Feed & Grow, Flight) show the frame placeholder until built.
- [x] C1 Star Jar (25 reasons, constellation of opened stars, moment = 5)
- [x] C2 Open When letters (10 emotion colours, AA), moment = one opened
- [x] C3 pipeline: REASONS (25 lines) + OPEN WHEN: label (1–10, empty skipped); old sections ignored; template + private/open-when-guide.md; example; release guard
- [x] D3 Feed & Grow (6 treats, 3 stages, ceremony); private/dragon-stages.png for review
  - Review image: `private/dragon-stages.png` (git-ignored) – hatchling, young and grown (standing and flying with her saddle) in five colourways. The grown dragon is an original side-view design in `src/gifts/dragons/GrownDragon.tsx`; it keeps her body/belly colours, wing style, horns, eyes, pattern and name.
- [x] D4 The Flight (8 landmarks, ~70 s, pause/replay/skip, reduced-motion panorama)
- [x] D5 Lanterns: exactly 25, grown dragon, 1–3 per press, "17 of 25"
- [x] SHIP 2 — QA (WebKit iPhone 17, production build, 66 checks ×2): Star II (jar 5 of 25 → moment, 1–10 envelopes, one opened → moment), Star III (egg warm → moment, hatch + name, 14 treats → grown + stage persisted, flight Eiffel first / pause / skip → landed, lanterns 1–3 per breath to 25 of 25 → moment), Lounge wakes and is named, hidden names at every step, reload persistence, unlock all, Lock again; no console errors. Main chunk 154.12 kB gzip (+0.01). New lazy chunks: StarJar 2.2, OpenWhen 1.8, FeedGrow 3.1, Flight 6.2, Lanterns 3.2 kB gzip.
- [x] E Lounge: "The Lounge" → "1D Lounge" / "A girl’s first love" (Part A); ❤️ red heart + 💎 diamond charms (first in the tray); PRISM preset first (❤️💎 P R I S M 💎❤️ on white); moments: a song started (Listening Lounge), a bracelet with beads saved (Bracelet Studio). Everything from Task 05 kept.
- [x] F Finale: unlocks after Star IV; her saved look beside her grown dragon (GrownDragon, standing) with its name; exactly 25 lanterns rising (still under reduced motion); her bracelet (the one open in the studio) round her wrist when she has made one; the finale words, then "Happy 25th Birthday, <RoyalName/>"; the replay button removed – the frame's "Back to the stars" is the only control; reaching it completes the journey and every star stays open.
- [x] G final ship — QA (WebKit iPhone 17, production build, 84 checks): the whole journey Star I → THE 25th STAR – hidden names at every step, every moment + Continue, Lounge (song started → moment; PRISM preset ❤️💎 P R I S M 💎❤️ saved → moment; heart + diamond charms), THE 25th STAR wakes and is named, finale (25 lanterns, Nova standing, bracelet on her wrist, "Happy 25th Birthday, ❤️💎 Princess Prism 💎❤️™", one back control), afterwards all five stars open; reload persistence, unlock all, Lock again; no console errors. Finale also checked at 360 / 412 px, reduced motion and force-dark. Main chunk 154.12 kB gzip (unchanged); The25thStar 2.85 kB gzip.

## Notes

- Skin constants on main (src/avatar/likeness.ts) are the original ones from 6db6e6e (skin #A8714F, skinShade #8E5B3E): **no owner skin-tone commit exists on main or any branch.**
- Song: public/audio/happy-birthday-princess.mp3 is present locally (435 kB).


# (Archive) Task 05 – Five stars + UI / dark-mode fixes: progress

Branch `feature/five-stars` (from main f58e95a). Spec: the Task 05 brief in the session transcript ("Claude Code Task 05 — Restructure to 5 Stars").

## Status

- Part A (dark mode): **done** (opt-out applied + verified in Chromium force-dark).
- Parts B, C, D: **done**. Part E: checks passed (below); merging to main.

## Checklist

- [x] `private/` in .gitignore (first commit on the branch)
- [x] A1 opt-out researched + applied: `<meta name="color-scheme" content="only dark">` + `:root { color-scheme: only dark }`
- [x] A2 verified with Playwright Chromium `--blink-settings=forceDarkModeEnabled=true`
- [x] A3 contrast: post-birthday headings solid (cst__gold, fs-happy, realm names); faint text raised to #8ea3bf on .cst/.realm/.gift (was ≈ 4.3:1, now ≈ 6:1); audit script flags < 4.5:1 (normal) / < 3:1 (large) – only disabled buttons remain (exempt)
- [x] B 5-star sky + realm pages (RealmPage), Star Chart + DragonPerch + 25-star layout removed; removed gifts' code deleted; legacy keys kept (marked legacy); `migrateVisited`; constellation/dragon/release/owner tests updated
- [x] C1 cake unchanged (moved to gifts/kingdom)
- [x] C2 Atelier: "Save portrait" panel (kingdom/PortraitPanel, own lazy chunk, frames/backdrops/nameplate/PNG) + tabs wrap (Accessories fits at 360)
- [x] C3 Lounge: 360×560 room, seated princess (pose="seated", swinging feet / sway only while YouTube reports playing), poster frame + lightbox + empty-frame fallback, screen ≥ 200×200 px, player state via postMessage, auto-next
- [x] C3 poster pipeline: scripts/poster.mjs (local private/ → src/assets/generated, CI secret PRISM_POSTER_B64), release warning from 16 Dec, git-ignored
- [x] C4 Bracelet: 11 themed charms (1D lettering, dragon in her dragon's colours, crown, lantern, sunglasses, note, mic, heart, star, cake, 25), 4 presets (Midnight, Dragons & lanterns, Birthday girl, Music); retired charms dropped on load
- [x] C5 Dragon: name step after hatching + Rename (20 chars, default "Little Star"), name under the dragon (egg, design, lanterns hull, finale); The Lanterns (boat on still water, reflections, 180 tiny lanterns finale)
- [x] C6 Heart: rose/candlelight realm page (verify in D6 screenshots)
- [x] C7 Finale: 4 stars → centre, princess + named dragon, rising lanterns, optional poster on an easel, PaperCard + solid "Happy 25th Birthday", own back link removed
- [x] New tests: lounge.test.tsx, five.test.tsx (249 tests total)
- [x] D1 labels fit at 360 / iPhone 17 · D2 Lock again in flow at the bottom · D3 chrome band · D4 tab rows wrap · D5 spacing tokens (--sp-1..7, --page-x, --chrome-h) applied to sky, realm pages, gift layout, actions, paper · D6 audit (scratchpad audit.mjs) at 360/412 normal + forced and iPhone 17: no overflow, no target < 44 px (dev-only test chip excepted), no console errors; realm scene moved into a band above the title (it sat behind the words)
- [x] E checks (5 Dec 2026): typecheck · 249 tests (+2 skipped) · both builds · Pages main chunk 153.89 kB gzip (153.81 before Task 05) · WebKit/iPhone 17 production preview (vite preview --mode pages): pre-birthday intro unchanged, ?stage/?now/?avatar ignored, no gift chunks on a fresh visit, owner key → five stars, all 10 gifts + finale open from lazy chunks (no dev chip) and persist across a reload (wish, portrait frame/backdrop, broken seal, dragon name, preset bracelet, visited counts → all 4 realm stars warm), Lounge iframe youtube-nocookie with enablejsapi + origin, screen 300×222 px, finale 4 lines / no back link / named dragon, Lock again in flow (static, 44 px, 32 px below Relive) re-locks; no console errors · production force-dark audit at 412 px: no overflow, no small targets, only disabled buttons under AA (Lock again raised to #8ea3bf, 11 px) · reduced motion: no infinite animations on the sky, Lanterns or finale · greps: no code word literal in src/dist/scripts/.github (hash only), placeholders only in a lazy chunk (PaperCard), `git ls-files private` empty
- [ ] E merge to main + push + Pages deploy + live spot-check

## Part A findings (4 Dec 2026)

Sources:
- Chrome: "Auto Dark Theme" – https://developer.chrome.com/blog/auto-dark-theme (opt out with `<meta name="color-scheme" content="only light">` or CSS `color-scheme: only light`; the `only` keyword forbids the UA from overriding).
- MDN `color-scheme` – https://developer.mozilla.org/en-US/docs/Web/CSS/color-scheme ("only … can be used to turn off color overrides caused by Chrome's Auto Dark Theme").
- Samsung Internet: "Dark Mode in Samsung Internet" – https://developer.samsung.com/internet/blog/en/2020/12/15/dark-mode-in-samsung-internet and the Samsung developer forum thread https://forum.developer.samsung.com/t/websites-dark-mode-gets-overridden-by-samsung-internets-dark-mode/22937 (newer versions' "Adaptive Force Dark" respects the color-scheme meta; developers report the classic dark mode can still override; users can pick Settings → Labs → "Use website dark theme").
- web.dev "Improve dark mode default with color-scheme" – https://web.dev/articles/color-scheme

Experiment (Playwright Chromium 159 headless shell, `--blink-settings=forceDarkModeEnabled=true`; `--enable-features=WebContentsForceDark` has no effect headless), a navy page with gold text, a light "paper" block and an SVG:

| Declaration | Force-dark recolours? |
| --- | --- |
| none | yes (paper block darkened) |
| meta `dark` (what the site had) | **yes** |
| meta `light dark` | yes |
| meta `only light` | no |
| meta `only dark` | no |
| CSS `:root { color-scheme: only dark }` | no |

Why the owner saw a brown title: text drawn with `background-clip: text` is a *background* to force-dark, so the gold/pastel gradient was darkened to brown; solid-colour light text is left alone.

Real site, 412 px Chromium (shots in the scratchpad `shots/dark/`): **before** (meta `dark`) force-dark turned "Happy 25th Birthday, Princess Prism" and the finale's "Happy 25th Birthday" brown, darkened the brightest star and the finale's paper card. **After** (`only dark` meta + CSS) the forced-dark render matches the normal render (constellation, Atelier, dragon, finale).

Not testable here: Samsung Internet. Its newer adaptive force-dark respects `color-scheme`; its older "dark mode" may still recolour – which is why A3 removes gradient-clipped text from the post-birthday screens (it then degrades to readable light text instead of brown).

## Owner: the poster (her painting on the Lounge wall)

The image is never committed (the repo is public). `scripts/poster.mjs` runs before every dev/build/test and writes the git-ignored `src/assets/generated/1D_poster.<ext>`; the Lounge and the finale load it lazily (never the main bundle). Without it the Lounge shows an empty frame ("a masterpiece goes here") and the finale leaves the easel out.

1. **Resize first** (no image library is installed, so the script checks size and type but never resizes): about **600 px on the long side, JPEG or WebP, quality ~70–80**, aiming for **≤ 36 KB**. Easiest: https://squoosh.app (drop the file → Resize to 600 px → MozJPEG or WebP → quality 75 → download). Windows Photos → "Resize image" also works.
2. **Local preview:** save it as `private/1D_poster.jpg` (or `.png` / `.webp`). `private/` is git-ignored. `npm run dev` picks it up.
3. **Live site:** GitHub → the repo → Settings → Secrets and variables → Actions → New repository secret, name **`PRISM_POSTER_B64`**, value = the base64 of the resized file:
   - Git Bash: `base64 -w0 private/1D_poster.jpg | clip`
   - PowerShell: `[Convert]::ToBase64String([IO.File]::ReadAllBytes("private/1D_poster.jpg")) | Set-Clipboard`

   Then re-run the "Deploy to GitHub Pages" workflow (Actions → latest run → Re-run all jobs), or push.
4. **Size limit:** a GitHub Actions secret can be at most **48 KB** (https://docs.github.com/en/actions/reference/security/secrets, "Limits for secrets"). Base64 makes data 4/3 larger, so the image itself must be **≤ ~36 KB** (`scripts/poster.mjs` warns locally if it is bigger). GitHub's docs describe encrypting larger files into the repository instead; not used here, because the repo is public.
5. The workflow never prints the secret. From 16 Dec (Mauritius) a missing poster shows a **warning** on the run ("Poster missing"), never a failure.

---

# (Archive) Task 04 – Build all remaining gifts: progress

Resume from this file if the session restarts. Nothing personal lives here.

## Status

- **Part 0: done. Part A: done (re-confirmed in code 3 Dec: crown tucks the sunglasses, glossy lenses, left earring only, save line below + still glow, one 3-column action row). Part B: done. Part C (Realm I): shipped. Part D (Dragon Sanctuary #16–20): done and shipped. Part E (Patisserie #6–10): done and shipped. Part F (World #11–15): done and shipped. Part G (Starlight #21–25): done and shipped – all 25 gifts ready.** Next: the final report.

## Ships

| Realm | Date | Checks |
| --- | --- | --- |
| I – The Royal Castle | 3 Dec 2026 | typecheck · 215 tests · both builds · WebKit/iPhone 17 production preview: pre-birthday intro unchanged, dev params ignored, no gift chunks fetched, owner key → Constellation, gifts 1/2/4/5 open from their lazy chunks (no dev chip), work, keep their state after a reload (wish, broken seal, frame + backdrop, page) and close cleanly, Lock again re-locks (keeps her keepsakes, removes the owner + visited keys), no console errors · owner code absent from dist (hash only) · personal placeholders only in the RoyalLetter lazy chunk · main chunk 153.78 kB gzip (Pages; +0.03 kB since Task 03) · main 9b8d7c0, Actions run 47155378887 success · live: same main chunk as the local build, no code word / personal words in it, pre-birthday intro shows |
| IV – The Dragon Sanctuary | 4 Dec 2026 | typecheck · 229 tests · both builds · WebKit/iPhone 17 production preview: pre-birthday intro unchanged, dev params ignored, no gift chunks on a fresh visit, owner key → Constellation, gifts 1–5 + 16–20 open from their lazy chunks (≈ 0.3 s each) and close cleanly; after a reload: wish, seal, frame/backdrop, page, the hatched dragon with its crown, its name and the perch are all kept; DRACARYS lights 3 lanterns per press; the flight runs and pauses; Lock again re-locks; no console errors · owner code absent from dist (hash only) · personal placeholders only in the RoyalLetter chunk · main chunk 153.79 kB gzip (+0.01 kB) · main f0f22f9, Actions run 47190855741 success · live: same main chunk (index-DRDoiLcI.js), no code word / placeholders in it, pre-birthday intro shows |

| II – The Little Royal Patisserie | 4 Dec 2026 | typecheck · 243 tests · both builds · reduced-motion pass of #6/#9/#10 (focus moves, poured at once, note shown) · WebKit/iPhone 17 production preview: pre-birthday intro unchanged, dev params ignored, no gift chunks on a fresh visit, owner key → Constellation, gifts 1–10 + 16–20 open from their lazy chunks (≈ 0.27 s) and close cleanly; after a reload all Realm I/IV state plus the Grimoire dessert, the teacup and the opened surprise box are kept; Lock again re-locks; no console errors · owner code absent from dist (hash only) · personal words only in the lazy personal chunk · main chunk 153.80 kB gzip (+0.01 kB) · main 18c95d1, Actions run 47196131085 success · live: same main chunk (index-izMWEPqj.js), clean, pre-birthday intro shows |

| III – The World Awaits | 4 Dec 2026 | typecheck · 257 tests · both builds · reduced-motion pass of #11/#12/#14/#15 (focus to the passport page, no slam/parallax/drop, journal autosave kept) · WebKit/iPhone 17 production preview: pre-birthday intro unchanged, dev params ignored, no gift chunks on a fresh visit, owner key → Constellation, gifts 1–20 open from their lazy chunks (≈ 0.27 s) and close cleanly; after a reload all earlier state plus the Thailand stamp, the collected dream (Dreams · 1) and the journal page are kept; Lock again re-locks; no console errors · owner code absent from dist (hash only) · personal words only in the lazy personal chunk · main chunk 153.80 kB gzip (±0) · main 4e8191e, Actions run 47261618945 success · live: same main chunk (index-Bj_KjLgK.js), clean, pre-birthday intro shows |

| V – The Starlight Memories | 4 Dec 2026 | typecheck · 268 tests (+2 skipped) · both builds · WebKit/iPhone 17 dev pass + reduced-motion pass of #21–25 (no overflow, no target < 44 px, no errors) · production preview: all 25 gifts open from their lazy chunks (≈ 0.27 s) and close cleanly; the Lounge iframe appears only after a tap (youtube-nocookie, autoplay after the tap); "Play my mixtape" opens the Lounge with her tape; after a reload all earlier state plus the mixtape, the bracelet and the capsule draft are kept; THE 25th STAR shows 24 shimmering stars, "Happy 25th Birthday", the finale card, and "Return to the stars" closes it; Lock again re-locks; no console errors · owner code absent from dist · finale words only in the lazy personal chunk · main chunk 153.81 kB gzip (+0.01 kB; +0.06 since Task 03) · main a328f0a, Actions run 47265877738 success · live: same main chunk (index-B7fHiNFf.js), clean, pre-birthday intro shows |

Realm V chunks (gzip): ListeningLounge 3.97 · MidnightMixtape 4.26 · BraceletStudio 5.57 (with BraceletArt + bracelet model) · TimeCapsule 2.57 · The25thStar 2.07 · mixtape + music list 1.64 · starlight copy 2.15 · starlight.css 2.81 kB.
Realm III chunks (gzip): FuturePassport 2.78 · ThailandChapter 3.72 · DreamExperiences 0.81 · TravelJournal 4.88 · NextChapter 1.73 · ExperienceArt 3.52 · StampArt 1.83 · passport + countries 2.49 · world copy 1.99 · world.css 2.73 kB.
Realm II chunks (gzip): PatisserieDoor 2.28 · DessertAtelier 1.81 · Grimoire 1.84 · AfternoonTea 2.87 · SweetestSurprise 1.97 · DessertArt 4.98 · dessert model 2.34 · words 0.55 · patisserie.css 2.11 kB.
Realm IV chunks (gzip): DragonEgg 1.07 · DesignDragon 2.23 · Dracarys 2.03 · DragonCompanion 2.26 · StarlitFlight 3.47 · shared dragon art + model 6.81 · dragons.css 2.84 · DragonPerch 0.37 (with the Constellation) · useDragon 0.18 kB.
QA note: headless WebKit on this PC renders at 3–5 fps everywhere (also the Constellation and Realm I), so open/close timings in scripts are slow-motion; measured open time is 0.25–0.3 s for every gift.

Chunk sizes (gzip, Pages build): RoyalCake 2.31 kB · RoyalLetter 2.43 kB · RoyalPortrait 4.16 kB · LegendBegins 3.87 kB · castle.css 2.96 kB · shared PaperCard 0.30 kB · store/stores 0.62 + 0.71 kB.

## Done

- Part 0
  - Playwright MCP configured in the project's `.mcp.json` (kept out of git via `.git/info/exclude`):
    `cmd /c npx -y @playwright/mcp@0.0.86 --browser=webkit --device="iPhone 17"`.
  - WebKit downloaded for that MCP's Playwright build (1.66.0-alpha-2026-11-18).
  - Frontend Design plugin: the owner installs it with
    `/plugin install frontend-design@claude-plugins-official` (no `claude` CLI on this machine's PATH).
  - Branch `feature/gifts` created from `main` (a08739d).

- Part A – Atelier polish
  - A crown tucks the sunglasses away the first time it goes on (switchable back); Surprise me does the same.
  - Lighter, glossy, reflective lenses with highlights and glints.
  - Only the left earring is drawn (the right ear is always behind her hair).
  - The save line sits below the princess; a still golden glow + sparkle frame marks the moment (works under reduced motion).
  - Actions are one 3-column row of icon + label.
  - QA fix (WebKit/iPhone 17): the princess was clipped at the bottom of the stage – WebKit ignores height:% on the svg in an auto grid row; she is now absolutely placed in the stage.

- Part B – personal-words pipeline (see "Owner: adding her words" below)
  - `src/content/personal.example.json` (committed, placeholders in [brackets], marker `"_placeholder": true`).
  - `src/content/personal.generated.json` is git-ignored. Written by `scripts/personal.mjs` (npm pre-hooks; vite.config also copies the example if missing).
  - CI step "Personal words" runs `node scripts/personal.mjs --from-env` before type-check: the secret if set (validated by field name, never printed), else the example.
  - Release guard: with PRISM_RELEASE=1, from 16 Dec 00:00 Mauritius the deploy fails while the example is in use.
  - `src/content/personal.ts` may only be imported by lazy gift chunks (a test checks App.tsx; each ship greps the main chunk).

- Gift infrastructure: lazy `GIFT_BODIES` registry, gift-to-gift links, shared PaperCard / SavedToast / ExportImageButton / SceneFrame / SwatchRow, `createStore` helper, canvas export helpers.

- Part C – Realm I
  - #1 The Royal Birthday Cake – **ready**. Three-tier SVG cake, 25 candles light in a staggered cascade with a chime run; wish field (`prism:cake:v1`); press-and-hold 1 s to blow (Enter/Space blows at once); smoke + sparkle puff; "Light them again".
    - QA fix (WebKit/iPhone 17): the hold button landed at the very bottom edge (y≈675 of 681) once the wish field appeared – the art is cropped to the cake and the stage capped at min(300px, 42svh); the button now sits at y≈590.
  - #2 The Royal Love Letter – **ready**. Cream envelope, hand-drawn sapphire wax seal (crown emboss) that cracks in two; the flap opens, the sheet rises, the letter (`personal.royalLetter`, scrollable PaperCard) fades up. Focus moves to the letter / back to the seal. `prism:letter:v1` remembers the broken seal (reopens unfolded); "Fold the letter away" re-seals.
    - QA fix: the sheet peeked out of the sealed envelope – tucked fully inside, it now rises further on opening.
  - #4 The Royal Portrait – **ready**. Her Atelier look (`loadAvatar`) in one SVG: 4 backdrops (velvet, garden, night sky, ivory) × 4 frames (gilded, floral, starlit, minimal), gold nameplate with ROYAL_NAME (toggle). "Save portrait" → 1200×1600 PNG (SVG through <img>, nameplate as canvas text so fonts and emoji render). `prism:portrait:v1`. "Change her look in the Royal Atelier" opens gift 3 in place.
    - QA fixes: textLength stretched the nameplate into its rivets (removed); the portrait filled the whole first screen (now 68 % wide, the frame row shows); a starlit sparkle sat on the little moon (cleared).
  - #5 The Legend Begins – **ready**. Original four-page storybook (content/legend.ts) on paper pages, each with an SVG vignette (24-star sky, the prismatic 25th star with two owls, the five realm emblems, the castle under the new constellation). Page-turn hinged at the spine (forward/back), swipe, ←/→ keys, "Page n of 4" announced, "Read it again" on the last page. `prism:legend:v1` remembers the page.
    - QA fixes: turning the page left her mid-page (now scrolls the book's top into view); the drop cap stretched the first line (now a floated initial); the cupcake touched the compass (respaced).
  - Tests: `src/gifts/castle/castle.test.tsx` (lazy bodies registered, keys versioned + registered, stores round-trip + corrupt fallback, each gift renders its first state).
  - Tests: "only gift 3 is ready" replaced by "a ready gift must have a lazy body".

- Part D – Realm IV, the Dragon Sanctuary (one dragon object `prism:dragon:v1`: egg, warmth, hatched, body/belly/wings/horns/eyes/pattern, name; `gifts/dragons/dragon.ts`, art in `DragonArt.tsx`: original round chibi, seated front view + side-view flyer + 5 eggs + nest; idle breathing/blink/tail sway/wing flutter in CSS, off under reduced motion)
  - #16 The Dragon Egg – **ready**. Five eggs (ember, frost, moss, amethyst, gold) sit in a woven nest; tap one, then tap it to warm it (glow + wobble + chime, 5 warmth "flames"); "It’s ready to hatch!" → opens #17. Another egg can be chosen until it hatches.
    - QA fix: the nest looked empty before choosing – the five eggs now sit in the nest as the choice itself.
  - #17 Design Your Dragon – **ready**. No egg yet → choose one there (never blocked). "Hatch the egg": three cracks + wobble, then the dragon pops out ("Hello, little one!"), taking its colours from the egg. Six tabs (Colour 8, Belly 6, Wings 3, Horns 4, Eyes 3, Pattern 4) with drawn thumbnails, Surprise me (always changes), Undo, autosave + "Saved". Links to #18 and #19.
    - QA fixes: the tab row widened the whole gift (grid track) – fixed for every gift in shared.css (`grid-template-columns: minmax(0, 1fr)`); six tabs didn't fit – a 3 × 2 grid; thumbnails were too small to show eyes/patterns – cropped to the dragon.
  - #18 DRACARYS! – **ready**. Night sky, 12 unlit lanterns, big glowing DRACARYS! button; each press: a playful cartoon flame from the mouth and 3 more lanterns light and drift upward; all 12 → twinkling finale + one gentle line, "Light them again". Default sanctuary dragon + "Design your own dragon" before hatching.
    - QA fixes: side bars around the scene (now fills the stage); the flame covered the dragon's eye (lower angle, narrower at the mouth).
  - #19 The Dragon Companion – **ready**. Name field (20 characters, control characters stripped, autosaved); "Certificate of Royal Companionship" with her Atelier princess and her dragon side by side, wax seal; "Save certificate" → 1200 × 1680 PNG (words drawn as canvas text). Once named, the dragon rests by the Dragon cluster of the Constellation (`DragonPerch`, own 0.4 kB lazy chunk, refreshed when a gift closes).
    - QA fixes: the royal name (with its emoji) ran past the border (smaller); long dragon names shrink to fit; the perch overlapped star 18 (smaller, moved).
  - #20 A Flight Beneath the Stars – **ready**. 48 s parallax flight (sky, far stars + moon, hills, the five realm silhouettes – castle, patisserie street, globe + islands, dragon mountains, starlit lounge – near clouds); her princess rides her dragon; realm names fade in as each passes (also announced politely). Pause / Fly on / Fly again; leave any time. Reduced motion: a still 1200 px panorama to slide through (keyboard-focusable).
    - QA fixes: the near wing covered her face (wings now sweep back behind her); the flight ran slowly when frames were throttled (frame-step cap raised).
  - Tests: `src/gifts/dragons/dragons.test.tsx` (14: ready + lazy, key registered, round-trip + corrupt fallback, name cleaning, egg/warm/hatch rules, 60 seeded random looks render seated + flying, Surprise always changes, first states of all five gifts, perch hidden without a name, realm names + reduced panorama).
  - Housekeeping: `.gitattributes` keeps `*.mjs` LF – a CRLF checkout of `scripts/personal.mjs` (shebang) broke its import in the tests.

## Owner: adding her words (do this on 17 December)

Write them as plain text – no JSON, no escaping; quotes, apostrophes and emojis are fine.

1. Copy `private/messages.template.txt` to `private/messages.txt` (both git-ignored – never committed) and write under each heading. Delete the template's three instruction lines at the top. Blank lines start a new paragraph.
   - **REASONS** (the Star Jar): exactly 25 lines, one reason per line (a leading "12." or "-" is fine). Any other count stops the build and says how many lines it found.
   - **OPEN WHEN: <label>**: write as many of the ten as you like (1–10). An empty one is skipped – its envelope does not appear. A label of your own gets a neutral gold envelope. Colours and ideas: `private/open-when-guide.md`.
   - Letter and finale sections are required. Old sections (SWEETEST SURPRISE, NEXT CHAPTER, NEXT CHAPTER PLACE) are ignored if still there.
   - Until REASONS / OPEN WHEN are written, placeholders stand in; from 16 December the release guard blocks a deploy until they are real.

   ```
   === LETTER TITLE ===
   === LETTER ===
   === LETTER SIGNATURE ===
   === REASONS ===
   === OPEN WHEN: you miss me ===
   === OPEN WHEN: you’re feeling sad ===
   === OPEN WHEN: you’re feeling anxious ===
   === OPEN WHEN: you’re feeling happy ===
   === OPEN WHEN: you can’t sleep ===
   === OPEN WHEN: you need a laugh ===
   === OPEN WHEN: you’re doubting yourself ===
   === OPEN WHEN: you’ve achieved something big ===
   === OPEN WHEN: we’ve had a fight ===
   === OPEN WHEN: you’re having a bad day at work ===
   === FINALE ===
   === FINALE SIGNATURE ===
   ```
2. Check it locally: `npm run personal` → "Personal words: written from private/messages.txt." (or a list of missing/empty sections by name – never your words). `npm run dev` shows them in the letter, the Star Jar, the Open When letters and the finale.
3. GitHub → the princessday repository → **Settings → Secrets and variables → Actions → New repository secret**. Name **`PRISM_PERSONAL_TXT`**; value: the whole contents of `private/messages.txt` (open it, Ctrl+A, Ctrl+C, paste). Save.
4. **Adding a secret does not redeploy.** Open **Actions → Deploy to GitHub Pages → Run workflow** (branch `main`). If a section is missing the run fails and names it – never your words.
5. From 16 December 00:00 (Mauritius) every deploy fails until the words are real – that is the release guard working; the live site stays on its previous version meanwhile.

`PRISM_PERSONAL_JSON` (the older JSON form) still works; if both secrets exist, `PRISM_PERSONAL_TXT` wins. Secrets are limited to 48 KB – far more than a letter needs.

- Part E – Realm II, the Little Royal Patisserie (model in `gifts/patisserie/dessert.ts`: 5 bases × 8 flavours × 4 frostings × 10 toppings (up to 3) × 3 finishes; original SVG art in `DessertArt.tsx`; generated names + 3-line "spells" in `words.ts`; keys `prism:dessert:v1` (draft), `prism:grimoire:v1` (≤ 50 saved), `prism:tea:v1`, `prism:surprise:v1`)
  - #6 The Little Royal Patisserie – **ready**. Night shopfront; "Open the doors": doors fold back, warm light spills out, the bell swings and rings; welcome line (focused) and a display case of three desserts (her newest Grimoire dessert first); links to #7, #9, #8.
  - #7 The Dessert Atelier – **ready**. Five tabs (Base, Flavour, Frosting, Toppings ≤ 3, Finish) with drawn thumbnails, Surprise me (always changes), Undo, autosave + "Saved", name (30) and "Add to my Grimoire" (dated with the site clock).
    - QA fixes: cupcake toppings floated above the low frostings (top spot now follows the frosting); the drizzle was a hard zigzag (now a soft wave).
  - #8 The Grimoire of Sweets – **ready**. A book of her saved desserts, newest first: one paper page each with the drawing, name, "Conjured on …" and its spell; page turns, swipe, ←/→, "Save recipe card" (1080 × 1500 PNG), two-step Remove. Empty: invites her to #7.
  - #9 A Royal Afternoon Tea – **ready**. Five teacups (remembered); "Pour the tea": the pot tilts, a stream draws in, the cup fills, steam rises, a tiered stand appears, and one of 10 tea-time blessings (never the same twice in a row). Reduced motion: poured at once.
  - #10 The Sweetest Surprise – **ready** (needs her words). A striped box; tap the bow or pull the ribbon down: the lid lifts, a truffle and a note glow inside, `personal.sweetestSurprise.message` on a PaperCard (focused); stays open (`prism:surprise:v1`), "Tie the ribbon again".
    - QA fix: the lifted lid flew out of the stage (now rests just above).
  - Tests: `src/gifts/patisserie/patisserie.test.tsx` (14: ready + lazy, keys, round-trip + corrupt fallback, Grimoire cap/order/validation, topping rules, 80 seeded random desserts render, every base × frosting drawn, stable spells, Surprise always changes, blessings never repeat, first states of all five).

- Part F – Realm III, The World Awaits (data in `gifts/world/passport.ts` and `journal.ts`; keys `prism:passport:v1` (stamps, newest first), `prism:dreams:v1` (collected experiences), `prism:journal:v1` (≤ 30 pages × 2000 characters, ≤ 6 decorations a page))
  - #11 The Future Passport – **ready**. Teal cover → identity page (her Atelier princess as the photo, ROYAL_NAME, "valid for everywhere, for ever"); tabs Stamps / Dreams. All 249 ISO 3166-1 codes (`countries.ts`), names from the phone (Intl.DisplayNames), flag emoji, accent-free search + common aliases (UK, USA, Holland…), or scroll the full list. Tapping a country stamps it: an original stamp generated from the code (7 shapes × 8 inks × 14 generic motifs × tilt, name + date) slams onto the page with a thunk (`audio.clunk`). No limit; tap a stamp → Remove. Dreams tab shows what she collected in #13.
  - #12 The Thailand Chapter – **ready**. Five SceneFrame pages (lanterns over water, longtail boat at limestone cliffs, night market, a generic golden temple, a tropical sunset) with gentle parallax and idle motion, warm generic captions; swipe/←/→, "From the beginning". No photos, nothing claimed about what she did.
    - QA fixes: SceneFrame's `.scene` class collided with the app's full-screen `.scene` (min-height 100dvh) – renamed `.sframe`; lantern halos showed as grey discs (radial glow); the market's lower third was empty (street + light pools).
  - #13 The Dream Experience Collection – **ready**. 16 original illustrated cards (northern lights, balloons at sunrise, cherry blossoms, gondola at dusk, safari sunrise, coral reef, desert stars, snowy cabin, lavender, overwater villa, mountain train, whales, above the clouds, cobbled-street café, waterfall, fireflies); tap to collect/let go (chime), "In your passport" badge, link to #11.
    - QA fix: the safari giraffe read as a chair – redrawn.
  - #14 The Royal Travel Journal – **ready**. 8 prompts ("A place that changed me…", "Next, I want to taste…", "With whom I want to see it…" …), lined page, free text autosaved (+ "Saved"), add pages (30), remove a page (two-step), decorate with 8 stickers and any of her passport stamps (tap on the page to remove). "Save page as image" (1080 × 1440 PNG) and "Download all pages (.txt)" (new shared `gifts/shared/download.ts`).
  - #15 The Next Chapter – **ready** (needs her words). A softly lit map of invented lands (not a real place), a dotted way across the sea, one pin that drops in and glows; touching it sparkles + chimes. PaperCard: "Destination – {placeName or 'Somewhere next'}" and `personal.nextChapter.message`.
  - Tests: `src/gifts/world/world.test.tsx` (14: ready + lazy, keys, all 249 codes named + flagged, search/aliases, stamps unlimited/unique/removable + round-trip + corrupt fallback, every country's stamp valid/stable/renders, random passport combinations, 16 experiences drawn, journal limits + .txt, first states of all five). Release-guard test now sets its own placeholder instead of relying on gift 12 being one.
  - Note: headless WebKit on Windows has no flag-emoji font, so QA shots show letter pairs (AF, AX); iPhone shows flags.

- Part G – Realm V, The Starlight Memories (keys `prism:mixtape:v1`, `prism:bracelets:v1`, `prism:capsule:v1`)
  - Music (`src/content/music.ts`): 30 official One Direction uploads (OneDirectionVEVO), every id checked with YouTube oEmbed (HTTP 200) on **4 December 2026**. Dropped: "Home" (no official upload found). Verified but left out to keep the shelf to 30: Rock Me, C'mon C'mon, Ready to Run, Clouds, Strong, Spaces, Stockholm Syndrome, Change Your Ticket, If I Could Fly. Player: `youtube-nocookie.com/embed/ID?playsinline=1&rel=0&autoplay=1`, loaded only after a tap; "Open on YouTube" link always shown. No downloads, no band photos, sleeves are original geometric art.
  - #21 The Listening Lounge – **ready**. Night lounge (sofa, fairy lights, window of stars, plant, record player, a screen on the wall); record shelf of 30 sleeves; tapping one drops it on the turntable and loads the player in the screen; previous/next; "Dim the lights" (aria-pressed). Plays her mixtape as a queue when sent from #22.
  - #22 The Midnight Mixtape – **ready**. Tabs Songs (up to 12) / Order (up, down, take off) / Look (name ≤ 30, 6 shells, up to 4 label stickers); autosaved; label shows the name + "N songs · starting with …"; "Play my mixtape" → the Lounge; "Save cassette as image" (1080 × 1500 PNG with the track list).
    - QA fixes: the Lounge lost the queue under React StrictMode (taken twice) – cleared a tick later; stickers covered the label header; the label's lower half was empty.
  - #23 The Friendship Bracelet Studio – **ready**. Letter beads A–Z, 0–9, ♥ ★ (or type a word), 10 colour beads, 8 charms, 4 cords; up to 30 beads; drag to reorder (pointer) or tap a bead → Move left / Move right / Take it off; up to 20 bracelets, each "Save bracelet as image" (1200 × 1000 PNG); clear and remove are two-step.
  - #24 The Time Capsule – **ready**. "Dear me, at 26…" (4000 characters, autosaved), one line that it lives only on this phone, "Download as .txt", two-step seal → the lid swings shut and a wax star seals it; then "Sealed until 18 December 2027 · It opens in N days" (site clock, Mauritius); from that day an "Open the capsule" button shows the note.
  - #25 THE 25th STAR – **ready** (needs her words). Always openable. The whole constellation drawn in, lines joining (visited stars shimmer brighter, lines to them lit), the brightest star with slow rays, a beam down to her Atelier princess (and her dragon, if hatched) on a hill; chimes (muted if sound is off); "Happy 25th Birthday" in the display serif; `personal.finale` on a PaperCard; "Light the sky again"; "Return to the stars".
    - QA fixes: the scene was letter-boxed and the princess overlapped the lowest realm – sky scaled to 0.56, scene full width.
  - Tests: `src/gifts/starlight/starlight.test.tsx` (11: ready + lazy; all 25 gifts have a lazy body and the registry imports no gift eagerly; main-chunk budget < 156 kB gzip when a build is present; keys registered + round-trip + corrupt fallback; music ids/titles unique + URLs; mixtape limits/order/queue; 60 random tapes render; bracelet words/moves/description; 80 random bracelets render; capsule date maths; first states in both motion modes).

## Next

1. Final report.

## Decisions

- `--device="iPhone 17"` instead of `--mobile`: in this MCP version `--mobile` emulates a generic Pixel; Playwright has a real iPhone 17 profile.
- The MCP version is pinned (0.0.86) so it keeps matching the downloaded WebKit build; `@latest` could move and need another download.
- `cmd /c npx` because Windows can't launch `npx` directly as an MCP command.

## Open issues

- The Playwright MCP timed out on first start (npx resolved the package each time, > 30 s). Fixed: it is now installed in ~/.claude/tools/playwright-mcp and launched with `node` (starts in 0.5 s); the tools load in the next session. Until then visual QA runs the same engine and profile (WebKit 27.2, Playwright "iPhone 17", 402×681 @3x) from a script.
- `/plugin` is not available in this environment, so the frontend-design plugin is not installed; design work follows the site's existing style.
