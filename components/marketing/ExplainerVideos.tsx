// @featuretrace:marketing-site — WEB-6: the two GD-5 explainer videos on the home page; each appears only when its MP4 URL is set.
// Layer: frontend
// Data flow: EXPLAINER_{CHILDREN,PARENTS}_{URL,POSTER,CAPTIONS} (read per request: the public pages are dynamic, see MarketingSession) → explainerVideos → <video> (global)
// Related: components/marketing/HomeContent.tsx, .env.production.template, tasks/archive/guides/GD-5-explainer-videos.md
//          media/explainers/*/SPEC.md + compositions/captions.html (the source of TRANSCRIPTS; AUD-wcag-6)
// Tests: tests/api/explainer-videos.test.ts, tests/api/wcag-media-motion.test.ts

export interface ExplainerVideo {
  key: "CHILDREN" | "PARENTS";
  title: string;
  audience: string;
  url: string;
  poster?: string;
  captions?: string;
}

const VIDEOS = [
  { key: "CHILDREN", title: "Learning with AetherLearn", audience: "For children" },
  { key: "PARENTS", title: "Your child's tutoring, at a glance", audience: "For parents" },
] as const;

/** One moment of a film: when (seconds), what the picture shows, and the caption burned into it (if any). */
export interface TranscriptLine {
  at: number;
  shows: string;
  words?: string;
}

/**
 * The films have music and no speech; everything they say is in the picture. This is the extended text alternative
 * (WCAG 1.2.3 / 1.2.5), written from each film's SPEC.md and captions.html. Re-cut a film → update its lines here
 * (tests/api/wcag-media-motion.test.ts checks every caption is present).
 */
export const TRANSCRIPTS: Record<ExplainerVideo["key"], TranscriptLine[]> = {
  CHILDREN: [
    { at: 0.2, shows: "Mia's Home page. Pip, a small orange paper kite, drops onto the orange Start button and stomps on it.", words: "Hi Mia! Your lesson starts with Start." },
    { at: 3.9, shows: "The camera dives into the orange. A Quick Check opens: Question 1 of 4. Pip presses the teal Start button and the question appears: \"What is one quarter of 12?\"", words: "A Quick Check: one question at a time." },
    { at: 6.9, shows: "Mia types 6 and presses Check.", words: "Mia tries 6 and presses Check." },
    { at: 9.4, shows: "A panel says \"Not quite. Here is a hint. Halve it, then halve again.\" Pip jolts, then stops to think.", words: "Not quite. The hint: halve it, then halve again." },
    { at: 12.9, shows: "Twelve paper counters split in half, then in half again. The last 3 turn teal.", words: "Half of 12 is 6. Half of 6 is 3." },
    { at: 15.6, shows: "Mia types 3 and presses Check. A chime plays. The panel says \"Yes, that's it! Half of 12 is 6, and half of 6 is 3.\" Pip jumps.", words: "Yes, that's it! Wrong tries help you learn." },
    { at: 19.6, shows: "Question 2 of 4: \"What is one half of 34?\" The red Help button pulses.", words: "Stuck on the next one?" },
    { at: 22.8, shows: "Pip points at Help and taps it. The camera dives into the red.", words: "Tap the red Help button." },
    { at: 28.0, shows: "The Request Help page. Mia taps \"I'm stuck\", then \"I need help\".", words: "Tap a picture, then I need help." },
    { at: 31.4, shows: "The button changes to \"Your tutor knows. They are coming.\"", words: "Your tutor knows. They are coming." },
    { at: 34.6, shows: "A card slides in: \"Your tutor replied. Share 34 into 2 equal groups. Do the tens first! I'm coming over.\" from John Teacher. Pip nods.", words: "Your tutor can send you a reply, too." },
    { at: 39.6, shows: "Pip taps Stars. The camera dives into yellow.", words: "Next stop: your Stars page." },
    { at: 44.0, shows: "The My awards page scrolls down to Badges. Pip carries a badge in.", words: "Master a lesson, and a badge lands here." },
    { at: 49.2, shows: "Pip drops the badge. \"Never Give Up\" turns earned with a pop, the count reads \"3 of 5 earned\", and a few paper bits fall. The camera pushes in.", words: "Never Give Up: for a lesson that needed another go." },
    { at: 54.4, shows: "The camera eases back out.", words: "Every try counts. Keep going!" },
    { at: 58.6, shows: "A phone slides in with Mia's Home on it. The title \"Learning with AetherLearn\" prints, then \"Have a go. Help is one tap away.\" Pip lands on the phone and waves." },
  ],
  PARENTS: [
    { at: 0.3, shows: "An email from the centre with the subject \"Set your password for AetherLearn\". The link in it is picked out. Kestrel, a calm violet paper kite, glides beside it.", words: "Your centre emails you a link: Set your password for AetherLearn." },
    { at: 5.2, shows: "The page \"Welcome, Robert\". New password and Type it again fill in, and Set password is pressed.", words: "Choose a password, type it again, press Set password." },
    { at: 9.5, shows: "The sign-in page says \"Password set — sign in with your email and new password.\" The email and password fill in, and Sign In is pressed.", words: "Then sign in with your email and new password." },
    { at: 13.9, shows: "The parent Overview. A ring marks the children.", words: "The Overview: your children, at a glance." },
    { at: 17.8, shows: "The camera pushes in on How Jane is going: Year 4, beside Age-expected: Year 5.", words: "How Jane is going: her Year level, beside the age-expected one." },
    { at: 22.6, shows: "The page scrolls to the chart of Jane's level against the age-expected level, term by term.", words: "A chart shows her level against age-expected, term by term." },
    { at: 27.5, shows: "Back at the top, a ring marks the child's name at the top right.", words: "Two children? Switch with the name at the top right." },
    { at: 33.9, shows: "The Sessions page lists upcoming sessions, each with Absent or late?. One is pressed.", words: "Can't make a session? Press Absent or late?" },
    { at: 38.3, shows: "A dialog: \"Can't make it as planned?\" Rings mark Absent, then Will be late.", words: "Choose Absent or Will be late." },
    { at: 43.0, shows: "A ring marks the line saying the tutor is told and a catch-up will be ready.", words: "The tutor is told at once, and a catch-up is ready afterwards." },
    { at: 47.9, shows: "A past session's page. The bell rings. A ring marks What they worked on, and the page scrolls.", words: "After each session, its page shows what Jane worked on." },
    { at: 52.6, shows: "A ring marks Notes from the tutor.", words: "Plus Notes from the tutor." },
    { at: 56.6, shows: "A ring marks Ask about this session.", words: "A question? Press Ask about this session." },
    { at: 60.9, shows: "Year Levels & Progress: the English card, at Year 4.", words: "Year Levels & Progress: each subject, lesson by lesson." },
    { at: 66.0, shows: "Level changes: Moved up from Year 3 to Year 4, with the dates.", words: "Every move up, with its date and test score." },
    { at: 71.9, shows: "Payments: Outstanding, and Next payment due.", words: "Payments: what's outstanding, and when it's due." },
    { at: 76.6, shows: "The filters All, To pay and Paid, above the list of invoices.", words: "Filter by All, To pay or Paid." },
    { at: 81.5, shows: "A phone shows the parent Overview. The title \"Your child's tutoring, at a glance\" prints, then \"You always know what's happening.\" Pip flutters onto the phone and waves, and Kestrel waves too." },
  ],
};

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

