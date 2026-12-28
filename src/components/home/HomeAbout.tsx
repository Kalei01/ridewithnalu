import { Link } from "@tanstack/react-router";
import { ChevronDown } from "lucide-react";
import { GUIDES, TRIP_GUIDES } from "@/components/guides/guides";
import { LegalFooter } from "@/components/LegalFooter";
import { WhyNalu } from "@/components/WhyNalu";
import { FAQ } from "./HomeLanding";

const SUMMARY =
  "flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 py-2 text-base font-semibold [&::-webkit-details-marker]:hidden";

/** The quiet bottom of the new home page: what Nalu is, folded until tapped. */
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
            {TRIP_GUIDES.map((slug) => (
              <li key={slug}>
                <Link
                  to={GUIDES[slug].path}
                  className="flex min-h-11 items-center text-base font-semibold text-primary"
                >
                  {GUIDES[slug].name}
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
