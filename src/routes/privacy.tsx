import { createFileRoute } from "@tanstack/react-router";
import { LegalFooter } from "@/components/LegalFooter";
import { SITE_URL } from "@/lib/site";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy Policy | Nalu" },
      {
        name: "description",
        content: "Nalu's privacy policy explains what information may be used to provide the Oʻahu commute service and how it is handled.",
      },
      { name: "robots", content: "index,follow" },
    ],
    links: [{ rel: "canonical", href: SITE_URL + "/privacy" }],
  }),
  component: PrivacyPage,
});

function PrivacyPage() {
  return (
    <main className="min-h-[100dvh] bg-background text-foreground">
      <div className="mx-auto w-full max-w-3xl px-5 py-10 sm:px-8">
        <header>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">Nalu</p>
          <h1 className="mt-3 text-4xl font-black tracking-tight">Privacy Policy</h1>
          <p className="mt-3 text-sm text-muted-foreground">Last updated September 30, 2026</p>
        </header>

        <div className="mt-10 space-y-8 text-sm leading-7 text-muted-foreground">
          <section>
            <h2 className="text-lg font-bold text-foreground">What this policy covers</h2>
            <p className="mt-2">This policy describes how Nalu may handle information when you use the Nalu website and commute service.</p>
          </section>

          <section>
            <h2 className="text-lg font-bold text-foreground">Information you provide</h2>
            <p className="mt-2">Depending on how you use Nalu, you may provide account information, saved places such as Home and Work, trip details, feedback, and other information you choose to enter. Saved places stay on your phone unless you sign in; once you sign in, they sync to your account so they follow you to another phone.</p>
          </section>

          <section>
            <h2 className="text-lg font-bold text-foreground">Location and trip information</h2>
            <p className="mt-2">Nalu uses trip information you enter or request to provide commute planning, routing, traffic, transit, weather, and related features. If you use a feature that requires a location, that information may be processed by Nalu and by relevant service providers needed to return the requested result.</p>
          </section>

          <section>
            <h2 className="text-lg font-bold text-foreground">Time-to-leave alerts</h2>
            <p className="mt-2">If you turn on a time-to-leave alert, Nalu stores the two ends of that trip rounded to about one block, the arrival time and the days you picked, linked to your device&apos;s notification token, so it can check traffic and the timetable and notify you when to leave. Nothing is stored if you don&apos;t turn an alert on, and turning it off deletes it.</p>
          </section>

          <section>
            <h2 className="text-lg font-bold text-foreground">How information is used</h2>
            <p className="mt-2">Information may be used to provide and improve Nalu, maintain accounts and saved places, respond to feedback, protect the service, troubleshoot problems, and provide the commute features you request.</p>
          </section>

          <section>
            <h2 className="text-lg font-bold text-foreground">Navigation diagnostics</h2>
            <p className="mt-2">When trip diagnostics are enabled for navigation, Nalu may temporarily collect technical events such as reroutes, spoken-turn events, and errors to troubleshoot navigation behavior. Diagnostics are designed to exclude addresses and GPS coordinates and are automatically deleted after 48 hours. You can also delete your available trip diagnostics from the Privacy & data settings.</p>
          </section>

          <section>
            <h2 className="text-lg font-bold text-foreground">Anonymous usage counts</h2>
            <p className="mt-2">Nalu keeps simple daily totals so we can see where visitors drop off and fix it. Each phone adds one to a counter about once a day for each step: where the visit started (the introduction, a guide page or the app), a trip answer was requested, an answer appeared and whether that took under 5 seconds, 5 to 10 seconds or longer, Open in Maps was tapped, and Nalu was added to the Home Screen. The only extra detail stored with a count is the short tag from a shared link, if you came from one (for example &quot;west&quot;), or, when there is no tag, a broad channel for the website that sent you (such as &quot;google&quot;, &quot;chatgpt&quot; or &quot;site&quot;; no web address is kept). These counters hold no account, device ID, place, address, route or time of day, so they cannot be traced to you. Separately, Nalu notes once a day that a phone opened the app, using a random ID with no name or location, to count weekly users and how many come back within a week; those records are deleted after about four months. These counts work without your analytics choice, and they skip software such as search crawlers and test browsers.</p>
          </section>

          <section>
            <h2 className="text-lg font-bold text-foreground">Tell Nalu something</h2>
            <p className="mt-2">If you use &quot;Tell Nalu something&quot;, the note you type is stored as plain text with its category (wrong answer, idea or other) and the time. No account, device ID or contact details are collected, so please don&apos;t put your name or phone number in the note. If you tick &quot;Include this trip&quot;, the short trip line shown under the box is stored too; otherwise no trip is attached. Notes are read by the Nalu team, are never shown to other riders, and are deleted after about six months. Nalu limits how many notes one person can send.</p>
          </section>

          <section>
            <h2 className="text-lg font-bold text-foreground">Service providers</h2>
            <p className="mt-2">Nalu relies on third-party services for functions such as authentication, routing, geocoding, traffic, transit, weather, air quality, analytics when you consent, and diagnostics. Those providers may process information according to their own terms and privacy policies. Nalu only requests information reasonably needed for the related feature.</p>
          </section>

          <section>
            <h2 className="text-lg font-bold text-foreground">Storage and security</h2>
            <p className="mt-2">Nalu uses reasonable technical and organizational measures intended to protect information. No internet service can guarantee absolute security, and you should avoid entering information that you do not want processed by an online service.</p>
          </section>

          <section>
            <h2 className="text-lg font-bold text-foreground">Your choices</h2>
            <p className="mt-2">You can choose whether to use guest features or create an account. You can manage analytics consent, delete available trip diagnostics, manage information you save in Nalu, and request help with account or personal information through the available Nalu contact or feedback options.</p>
          </section>

          <section>
            <h2 className="text-lg font-bold text-foreground">Children</h2>
            <p className="mt-2">Nalu is a general-audience commute service and is not directed to children under 13. We do not knowingly seek personal information from children under 13.</p>
          </section>

          <section>
            <h2 className="text-lg font-bold text-foreground">Changes to this policy</h2>
            <p className="mt-2">We may update this policy as Nalu changes. The date above indicates when the current version was last updated.</p>
          </section>

          <section>
            <h2 className="text-lg font-bold text-foreground">Contact</h2>
            <p className="mt-2">For privacy questions or requests, use the available Nalu feedback or contact option in the service.</p>
          </section>
        </div>

        <LegalFooter />
      </div>
    </main>
  );
}
