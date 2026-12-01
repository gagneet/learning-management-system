# Child-appropriate UX/UI for a tutoring platform (ages 5–18; student, tutor and parent interfaces)

Research date: 1 Dec 2026. Sources fetched or searched this session unless marked "[canonical citation, not re-fetched]", meaning a well-established reference cited from prior knowledge whose exact wording was not re-checked this session. Opinion and practitioner guidance are labelled as such.

## 1. Age-banded UI: how design should differ for ages 5–7, 8–11, 12–15 and 16–18

### Takeaway
NN/g's research with children (ages 3–12, tested in the US and China) supports large tap targets (about 2 cm for young children), tap alternatives to dragging, shallow navigation, and audio or visual instructions alongside text for under-9s. It finds that motor skills reach adult range by about 11, while cognitive simplification is still needed. Above 12 the evidence base thins, and the bands that follow are mostly opinion built from WCAG and teen-UX practice.

### Cited Findings
**Motor and physical (NN/g, "Children's UX: Physical Development")**
- Motor bands. Ages 3–5 have limited gross and fine motor skills and very limited coordination, so use touchscreens with very simple interactions. Ages 6–8 have partly developed gross motor skills and limited fine motor skills, so simple clicks and basic keyboard use work. At 9–12, dragging and scrolling become possible. By about 11, children have the same range of physical interactions as adults, but "their mental development still calls for simpler interfaces". — [NN/g physical development](https://www.nngroup.com/articles/children-ux-physical-development/)
- Touch targets for young children should be at least 2 cm × 2 cm, which NN/g calls "4 times bigger" than the 1 cm × 1 cm adult recommendation. Seven-year-olds could not close an ad that had a 5 mm close button and kept tapping the ad itself, which sent them to the app store. — [NN/g physical development](https://www.nngroup.com/articles/children-ux-physical-development/)
- Under 9 on desktop or Chromebook, use simple clicks or keyboard only, because dragging, scrolling and clicking small objects with a mouse or trackpad are hard. Arrow-key controls worked for 7–9-year-olds. — [NN/g physical development](https://www.nngroup.com/articles/children-ux-physical-development/)
- Offer a tap alternative to drag (for example, tap the target circle instead of dragging to it), avoid strict drop tolerances, and make the alternative discoverable. On PBS Kids a click-to-select option existed but no child found it. Long-distance cursor dragging was especially hard. — [NN/g physical development](https://www.nngroup.com/articles/children-ux-physical-development/)
- Under 5, avoid two-handed use and fast reactions to visual stimuli. Under 8, keep coordination demands limited. A single large button worked for 5-year-olds, while two on-screen controls plus a swipe did not. — [NN/g physical development](https://www.nngroup.com/articles/children-ux-physical-development/)
- Reduce navigation depth and recommend related next content so children don't have to return to the home screen. — [NN/g physical development](https://www.nngroup.com/articles/children-ux-physical-development/)

**Cognitive (NN/g, "Kids' Cognition")**
- NN/g's five recommendations: (1) give clear, specific instructions, showing the goal before the steps; (2) tailor instructions to the child's understanding, since subtle cues were missed by young children and exaggerated expressions or spoken lines work better; (3) build on existing mental models (a colouring-book metaphor worked, but "undo/redo" icons were not understood); (4) reduce cognitive load and prevent errors (autocorrect helped, and zero-result searches frustrated children, so offer next steps); (5) be clear but not overly prescriptive, for example don't name a specific device such as "use the mouse". — [NN/g kids cognition](https://www.nngroup.com/articles/kids-cognition/)
- "Kids under 6 couldn't understand" subtle feedback cues, while 6-year-olds began to understand subtle facial and sound cues. "Even a few years make a big difference in children's cognitive abilities." — [NN/g kids cognition](https://www.nngroup.com/articles/kids-cognition/)
- Audio should supplement visuals, not replace them. In one app the browser blocked autoplay audio and the explanation never played. Visual instructions must work without sound. — [NN/g kids cognition](https://www.nngroup.com/articles/kids-cognition/)
- NN/g's age bands differ between its reports (secondary sources cite 3–5, 6–8 and 9–12). NN/g tested ages 3–12 only, so it gives no direct guidance for teenagers. — [NN/g topic page](https://www.nngroup.com/topic/young-users/); [UXmatters summary](https://uxmatters.com/mt/archives/2020/01/ux-design-for-kids-key-design-considerations.php)
- NN/g research (via a secondary source) found children have trouble telling ads and promotions apart from real content. — [UXmatters](https://uxmatters.com/mt/archives/2020/01/ux-design-for-kids-key-design-considerations.php)

**Platform guidance**
- Apple's Kids Category (guidelines 1.3 and 5.1.4) bars links out of the app, purchasing opportunities and "other distractions" unless they sit behind a parental gate, and bars sending PII or device information to third parties. Apple's 2020 note adds that a parental gate is required to link out, request permissions or present purchases. A developer-forum thread notes that the guideline text itself does not clearly require a gate for permission requests. — [Apple kids apps](https://developer.apple.com/kids/); [Apple news 2020](https://developer.apple.com/news/?id=01212020b); [forum](https://developer.apple.com/forums/thread/654621)
- Google Play's Families policy requires certified ad SDKs, bans personalised ads to children, and requires a neutral age screen for mixed-audience apps. Apps that comply can opt in to "Teacher Approved" review, whose criteria include usability, developmental appropriateness, and purpose and value. — [Google Play Families policy](https://support.google.com/googleplay/android-developer/answer/9893335); [Android blog 2022](https://android-developers.googleblog.com/2022/11/helping-kids-and-families-find-high-quality-apps-for-kids.html?m=1)
- Platform minimum touch targets for adults: Apple HIG 44×44 pt and Material Design 48×48 dp. — [Apple HIG accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility); [Material accessibility](https://m3.material.io/foundations/designing/structure) [canonical citation, not re-fetched]

### Inferences
Concrete band spec, synthesised from the above. Items marked (opinion) are not directly tested.

| | 5–7 (pre/early readers) | 8–11 | 12–15 | 16–18 |
|---|---|---|---|---|
| Nav depth | 1 level: one big "Start my work" action, then auto-advance to the next activity. No menus. | At most 2 levels; persistent "Home" and "Help" in fixed positions | Standard app nav (tabs plus list) | Adult-like; dense lists OK |
| Targets | ≥2 cm (~76 CSS px at 96 dpi; aim ≥64 px on tablets) with wide spacing | ≥48 px | ≥44 px (meet WCAG 24 px floor easily) | ≥44 px |
| Input | Tap only. Every drag has a tap-to-select then tap-to-place alternative. No typing for login. | Tap/click, short typing, drag with large tolerance plus alternative | All, with drag alternatives (WCAG 2.5.7) | All |
| Text | Icon plus single word; read-aloud auto-available on every instruction; body ≥20–24 px (opinion) | Read-aloud button on every instruction and question; body ≥18 px; short sentences (opinion) | Read-aloud optional; body ≥16 px | ≥16 px |
| Instructions | Spoken plus animated demo of the goal state (NN/g rec 1–2) | Show-then-tell with images | Text plus examples | Text |
| Feedback | Exaggerated, multimodal (sound, character, colour plus shape) | Clear and specific; less cartoon | Neutral, mastery-focused; avoid "babyish" visuals (opinion, teen UX) | Professional; progress analytics, exam-style timers |
| Gamification | Stickers or characters for effort; no ranking | Personal bests, collections; opt-in only for social | Personal progress, mastery maps; avoid public ranking | Goals and analytics; optional |
- Age bands should be a per-student "presentation profile" (set by the tutor from age and reading level), not tied strictly to year level. A 10-year-old with a low reading age should get the 5–7 read-aloud defaults. The LMS already stores reading age, which can drive this.
- Under-9 work on Chromebooks with trackpads is a known weak spot. Favour the tablet or touchscreen for 5–8s, or design keyboard and click-only flows.
- Never rely on autoplay audio. Show a large "play" (speaker) button, because browsers block autoplay.

### Gaps
- No NN/g or peer-reviewed data on teen (13–18) UI preferences was retrieved this session. NN/g has a separate "Teenagers on the Web" report, which was not fetched.
- Font-size-by-age figures are practitioner opinion. I found no study giving pixel sizes by age for screens.
- NN/g's current exact age-band boundaries in the latest "UX for Children" report were not verified.

## 2. Accessibility: WCAG 2.2 AA, dyslexia typography, contrast, screen readers, Disability Standards for Education 2005, Digital Service Standard

### Takeaway
Target WCAG 2.2 AA. The new criteria most relevant to children are 2.5.8 Target Size (24×24 CSS px minimum), 2.5.7 Dragging alternatives, 3.3.8 Accessible Authentication (no cognitive test such as remembering a password unless an alternative exists), 2.4.11 Focus Not Obscured, 3.2.6 Consistent Help and 3.3.7 Redundant Entry. On dyslexia, spacing and size matter more than special "dyslexia fonts", which the evidence does not support. In Australia, an education provider has a reasonable-adjustment duty under the Disability Standards for Education 2005, and government services must meet Digital Service Standard v2.0 Criterion 3, "Leave no one behind".

### Cited Findings
- WCAG 2.2 added 9 success criteria: 2.4.11 Focus Not Obscured (Minimum, AA), 2.4.12 (Enhanced, AAA), 2.4.13 Focus Appearance (AAA), 2.5.7 Dragging Movements (AA), 2.5.8 Target Size Minimum (AA), 3.2.6 Consistent Help (A), 3.3.7 Redundant Entry (A), 3.3.8 Accessible Authentication Minimum (AA) and 3.3.9 (Enhanced, AAA). 4.1.1 Parsing was removed. — [W3C What's New in WCAG 2.2](https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/)
- 2.5.8 requires targets of at least 24×24 CSS px, or enough spacing around a target, with exceptions. AAA 2.5.5 requires 44×44. — [W3C](https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/); [WebAIM](https://webaim.org/standards/wcag/wcag22)
- 2.5.7: any function that uses dragging must also be operable by a single pointer without dragging, unless dragging is essential. Sliders and drag-and-drop are the typical cases. — [W3C](https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/)
- 3.3.8: no cognitive function test (remembering a password, solving a puzzle) at any authentication step unless an alternative, a mechanism (copy-paste or password manager allowed) or an exception applies. Object recognition and personal-content recognition are allowed at AA but not at AAA 3.3.9. Critics note this still burdens some users. The WCAG implementation report mislabels 3.3.8 as AAA. Treat 3.3.8 as AA and 3.3.9 as AAA. — [W3C](https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/); [Implementation report](https://www.w3.org/WAI/WCAG22/implementation-report)
- Contrast at AA: text 4.5:1 (large text 3:1) under 1.4.3; non-text UI components and focus indicators 3:1 under 1.4.11. Content must reflow at 320 CSS px (1.4.10) and survive text spacing overrides (1.4.12: line-height 1.5, letter-spacing 0.12em, word-spacing 0.16em). — [WCAG 2.2 spec](https://www.w3.org/TR/WCAG22/) [canonical citation, not re-fetched]
- Dyslexia fonts: Rello and Baeza-Yates (ASSETS 2013, 48 dyslexic readers, eye-tracking, 12 fonts) found sans-serif, monospaced and roman fonts performed best. OpenDyslexic did not improve reading time or fixations, and participants preferred Verdana or Helvetica. — [PMC/Rello summary](https://typeset.io/pdf/good-fonts-for-dyslexia-2debffz8dl.pdf); [BYU summary](https://editingresearch.byu.edu/2020/05/28/which-fonts-are-best-for-dyslexia/)
- The Dyslexie font "neither benefits nor impedes" reading in children with and without dyslexia (2017). Its advantage disappeared once Arial's spacing was matched (2016), which means spacing is the active ingredient. — [Kuster et al. 2017](https://link.springer.com/article/10.1007%2Fs11881-017-0154-6); [Marinus et al. 2016](https://pubmed.ncbi.nlm.nih.gov/27194598/)
- British Dyslexia Association style guide (via secondary sources): sans-serif, 12–14 pt or larger, larger letter spacing (about 35% of average letter width), 1.5 line spacing, off-white or cream backgrounds, left-aligned, no italics or underlining for emphasis. Dyslexia Scotland: "there is no one-size-fits-all 'dyslexia-friendly' font", and increase letter and word spacing by 30–35% with 1.5 line spacing. — [Smashing Magazine](https://smashingmagazine.com/2021/11/dyslexia-friendly-mode-website); [Dyslexia Scotland](https://dyslexiascotland.org.uk/dyslexia-friendly-typed-formats)
- A 2026 meta-analysis on whether font improves reading in dyslexic children exists (Azzarello et al.). Its findings were not reviewed. — [Strathprints](https://strathprints.strath.ac.uk/97732/1/Azzarello-etal-AD-2026-Does-font-improve-reading-in-dyslexic-children-meta-analysis.pdf)
- Disability Standards for Education 2005: providers must make reasonable adjustments, defined by balancing the student's learning needs against the burden, with an exemption for unjustifiable hardship. Adjustments made for students with disability often benefit many students who do not have one (ADCET guidance, not law). A 2020 review final report exists. The DSE was amended with effect from 1 Aug 2026 per the legislation register compilation, but the content of that amendment was not verified. — [DSE 2005 guidance notes](https://education.gov.au/download/851/disability-standards-education-2005-plus-guidance-notes/16957/document/pdf); [ADCET online learning](https://adcet.edu.au/disability-practitioner/reasonable-adjustments/online-learning); [Legislation register](https://www.legislation.gov.au/F2005L00767/2026-08-01/2026-08-01/text/original/epub/OEBPS/document_1/document_1.html)
- Digital Service Standard v2.0 (DTA) has 10 criteria. Criterion 3, "Leave no one behind", replaced the old accessibility criterion and covers cultural, language, access and socioeconomic diversity, extended by the Digital Inclusion Standard. Pre-existing public services must comply from 1 July 2025. Intopia says agencies must implement WCAG 2.2. An older DTA blog says WCAG 2.0, but it appears to predate v2.0. The standard applies to Australian Government agencies, not private tutoring businesses. — [Criterion 3](https://digital.gov.au/policy/digital-experience/digital-service-standard/criterion-3); [Intopia](https://intopia.digital/articles/australias-digital-service-standard-gets-an-upgrade); [Digital Inclusion Standard](https://www.digital.gov.au/policy/digital-experience/digital-inclusion-standard)

### Inferences
- Ship a per-student "reading support" setting: font size step, extra letter and word spacing (meeting 1.4.12 values or above), 1.5+ line height, a cream-background option and read-aloud. Don't ship a "dyslexia font" as the main fix. It can be offered as a preference, since some children like it.
- Every drag-and-drop exercise type (matching, ordering, number lines, sliders) needs a tap-select then tap-place mode. This is both an AA requirement and the NN/g child finding.
- Focus indicators need at least 3:1 contrast and must not be hidden under sticky headers or footers (2.4.11). This matters for keyboard and switch users on Chromebooks.
- A private tutoring centre is arguably an "education provider" under the DSE if it is an organisation that develops or accredits curricula or delivers education. Its coverage of private tutoring was not verified (see Gaps). Either way, WCAG 2.2 AA is the defensible benchmark for "reasonable adjustment" in a digital platform.
- Screen readers: native HTML controls, live regions for timers and feedback, and alt text on all question images. Math content needs MathML or aria labels so read-aloud works (inference).

### Gaps
- Whether DSE 2005 legally applies to private, for-profit tutoring centres was not confirmed. The DSE definition of "education provider" needs legal review.
- The content of the 2026 DSE amendment was not checked.
- The exact current BDA guide numbers were not verified from the primary source.

## 3. Login for children: QR badges, picture passwords, class codes, school SSO, shared-device sign-out and timeouts

### Takeaway
For ages 5–8, use non-typing login (QR badge or picture or class-roster selection), which also satisfies WCAG 3.3.8's ban on memory tests. For 9+, use school SSO (Google or Microsoft) or a username plus a simple PIN. The trade-off is that a QR badge is a bearer credential, so treat it like a key: allow revocation, add a second factor for older students, and confine it to the centre. That makes "who is holding the badge" the main risk.

### Cited Findings
- Clever Badges are printed personal QR codes held up to the webcam to sign in, used by more than 4 million K–3 students. Teachers can generate backup codes for lost badges, admins can void and regenerate them, and a six-digit code can be added as a second factor for older students. — [Clever Badges](https://clever.com/products/badges); [Clever security blog](https://engineering.clever.com/2016/05/12/clever-badges-our-commitment-to-security/)
- The badge QR "contain[s] a student's username and password". Anyone with an image of it can log in as the student, so Clever warns against posting badges online. — [Clever: safer ways to share badges](https://clever.com/blog/2019/12/safer-ways-to-share-clever-badges)
- Practical friction: the camera permission prompt is the hardest step, and students cover the code with their fingers. — [UIowa pressbook](https://pressbooks.uiowa.edu/yeehawseesaw/chapter/the-clever-badge/); [EdSurge](https://edsurge.com/news/2016-04-19-a-clever-use-of-qr-codes-to-help-students-log-in)
- WCAG 3.3.8 (AA) allows object recognition and personal content (for example "pick your picture") as alternatives to memory tests, but AAA 3.3.9 does not. Copy-paste and password managers must not be blocked. — [W3C](https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/)
- On shared ChromeOS devices, a Managed Guest Session can set the idle action (sleep, exit session, shut down) and an idle time in minutes, and a maximum session length of 1–1,440 minutes. Ending the session signs the user out and wipes local user data. User-level browser idle settings do not apply to MGS. This needs Chrome Education Upgrade. — [Google: Managed guest session](https://support.google.com/chrome/a/answer/3017014); [Google group thread](https://groups.google.com/g/chromebooks_lib/c/DPWjYGTkTa4)

### Inferences
Recommended login matrix:
- **5–8:** The tutor's device shows "Today's group". The child taps their own photo or avatar plus first name on the shared tablet, which is already authenticated to the centre (device trust). Optionally add a picture-PIN (choose 2 of 9 pictures) or scan a QR badge. Badges must be centre-only, revocable and rotated each term.
- **9–12:** Username plus a short PIN or picture password, or QR plus PIN.
- **13+:** Email or username plus password or passkey, or SSO with a school Google or Microsoft account (where the parent consents). Passkeys satisfy 3.3.8.
- Device-trust model: register centre tablets (a device token issued by an admin), and allow "simple login" methods only from registered devices on centre network or hours. From home, require the parent-managed credential. This scopes the bearer-credential risk.
- Shared-device hygiene: auto sign-out after inactivity (for example 5–10 minutes idle in student mode, opinion) with a 30-second "Are you still there?" warning showing a big button (also helps WCAG 2.2.1 Timing Adjustable). Add a prominent "I'm finished" button that clears the session. No "remember me" on student kiosk devices. Clear cached PII on sign-out.
- Tutor override: the tutor can sign a child in or out remotely from their dashboard (fixes "wrong child logged in").
- Avoid class codes alone as identity. They identify a group, not a child, so pair them with a picture-select from the roster.

### Gaps
- Google Workspace for Education's native QR-code sign-in for Chromebooks was not confirmed this session.
- I found no peer-reviewed study comparing child login methods' success rates or times. Evidence is vendor or practitioner material.
- No security research on the guessability of picture passwords for children was retrieved.

## 4. Shared devices and classroom tablets: kiosk mode, fast user switching, offline-first PWA, sync conflicts, caching, low bandwidth

### Takeaway
Use OS-level managed sessions (ChromeOS Managed Guest Session or kiosk, iPadOS Shared iPad or Guided Access) for device hygiene. Make the web app a PWA that pre-caches today's assigned worksheets, queues submissions in IndexedDB, and replays them with Background Sync when wifi returns. Design data so offline answers are append-only events, which makes most conflicts disappear.

### Cited Findings
- ChromeOS MGS: configurable idle exit, a session length limit, and data wiped on exit. It requires an Education Upgrade licence per device. — [Google MGS](https://support.google.com/chrome/a/answer/3017014); [Google one-pager](https://services.google.com/fh/files/misc/cros_managed_guest_sessions_one_pager.pdf)
- Google documents using Chromebooks for student assessments in locked kiosk mode. — [Google: Chromebooks for assessments](https://support.google.com/chrome/a/answer/3273084?hl=en)
- Workbox `BackgroundSyncPlugin` stores failed requests in IndexedDB and replays them on the browser `sync` event. `maxRetentionTime` is configurable (the docs show 24 h). By default it does not retry on 4xx or 5xx responses. Browsers without Background Sync replay on service-worker start-up, and Safari and Firefox lack the API. The DevTools offline checkbox does not affect service-worker requests when testing. — [Workbox background sync](https://developer.chrome.com/docs/workbox/modules/workbox-background-sync); [Retrying requests](https://developer.chrome.com/docs/workbox/retrying-requests-when-back-online)

### Inferences
- Pre-cache per session. When the tutor starts a session (or a student opens "today"), fetch that day's exercises, media (with low-res variants) and read-aloud audio into the cache, and show a "ready offline" tick on the tutor dashboard per device.
- Submissions are append-only events (attemptId as a client-generated UUID, timestamp, deviceId). The server dedupes on attemptId (idempotent). Conflicts only arise on mutable state (for example homework "completed" flags), so use last-writer-wins with a server-side audit trail, or "server wins and the client shows a notice".
- Because iPad Safari lacks Background Sync, also retry on `online` events and on app focus. Show a visible "3 answers waiting to send" badge so the child and tutor know nothing is lost. Never show a child a generic network error. Say "Saved on this tablet, will send when wifi is back".
- Don't use local caching of a child's PII on shared devices beyond the session. Wipe IndexedDB queues for that user only after confirmed sync. If the session ends before sync, keep the queue keyed to the device and let the next login (any user) flush it.
- Low bandwidth: adaptive-bitrate video (HLS) with a 360p default on centre wifi, captions on, and audio-only fallback for read-aloud. Lazy-load images. Keep the JS bundle small for older Chromebooks.
- Kiosk option: for 5–8s, lock the tablet to the PWA (Guided Access or ChromeOS kiosk) so children can't wander to other apps. This also addresses the Apple Kids "no links out" intent.

### Gaps
- iPadOS Shared iPad and Guided Access specifics, and Safari PWA storage eviction limits (including `navigator.storage.persist` behaviour), were not verified this session.
- I found no study on tutoring-centre wifi reliability. The design assumption is practitioner judgement.

## 5. Gamification ethics: points, badges, leaderboards, streaks; overjustification; ICO Children's Code and the Australian Children's Online Privacy Code

### Takeaway
Meta-analyses show gamification raises learning outcomes (small to large effects), but effects on intrinsic motivation are inconsistent. The classic finding is that expected tangible rewards undermine intrinsic motivation, and do so more in children. Public leaderboards demotivate low performers. Regulators (ICO; OAIC's draft Code due by Dec 2026) target nudge techniques and data-driven engagement loops such as streaks. Use informational, mastery-based feedback, personal bests and private progress. Avoid public rankings, loss-framed streaks and engagement-maximising loops.

### Cited Findings
- Gamification meta-analyses: g = 0.822 on learning outcomes across 41 studies, with larger effects for young children in elementary education. Elements such as points, leaderboards, progress bars, feedback and collaboration show medium to large effects. Another meta-analysis (35 interventions) found a small effect, g = 0.257. Evidence on intrinsic motivation is "inconsistent". Game fiction and social interaction moderate the effects, and motivational and behavioural effects are less stable than cognitive ones. — [Springer ETR&D 2023](https://link.springer.com/article/10.1007/s11423-023-10337-7); [Sailer & Homner 2020, Ed Psych Review](https://link.springer.com/article/10.1007/s10648-019-09498-w); [PMC review](https://pmc.ncbi.nlm.nih.gov/articles/PMC10591086/)
- Verbal rewards have a more positive effect on free-choice and self-reported intrinsic motivation than tangible rewards, especially for high-interest tasks. The effect of a tangible reward depends on context (cognitive evaluation theory). — [PMC8037535](https://pmc.ncbi.nlm.nih.gov/articles/PMC8037535)
- Deci, Koestner and Ryan (1999), a meta-analysis of 128 experiments: expected, tangible, engagement- or completion-contingent rewards significantly undermined free-choice intrinsic motivation, with the effect stronger for children than for college students. Positive verbal feedback enhanced it. — [Psych Bulletin 125(6)](https://doi.org/10.1037/0033-2909.125.6.627) [canonical citation, not re-fetched]
- Overjustification classic: Lepper, Greene and Nisbett (1973). Preschoolers who expected a "Good Player" award for drawing later drew less in free time. — [JPSP 28(1)](https://doi.org/10.1037/h0035519) [canonical citation, not re-fetched]
- Leaderboards with children: they can demotivate depending on performance and traits, and low-ranked students feel inadequate. A widening gap between top scorers and the rest discouraged lower scorers from playing. An Irish primary study (434 children, maths game) advises weighing non-cognitive traits before adding a leaderboard. Overall leaderboard evidence is "inconclusive". Adding collaboration did not fully offset the negative effects of an infinite leaderboard. — [Serious Games Journal](https://journal.seriousgamessociety.org/index.php/IJSG/article/download/794/569); [Uni Augsburg](https://opus.bibliothek.uni-augsburg.de/opus4/files/109038/109038.pdf); [GaLA 2020](https://trepo.tuni.fi/bitstream/10024/130150/1/GaLA_Conf_2020_paper_leaderboard.pdf)
- "Relative" leaderboards (showing only nearby peers) may reduce harm. This comes from a publisher blog and is weak evidence. — [Macmillan Learning blog](https://community.macmillanlearning.com/t5/learning-stories-blog/the-double-edged-sword-of-competition-fueling-student-success-or/m-p/22707)
- ICO Age Appropriate Design Code: 15 flexible standards. Standard 13 (nudge techniques) says not to nudge children to give up unnecessary data or weaken privacy settings. Standard 5 (detrimental use of data) flags features that "use personal data to exploit human susceptibility to reward, anticipatory and pleasure seeking behaviours, or peer pressure", personalised advantages in return for extended play, and data-driven autoplay. The ICO's earlier proposal cited "reward loops or positive reinforcement techniques (such as likes and streaks)". Whether the final text names streaks was not confirmed. — [ICO Standard 5](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/childrens-information/childrens-code-guidance-and-resources/age-appropriate-design-a-code-of-practice-for-online-services/5-detrimental-use-of-data/); [ICO 15 standards FAQ](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/childrens-information/childrens-code-guidance-and-resources/faqs-on-the-15-standards-of-the-children-s-code/); [Mobile World Live](https://www.mobileworldlive.com/europe/uk-plots-strict-rules-to-protect-children-online/)
- ICO on edtech: the code doesn't apply to schools processing data for education, but an edtech provider can be in scope as an "information society service". Schools should aspire to the 15 standards. — [ICO FAQ](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/childrens-information/childrens-code-guidance-and-resources/faqs-on-the-15-standards-of-the-children-s-code/)
- Australian Children's Online Privacy Code (OAIC), mandated by the Privacy and Other Legislation Amendment Act 2024. Issues Paper on 12 June 2025 (closed 31 July 2025). Exposure draft "Privacy (Children's Online Privacy) Code 2026" consultation ran 31 Mar to 5 Jun 2026, with 135 submissions. Its stated aims include limiting direct marketing, nudge techniques and location tracking. An OAIC page says it will be registered by 10 Dec 2026. — [OAIC COPC](https://www.oaic.gov.au/privacy/privacy-registers/privacy-codes/childrens-online-privacy-code); [Exposure draft PDF](https://www.oaic.gov.au/__data/assets/pdf_file/0020/262631/Exposure-Draft-Childrens-Online-Privacy-Code.pdf); [Draft explanatory statement](https://www.oaic.gov.au/__data/assets/pdf_file/0019/262630/Draft-Explanatory-Statement-Exposure-Draft-Childrens-Online-Privacy-Code.pdf); [AG media release](https://ministers.ag.gov.au/node/1954); [Allens](https://www.allens.com.au/insights-news/insights/2025/07/childrens-privacy-whats-next-for-the-upcoming-oaic-code/)

### Inferences
Design rules for the LMS's existing XP, badges and streaks:
- **Leaderboards:** default off. If enabled by the tutor, make them team-based or show only "your personal best" and "class total" (cooperative). Never show a ranked list of named children on a shared or projected screen.
- **XP and badges:** make them informational ("You mastered fractions L3"), tied to mastery and effort, not time-on-app. Don't make them expected-tangible-reward contingent (for example "do 10 exercises, get a prize"). Award redemptions for physical prizes are the highest overjustification risk, so keep them occasional and unexpected rather than a price list (inference from Deci et al.).
- **Streaks:** if kept, frame as "days practised this week" with forgiveness (rest days, freezes granted automatically). No loss-framed warnings ("Your streak will die!"), no push notifications to children to protect streaks, and no streak counts visible to peers. This is the most likely target under the ICO detrimental-use standard and the OAIC's anti-nudge aims.
- No variable-ratio loot or random rewards, no countdown pressure outside genuine timed tests, and no social "X is ahead of you" nudges.
- Privacy defaults: high-privacy by default, no geolocation, no third-party ad or analytics SDKs on child screens, and age-appropriate privacy explanations (a short read-aloud version for under-12s).
- Run a Children's Best-Interests/DPIA assessment before launching any new engagement feature. The OAIC code will likely expect one. Confirm against the final registered text (due Dec 2026).

### Gaps
- The final registered OAIC code text and whether it applies to a tutoring centre's platform (scope: "social media", "relevant electronic services" and "designated internet services" likely to be accessed by children) were not confirmed. Check the registered code after 10 Dec 2026.
- I found no meta-analysis isolating the overjustification effect within digital gamification for children.
- The 10–13-year-old intragroup vs intergroup leaderboard mHealth study's outcomes were not retrieved ([JMIR 2021](https://www.jmir.org/2021/7/e21202)).

## 6. Tutor UX in a busy room: glanceable dashboards, one-hand tablet use, silent alerting

### Takeaway
The strongest evidence is from Holstein, McLaren and Aleven's Lumilo. Real-time analytics showing which students are stuck, idle or gaming the system, given to teachers in an AI-tutored classroom, improved student learning and narrowed gaps between students of different prior ability. The design lesson is a glanceable, prioritised "who needs me now" view, with private, unobtrusive alerts.

### Cited Findings
- Lumilo (mixed-reality smart glasses showing real-time indicators from an AI tutor) was tested in a field experiment against no tool and glasses without analytics. It is reported as the first experimental demonstration that a teacher–AI partnership through real-time analytics enhances student learning, and it helped narrow the gap in outcomes across prior-ability levels. — [Holstein, McLaren & Aleven, AIED 2018 / NSF PAR](https://par.nsf.gov/servlets/purl/10113028); [Stanford SCALE summary](https://scale.stanford.edu/ai/repository/student-learning-benefits-mixed-reality-teacher-awareness-tool-ai-enhanced-classrooms); [Holstein & Aleven 2021, arXiv](https://arxiv.org/pdf/2104.01266)
- IES funded a follow-up (Lumilo 2) adding decision support to awareness support, tested in 60 grade 7–8 maths classrooms. Results were not found. — [IES award](https://ies.ed.gov/use-work/awards/effects-mixed-reality-real-time-analytics-teacher-tools-teachers-and-student-learning)
- Ages 6+ notice subtle sound cues, and children can't tell ads or promos apart from content, which supports keeping tutor-facing alerts off student screens. — [NN/g kids cognition](https://www.nngroup.com/articles/kids-cognition/)

### Inferences
- Live session screen = a grid of student tiles sorted by need. Use a status chip combining colour, icon and label so it isn't colour-only (WCAG 1.4.1): "Help requested", "Stuck (3 wrong in a row)", "Idle 2 min", "Finished", "On track". Show the oldest help request first with an elapsed timer. This maps directly onto the existing HelpRequest priority and status model.
- One-hand, walking-the-room use: a portrait phone or tablet layout, primary actions in the bottom third (thumb zone), targets of 48 px or more, swipe or tap "Acknowledge", then "Resolved", and quick-reply chips ("Coming over", "Try hint 2"). No typing required. Large text so it can be glanced at from arm's length.
- Silent alerting: vibration and a badge on the tutor device only. Never play sounds on student devices for tutor-side events. On the student device, after a help request, show a calm "Your tutor knows, keep trying the next question" state with the queue position, so the child isn't stuck waiting.
- Tutor-to-student nudges should be private (on that child's screen only) and not visible to neighbours. That protects dignity and fits the ICO/OAIC peer-pressure concerns.
- Avoid alert fatigue: throttle "stuck" alerts (one per student per N minutes), and let the tutor snooze a student.

### Gaps
- No studies were retrieved on tablet one-handed ergonomics for teachers specifically. The thumb-zone guidance is general mobile UX practice (opinion).
- Lumilo effect sizes and sample sizes were not extracted this session.

## 7. Parent UX: mobile-first, digests, multilingual families, low literacy

### Takeaway
Parents are mostly on phones and time-poor. Use a weekly plain-language digest (push or email or SMS) with one headline ("Aanya practised 3 times, mastered 2 skills, next focus: subtraction"), a single call to action, and translations. Prioritise Mandarin, Arabic, Vietnamese, Cantonese (Traditional Chinese) and Punjabi, the top five non-English home languages in the 2021 Census, plus right-to-left support for Arabic.

### Cited Findings
- 2021 Census top languages other than English at home: Mandarin 685,274 (2.7%), Arabic 367,159 (1.4%), Vietnamese 320,760 (1.3%), Cantonese 295,292 (1.2%) and Punjabi 239,033 (0.9%, up 80.4% since 2016). — [ABS Cultural diversity: Census 2021](https://www.abs.gov.au/statistics/people/people-and-communities/cultural-diversity-census/2021); [SBS Punjabi](https://www.sbs.com.au/language/english/census-2021-punjabi-becomes-the-fifth-most-spoken-language-in-australia); [profile.id](https://profile.id.com.au/australia/language)
- Nearly half of Australians had a parent born overseas (2021 Census). — [ABS media release](https://www.abs.gov.au/media-centre/media-releases/2021-census-nearly-half-australians-have-parent-born-overseas)
- DSS v2.0 Criterion 3 explicitly includes cultural, language, access and socioeconomic needs, and the Digital Inclusion Standard extends it. This is a useful benchmark even for non-government services. — [DTA Criterion 3](https://digital.gov.au/policy/digital-experience/digital-service-standard/criterion-3); [Digital Inclusion Standard](https://www.digital.gov.au/policy/digital-experience/digital-inclusion-standard)

### Inferences
- Make the parent digest weekly by default (configurable). Lead with a progress visual (a simple bar or traffic-light chips with labels), then three facts, then one action ("Pay invoice", "Read tutor note"). Write at about a Year 6–7 reading level with short sentences and no jargon ("mastery level 3" becomes "can do this on their own").
- Ship i18n with locale-aware dates, currency and numbers, and an RTL layout for Arabic (CSS logical properties). Use separate Simplified (Mandarin) and Traditional (Cantonese speakers, often) Chinese, plus Vietnamese and Punjabi (Gurmukhi script). Machine translation should be reviewed by humans for fixed UI strings. Tutor free-text notes can be machine-translated with a clear "auto-translated" label and the original available.
- Low literacy: icons with labels, read-aloud on digest pages, and voice-note option for tutor messages. Avoid PDF-only reports. Make SMS fallback links deep-link straight to the relevant screen with magic-link sign-in (which meets 3.3.8).
- Privacy alignment: parents see their child's progress. For older teens (about 15+), consider letting the student see what is shared with parents, which is an ICO transparency principle and opinion for the Australian context.
- Notifications: parents only, never marketing to children. Batch them into the digest except for urgent items (payment failure, safety, session cancellation).

### Gaps
- No evidence-based studies on parent-facing edtech dashboards or digest frequency were retrieved this session.
- Language data is from the 2021 Census. 2026 Census results were not yet released or checked. Local centre demographics should override the national ranking.
- CAST UDL Guidelines 3.0 and AERO (Australian Education Research Organisation) guidance were not reviewed this session. UDL's "multiple means of representation, action/expression, engagement" supports the read-aloud, multimodal-input and choice recommendations above, but specific checkpoints weren't verified.