/** Only https://, http:// or site-relative (/…) URLs; anything else counts as unset. */
const safe = (v: string | undefined): string | undefined => (v && /^(https?:\/\/|\/(?!\/))/.test(v) ? v : undefined);

export function explainerVideos(env: Record<string, string | undefined> = process.env): ExplainerVideo[] {
  return VIDEOS.flatMap((v) => {
    const url = safe(env[`EXPLAINER_${v.key}_URL`]);
    if (!url) return [];
    return [{ ...v, url, poster: safe(env[`EXPLAINER_${v.key}_POSTER`]), captions: safe(env[`EXPLAINER_${v.key}_CAPTIONS`]) }];
  });
}

export function ExplainerVideos({ videos }: { videos: ExplainerVideo[] }) {
  if (videos.length === 0) return null;
  return (
    <div className={`grid gap-8 ${videos.length > 1 ? "lg:grid-cols-2" : "max-w-[760px]"}`}>
      {videos.map((v) => (
        <div key={v.key} className="flex flex-col gap-3">
          <figure className="flex flex-col gap-3">
            <video controls preload="none" playsInline poster={v.poster} aria-label={v.title} className="aspect-video w-full rounded-card border border-line bg-ink dark:border-gray-700">
              <source src={v.url} type="video/mp4" />
              {v.captions && <track kind="captions" src={v.captions} srcLang="en" label="English" default />}
            </video>
            <figcaption className="flex flex-col">
              <span className="text-lg font-semibold text-ink dark:text-white">{v.title}</span>
              <span className="text-[14px] text-ink-2 dark:text-gray-300">{v.audience}</span>
            </figcaption>
          </figure>
          {/* After the figure: figcaption must stay its last child, and the transcript is not part of its name. */}
          <details className="text-[15px] text-ink-2 dark:text-gray-300">
            <summary className="cursor-pointer font-semibold text-ink underline underline-offset-4 dark:text-white">Read what the film shows</summary>
            <p className="mt-2">Music only, no speech. Words in the picture are in quotes after &ldquo;On screen&rdquo;.</p>
            <ol className="mt-2 flex flex-col gap-2">
              {TRANSCRIPTS[v.key].map((l) => (
                <li key={l.at}>
                  <span className="font-mono text-ink-2 dark:text-gray-300">{clock(l.at)}</span> {l.shows}
                  {l.words && <> On screen: &ldquo;{l.words}&rdquo;</>}
                </li>
              ))}
            </ol>
          </details>
        </div>
      ))}
    </div>
  );
}
