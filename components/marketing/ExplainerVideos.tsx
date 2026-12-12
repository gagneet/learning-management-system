// @featuretrace:marketing-site — WEB-6: the two GD-5 explainer videos on the home page; each appears only when its MP4 URL is set.
// Layer: frontend
// Data flow: EXPLAINER_{CHILDREN,PARENTS}_{URL,POSTER,CAPTIONS} (read per request: the public pages are dynamic, see MarketingSession) → explainerVideos → <video> (global)
// Related: components/marketing/HomeContent.tsx, .env.production.template, tasks/guides/GD-5-explainer-videos.md
// Tests: tests/api/explainer-videos.test.ts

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
        <figure key={v.key} className="flex flex-col gap-3">
          <video controls preload="none" playsInline poster={v.poster} aria-label={v.title} className="aspect-video w-full rounded-card border border-line bg-ink dark:border-gray-700">
            <source src={v.url} type="video/mp4" />
            {v.captions && <track kind="captions" src={v.captions} srcLang="en" label="English" default />}
          </video>
          <figcaption className="flex flex-col">
            <span className="text-lg font-semibold text-ink dark:text-white">{v.title}</span>
            <span className="text-[14px] text-ink-2 dark:text-gray-300">{v.audience}</span>
          </figcaption>
        </figure>
      ))}
    </div>
  );
}
