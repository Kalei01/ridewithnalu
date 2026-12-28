import { createContext } from "react";
import { Link } from "@tanstack/react-router";
import { ChevronDown } from "lucide-react";
import { GUIDES, TRIP_GUIDES } from "@/components/guides/guides";
import { LegalFooter } from "@/components/LegalFooter";
import { WhyNalu } from "@/components/WhyNalu";
import { FAQ, PLAN_AHEAD_LINKS } from "./HomeLanding";

/** True on a first visit, so the Browse screen (and only it) shows the About section. */
export const FirstVisitContext = createContext(false);

const SUMMARY =
  "flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 py-2 text-base font-semibold [&::-webkit-details-marker]:hidden";

/** The quiet bottom of the home page for a first visit (and search engines): what Nalu is. */
export function HomeAbout() {
  return (
    <section aria-labelledby="about-nalu" className="mt-10 border-t border-white/10 pt-6">
      <h2 id="about-nalu" className="text-lg font-bold">
        About Nalu
      </h2>
      <WhyNalu />
      <h3 className="mt-6 text-base font-bold text-muted-foreground">Questions</h3>
      <div className="mt-2 grid gap-2">
        {FAQ.map(([question, answer]) => (
          <details key={question} className="nh-details nh-card">
            <summary className={SUMMARY}>
              {question}
              <ChevronDown aria-hidden="true" className="nh-chevron size-4 shrink-0" />
            </summary>
            <p className="px-4 pb-4 text-base leading-7 text-muted-foreground">{answer}</p>
          </details>
        ))}
        <details className="nh-details nh-card">
          <summary className={SUMMARY}>
            Commute guides
            <ChevronDown aria-hidden="true" className="nh-chevron size-4 shrink-0" />
          </summary>
          <ul className="px-4 pb-3">
            {[
              ...TRIP_GUIDES.map((slug) => [
                GUIDES[slug].path,
                GUIDES[slug].name,
                GUIDES[slug].summary,
              ]),
              ...PLAN_AHEAD_LINKS,
            ].map(([to, title, body]) => (
              <li key={to}>
                <Link to={to!} className="block min-h-11 py-2">
                  <span className="block text-base font-semibold text-primary">{title}</span>
                  <span className="block text-sm leading-6 text-muted-foreground">{body}</span>
                </Link>
              </li>
            ))}
          </ul>
        </details>
      </div>
      <LegalFooter />
    </section>
  );
}
