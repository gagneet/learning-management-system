// @featuretrace:marketing-site — WEB-6: explainer video slots on the home page, shown only when their URLs are set.
// Layer: test
// Related: components/marketing/ExplainerVideos.tsx
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ExplainerVideos, explainerVideos } from "@/components/marketing/ExplainerVideos";

const html = (env: Record<string, string>) => renderToStaticMarkup(h(ExplainerVideos, { videos: explainerVideos(env) }));

describe("ExplainerVideos", () => {
  it("renders nothing when no URL is set", () => {
    expect(html({})).toBe("");
    expect(html({ EXPLAINER_PARENTS_POSTER: "/p.jpg" })).toBe("");
  });
  it("shows a set video with controls, no preload, its poster and title", () => {
    const out = html({ EXPLAINER_CHILDREN_URL: "https://cdn.example/kids.mp4", EXPLAINER_CHILDREN_POSTER: "https://cdn.example/kids.jpg" });
    expect(out).toContain("Learning with AetherLearn");
    expect(out).not.toContain("Your child&#x27;s tutoring, at a glance");
    expect(out).toMatch(/<video[^>]*controls/);
    expect(out).toMatch(/preload="none"/);
    expect(out).toContain('poster="https://cdn.example/kids.jpg"');
    expect(out).toContain('src="https://cdn.example/kids.mp4"');
    expect(out).not.toContain("<track");
  });
  it("adds an English captions track when its URL is set", () => {
    const out = html({ EXPLAINER_PARENTS_URL: "/v/parents.mp4", EXPLAINER_PARENTS_CAPTIONS: "/v/parents.vtt" });
    expect(out).toMatch(/<track kind="captions" src="\/v\/parents.vtt" srcLang="en" label="English"/i);
  });
  it("ignores a URL that is not http(s) or site-relative", () => {
    expect(html({ EXPLAINER_CHILDREN_URL: "javascript:alert(1)" })).toBe("");
  });
});
