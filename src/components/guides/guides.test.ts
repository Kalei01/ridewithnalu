import { describe, expect, it } from "vitest";
import { GUIDES, GUIDES_HUB, GUIDE_ORDER, SKYLINE_FACTS_CHECKED, SKYLINE_FACTS_ISO } from "./guides";
import { guideHead } from "./guide-head";

const pages = [GUIDES_HUB, ...Object.values(GUIDES)];

describe("guide metadata", () => {
  it.each(pages.map((page) => [page.path, page] as const))("%s has a title under 60 characters", (_path, page) => {
    expect(page.seoTitle.length).toBeLessThan(60);
  });

  it.each(pages.map((page) => [page.path, page] as const))("%s has a 140 to 160 character description", (_path, page) => {
    expect(page.description.length).toBeGreaterThanOrEqual(140);
    expect(page.description.length).toBeLessThanOrEqual(160);
  });

  it("titles, descriptions and paths are unique", () => {
    for (const key of ["seoTitle", "description", "path"] as const) {
      const values = pages.map((page) => page[key]);
      expect(new Set(values).size).toBe(values.length);
    }
  });

  it("the hub lists every guide once", () => {
    expect([...GUIDE_ORDER].sort()).toEqual(Object.keys(GUIDES).sort());
  });

  it("uses correct Hawaiian spelling for place names", () => {
    const text = pages.map((page) => `${page.seoTitle} ${page.description} ${page.name}`).join(" ");
    expect(text).not.toMatch(/\bOahu\b|(?<!ʻ)\bEwa\b|\bManoa\b|\bWaikiki\b/);
  });
});

describe("guideHead", () => {
  const head = guideHead({
    ...GUIDES.skyline,
    faqs: [{ q: "Question?", a: "Answer." }],
    howTo: { name: "Steps", steps: ["One", "Two"] },
  });

  it("sets canonical, Open Graph image and URL", () => {
    expect(head.links).toContainEqual({ rel: "canonical", href: expect.stringMatching(/\/guides\/skyline-rail-guide$/) });
    const og = Object.fromEntries(
      head.meta.flatMap((m) => ("property" in m && m.property ? [[m.property, m.content]] : [])),
    );
    expect(og["og:image"]).toMatch(/\/social-card\.png$/);
    expect(og["og:url"]).toMatch(/\/guides\/skyline-rail-guide$/);
    expect(og["og:title"]).toBe(GUIDES.skyline.seoTitle);
  });

  it("emits WebPage with breadcrumbs, FAQPage and HowTo JSON-LD", () => {
    const json = JSON.parse(head.scripts[0]!.children) as { "@graph": Array<Record<string, unknown>> };
    const types = json["@graph"].map((node) => node["@type"]);
    expect(types).toEqual(["WebPage", "FAQPage", "HowTo"]);
    const page = json["@graph"][0] as { breadcrumb: { itemListElement: unknown[] } };
    expect(page.breadcrumb.itemListElement).toHaveLength(3);
  });
});

describe("Skyline facts do not rot silently", () => {
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  it("were checked within the last 100 days", () => {
    const checked = Date.parse(`${SKYLINE_FACTS_ISO}T00:00:00Z`);
    expect(Number.isNaN(checked)).toBe(false);
    const ageDays = (Date.now() - checked) / 86_400_000;
    // Fails when stale: re-check the Skyline guides against the TheBus timetable, then bump
    // SKYLINE_FACTS_CHECKED and SKYLINE_FACTS_ISO together.
    expect(ageDays).toBeLessThan(100);
  });

  it("name a timetable end date that has not passed", () => {
    const m = /valid through ([A-Z][a-z]{2}) (\d{1,2}), (\d{4})/.exec(SKYLINE_FACTS_CHECKED);
    expect(m, "SKYLINE_FACTS_CHECKED should say 'valid through Mon D, YYYY'").not.toBeNull();
    const end = Date.UTC(Number(m![3]), MONTHS.indexOf(m![1]!), Number(m![2]), 23, 59, 59);
    expect(end).toBeGreaterThan(Date.now());
  });
});
