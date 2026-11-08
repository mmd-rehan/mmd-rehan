# Reflections of the Union: brief for mmd-rehan.com/uae

A cinematic tribute page for the 55th Eid Al Etihad (UAE National Day, 2 December 2026), made by Muhammad Rehan, a Dubai resident. It will be shared publicly and submitted to media (for example Khaleej Times), so it has to be both breathtaking and beyond reproach on facts, respect and UAE rules.

Read this whole file before writing code. Anything marked VERIFY must be checked against an official source (u.ae, wam.ae, the rulers' offices, zayed.ae) before it ships, and the source noted in `docs/uae/SOURCES.md`.

---

## 1. The idea in one line

A UAE flag waves above a mirror-still sea at dawn. In its reflection on the water, the story of the Union rises like a memory: the Founder, the seven emirates, today's leaders, the land itself, and finally the people, more than 200 nationalities joining hands. A white dove lifts out of the reflection and flies out of the screen toward the viewer.

Why the reflection lives in the water and not printed on the flag: the flag itself stays pure and untouched, exactly to specification, which respects the national symbol. The water is the canvas for memory. Everything dreamy happens in the reflection, where ripples, light and soft focus feel natural. (Rehan's original idea was reflections on the flag. Keep this water-reflection approach unless he explicitly asks otherwise, and explain why if he asks.)

Official 2026 theme to echo: "a family of families" (55th Eid Al Etihad identity, built like a family photo album). The ending is the emotional match for that theme.

## 2. Hard rules (non-negotiable)

1. **No AI-generated images or video of the rulers, the Founder, or national symbols.** The UAE National Media Authority (30 Sep 2026) requires prior official approval for AI images or videos of national symbols and public figures. The flag is rendered in code to official specification, not AI-generated. Leaders appear either as typography (default) or as official photographs that Rehan supplies with source and permission (see section 6).
2. **The flag is always correct and respectful.** Proportion 1:2. Red vertical bar at the hoist, one quarter of the width. Green top, white middle, black bottom. Colours: green Pantone 348C `#00843D`, white `#FFFFFF` (spec lists 225/225/225 for print, use pure white on screen), black `#000000`, red Pantone 186C `#C8102E`. VERIFY against an official source. Never draw text, faces or logos on the flag. Never let it touch the ground or water, appear torn, upside down or mirrored incorrectly (a water reflection is naturally inverted, that is fine). The pole and rising motion should feel ceremonial.
3. **The anthem is played whole, unedited, with nothing layered over it.** No music, sound effects or remix on top of Ishy Bilady while it plays. Ambient sound (gentle water, wind) only before it starts and after it ends, and fade those out before the anthem. Use only the recording file Rehan supplies from an official source (`public/uae/anthem.*`). Do not download an anthem recording yourself.
4. **Do not auto-loop the anthem.** When it ends, hold on the final frame with a quiet "Watch again" control. The flag can keep waving silently. (Rehan asked for a restart. A respectful replay on click keeps the spirit without looping a national anthem endlessly. Explain this to him if he asks.)
5. **The UAE map must match the official UAE depiction, including the islands of Abu Musa, Greater Tunb and Lesser Tunb as UAE territory.** Many public datasets (including Natural Earth) treat these differently, so do not just pull a world dataset. Trace or source the outline from an official UAE map and note the source. If unsure, show Rehan the map before shipping.
6. **Every fact, name, title, date and quote must be VERIFIED.** No invented quotes. If a verified Sheikh Zayed quote with an official source cannot be found, use none.
7. **Do not use the official Eid Al Etihad logo** unless Rehan confirms he has read and follows the guidelines at EidAlEtihad.ae. The page does not need it.
8. No em dashes anywhere in visible text (Rehan's rule). Bilingual: Arabic first (right to left), English second.

## 3. The experience, scene by scene

Timing is driven by the anthem audio's `currentTime`, expressed as fractions of its real duration, so it fits whatever official recording is supplied. Tune the fractions once the real file is in place so text changes land on musical phrases.

**0. The threshold (before sound).** Night. The flag already waves softly in near darkness above black water, lit by a thin line of horizon light. Centered, small and calm:
`عيد الاتحاد ٥٥` / `55th Eid Al Etihad`, and one button: `ابدأ` / `Begin` with a small speaker icon and "Best with sound". This tap is required for audio and also works as a moment of respect. Gentle water ambience may play only after the tap, before the anthem, for 1 to 2 seconds, then fade.

**1. Dawn and the flag (0 to 0.08).** The anthem begins. Dawn light rises from the horizon, warming the water from black to deep blue and gold. The camera slowly pushes in. The flag catches the light. Its reflection in the water sharpens.

**2. The Founder (0.08 to 0.30).** A slow ripple travels across the reflection, and from it emerges the Founder: `الشيخ زايد بن سلطان آل نهيان` / `Sheikh Zayed bin Sultan Al Nahyan`, `مؤسس الاتحاد` / `Founder of the Union`, `٢ ديسمبر ١٩٧١` / `2 December 1971`. Default treatment is luminous Arabic calligraphy-style typography that forms out of light on the water (no likeness). Photo treatment (only if Rehan supplies an official, permitted photo): the portrait appears inside the reflection as if seen through water, soft gold, grain, very slow push. One VERIFIED quote may appear here with its source in SOURCES.md.

**3. The Union, 1971 (0.30 to 0.50).** Seven points of light rise in the reflection, one per emirate, as the founding is told: the six emirates that formed the Union on 2 December 1971 and Ras Al Khaimah joining on 10 February 1972 (VERIFY). Show each founding ruler's name under their emirate. Draft list to VERIFY: Abu Dhabi, Sheikh Zayed bin Sultan Al Nahyan; Dubai, Sheikh Rashid bin Saeed Al Maktoum; Sharjah, Sheikh Khalid bin Mohammed Al Qasimi; Ajman, Sheikh Rashid bin Humaid Al Nuaimi; Umm Al Quwain, Sheikh Ahmad bin Rashid Al Mualla; Fujairah, Sheikh Mohammed bin Hamad Al Sharqi; Ras Al Khaimah, Sheikh Saqr bin Mohammed Al Qasimi. The seven lights drift together into one constellation: the Union.

**4. Today (0.50 to 0.68).** The constellation becomes today's Federal Supreme Council. Names as listed on u.ae (checked Nov 2026, VERIFY again before launch):
- Abu Dhabi: H.H. Sheikh Mohamed bin Zayed Al Nahyan, President of the UAE
- Dubai: H.H. Sheikh Mohammed bin Rashid Al Maktoum, Vice President and Prime Minister of the UAE, Ruler of Dubai (VERIFY titles)
- Sharjah: H.H. Sheikh Dr. Sultan bin Muhammad Al Qasimi (VERIFY official spelling)
- Ajman: H.H. Sheikh Humaid bin Rashid Al Nuaimi
- Umm Al Quwain: H.H. Sheikh Saud bin Rashid Al Mualla
- Ras Al Khaimah: H.H. Sheikh Saud bin Saqr Al Qasimi
- Fujairah: H.H. Sheikh Hamad bin Mohammed Al Sharqi
Use the official Arabic names too. Same treatment rule as the Founder: typography by default, official permitted photos only if supplied. Present them with equal dignity, in the official protocol order of the emirates (VERIFY order).

**5. The land (0.68 to 0.84).** The constellation expands into the map of the UAE, drawn in fine gold light lines on the water, coastline first, then the seven emirates lighting up one by one, then the islands (rule 5). The flag's reflection ripples through the map. Text: `أرض واحدة` / `One land` (or a better verified line).

**6. A family of families (0.84 to 0.95).** The map softens and becomes a ring of hands joining across the water, many skin tones, drawn as warm golden silhouettes or soft light figures (code-rendered or illustrated, not photos of real people). The ring closes as the anthem rises. Text: `أكثر من ٢٠٠ جنسية. عائلة واحدة.` / `More than 200 nationalities. One family.` (u.ae states "more than 200 nationalities living peacefully". Keep the wording consistent with that.)

**7. Peace (0.95 to end).** From the centre of the ring a white dove lifts out of the reflection, breaks the water surface in a shimmer, and flies toward the camera and out of the screen: real 3D, wings beating, feathers catching dawn light, slight motion blur and depth of field. The viewer should flinch slightly as it passes. Then calm: the flag waving in full morning light.

**8. Ending card (after the anthem).** Hold. Text:
`عيد اتحاد سعيد` / `Happy Eid Al Etihad`
`من مقيم في دبي، مع الحب، محمد ريحان` / `With love from a Dubai resident, Muhammad Rehan` (Rehan to approve wording)
Controls: `شاهد مجددا` / `Watch again`, and `Share`. Small link back to mmd-rehan.com.

## 4. Look and feel

- **Mood:** dawn over the Arabian Gulf. Deep navy to warm gold. Calm, reverent, majestic. Slow camera. No fast cuts. Think a national ceremony filmed by a great cinematographer.
- **Palette:** the flag colours are sacred, keep them exact on the flag. Around it: night navy `#020d17` (matches the main site), horizon gold, pearl white, soft sea teal.
- **Type:** Arabic first. Use a dignified Arabic face (for example Amiri, Aref Ruqaa or Noto Naskh Arabic from Google Fonts, with a fallback). English in a refined serif (Instrument Serif, already used on the site) or similar. Text appears by light forming, never by bouncing or sliding gimmicks. Each line stays fully readable for at least 0.3 s per word.
- **Feel of "real":** film grain, gentle bloom on highlights, subtle lens vignette, depth of field on the reflection, caustic light flicker on the water. Nothing cartoonish.

## 5. Technical plan

- **Route:** `/uae` (lowercase canonical). Add a Vercel redirect from `/UAE` and `/Uae` to `/uae`. Build it as a separate Vite page entry (`uae/index.html`) so the homepage bundle stays untouched. `three` is already a dependency.
- **Scene (three.js):**
  - Flag: a subdivided plane with a vertex shader for wind (layered travelling waves plus noise, stronger at the fly end, pinned at the hoist), recomputed normals and a silk-like sheen in the fragment shader. Flag texture generated in code from the exact spec, never an image of the flag with artefacts.
  - Pole with a finial, subtle metallic.
  - Water: planar reflection (three's `Reflector` or `Water` example) with gentle normal-map ripples. The story layers (typography, optional photos, constellation, map, hands) render to a render target that is composited into the reflection with ripple distortion, so they truly live in the water.
  - Sky: gradient dome animated from night to dawn to morning by timeline.
  - Post-processing: bloom, film grain, vignette, light depth of field (`EffectComposer`).
  - Dove: a rigged, animated 3D dove model (GLB) with a licence that allows web use. Search for a CC0 or properly licensed asset and record the licence in SOURCES.md. If none is good enough, tell Rehan and recommend a paid asset rather than shipping something ugly. Animate it along a spline from the water surface toward and past the camera, with wing-flap animation speed tied to the climb.
- **Timeline:** one function of anthem time drives everything (pure function of t), so scrubbing and replays are exact. Before audio starts, run the idle threshold state.
- **Performance:** target 60 fps on a recent iPhone and mid-range Android. Adaptive quality: lower geometry, no DOF and smaller reflection resolution on phones and when frames drop. Lazy-load the dove and photos during the threshold screen. Total payload goal under 6 MB excluding the anthem file.
- **Fallbacks:** no WebGL: a still hero image of the scene plus the anthem player and text. `prefers-reduced-motion`: slow cross-fades, no camera moves, dove glides gently.
- **Accessibility:** all text also in the DOM (screen readers and SEO), keyboard-accessible Begin, Pause and Watch again controls, a visible mute and pause button during playback.
- **SEO and sharing:** title `Reflections of the Union | 55th Eid Al Etihad tribute`, Arabic and English description, its own 1200x630 OG image rendered from the scene (no leader photos in the OG image unless permitted), add to sitemap, JSON-LD `CreativeWork` with author Muhammad Rehan. Link from the homepage only if Rehan wants.

## 6. Assets Rehan supplies (do not substitute your own)

1. `public/uae/anthem.mp3` (or .m4a): an official recording of Ishy Bilady and where it came from. Required.
2. Decision on leader imagery: **A** typography only (default, safest for public submission), or **B** official photographs. If B, he supplies each photo in `public/uae/leaders/` with its source and permission, and nothing is AI-generated or altered beyond cropping and colour grading.
3. Approval of the final credit line wording.

Everything else (flag, water, sky, constellation, map, hands, dove, text) is built in code or from licensed assets you source and document.

## 7. Definition of done

- Plays start to finish in sync with the supplied anthem on desktop Chrome, Safari, iPhone Safari and Android Chrome.
- Flag matches the specification exactly (screenshot check of colours and proportions).
- Every name, title, date and number in SOURCES.md with an official link.
- No AI imagery of people or national symbols anywhere.
- Map approved by Rehan.
- Lighthouse performance acceptable on mobile, no console errors, build passes.
- Shipped on a branch first with a preview deployment, Rehan approves, then merged.
