import { createFileRoute } from "@tanstack/react-router";
import { pageSeo } from "../lib/seo";
import { ArticleSkeleton } from "../components/skeletons/PageSkeletons";
import "../lib/i18n";
import { useTranslation } from "react-i18next";
import { InfoPageShell } from "../components/landing/InfoPageShell";
import { isAnalyticsConfigured } from "../lib/analytics";

const Privacy = (): React.ReactElement => {
  const { i18n } = useTranslation();
  const isNb = i18n.language?.startsWith("nb") ?? false;
  return (
    <InfoPageShell title={isNb ? "Personvern" : "Privacy"}>
      {isNb ? <NbContent /> : <EnContent />}
    </InfoPageShell>
  );
};

/* The analytics sections describe a cookie banner, a Reject button and a
 * "Cookie settings" link that exist only when VITE_GA_MEASUREMENT_ID is set —
 * the banner, the gate and the settings link all already render nothing without
 * it. A policy promising controls the visitor cannot find anywhere is worse
 * than not mentioning analytics at all, so the section follows the same switch.
 * Preview deployments built without the id are the realistic case. */
const EnAnalytics = (): React.ReactElement | null => {
  if (!isAnalyticsConfigured()) return null;
  return (
    <>
      <h2 className="font-display text-xl font-semibold mt-8">Analytics (Google Analytics)</h2>
      <p>
        We use Google Analytics to understand how Mapvald is used so we can improve it — for
        example, which pages are visited and roughly where visitors come from. This is for our own
        product insight only; we do not sell this data or use it for advertising. Google acts as our
        data processor and, in this role, may transfer data to the United States under the EU–US
        Data Privacy Framework. IP addresses are anonymised.
      </p>
      <p>
        Analytics is optional and off by default. It runs only after you tap <strong>Accept</strong>{" "}
        in the cookie banner — that consent is the legal basis under GDPR and the ePrivacy rules (in
        Norway, the Electronic Communications Act). You can withdraw consent at any time via{" "}
        <strong>Cookie settings</strong> in the footer or the app menu; we then stop the measurement
        and delete the Google Analytics cookies. If you tap Reject, no analytics cookie is ever set.
      </p>
    </>
  );
};

const NbAnalytics = (): React.ReactElement | null => {
  if (!isAnalyticsConfigured()) return null;
  return (
    <>
      <h2 className="font-display text-xl font-semibold mt-8">Analyse (Google Analytics)</h2>
      <p>
        Vi bruker Google Analytics for å forstå hvordan Mapvald brukes, slik at vi kan forbedre
        tjenesten — for eksempel hvilke sider som besøkes og omtrent hvor besøkende kommer fra.
        Dette er kun for vår egen produktinnsikt; vi selger ikke disse dataene og bruker dem ikke
        til reklame. Google er databehandler og kan i den rollen overføre data til USA under EU–US
        Data Privacy Framework. IP-adresser anonymiseres.
      </p>
      <p>
        Analyse er valgfritt og avslått som standard. Det kjører kun etter at du trykker{" "}
        <strong>Godta</strong> i samtykkebanneret — dette samtykket er det rettslige grunnlaget
        etter GDPR og ePrivacy-reglene (i Norge ekomloven). Du kan trekke tilbake samtykket når som
        helst via <strong>Innstillinger for informasjonskapsler</strong> i bunnteksten eller
        appmenyen; vi stopper da målingen og sletter Google Analytics-informasjonskapslene. Hvis du
        trykker Avslå, settes det aldri noen analyse-informasjonskapsel.
      </p>
    </>
  );
};

const EnContent = (): React.ReactElement => (
  <>
    <p className="text-sm text-muted-foreground">Last updated: 2 December 2026</p>
    <p>
      Mapvald is operated by Knoph Labs AS (org. no. 937 285 124), Norway. We are the data
      controller for any personal data processed through Mapvald.
    </p>
    <h2 className="font-display text-xl font-semibold mt-8">Map files stay on your device</h2>
    <p>
      Map PDFs you import are processed and stored locally in your browser (IndexedDB). They are
      never uploaded — Mapvald has no backend that could receive them. We cannot see your map
      content, file names, or geographic bounds.
    </p>
    <h2 className="font-display text-xl font-semibold mt-8">GPS location</h2>
    <p>
      If you grant location permission, your device's GPS coordinates are used only inside your
      browser to show your position on the map. We do not collect or transmit your location.
    </p>
    <h2 className="font-display text-xl font-semibold mt-8">No accounts</h2>
    <p>
      Mapvald has no user accounts, no sign-in and no payments. We hold no email address, password
      or billing information about you.
    </p>
    <EnAnalytics />
    <h2 className="font-display text-xl font-semibold mt-8">What we store on your device</h2>
    <p>
      {isAnalyticsConfigured()
        ? "Aside from the optional analytics cookies described above, Mapvald only stores what's needed to make the app work and to remember your preferences."
        : "Mapvald only stores what's needed to make the app work and to remember your preferences."}{" "}
      The items below are strictly necessary for the service and do not require consent under the
      ePrivacy rules (in Norway, the Electronic Communications Act).
    </p>
    <ul className="list-disc pl-5 space-y-1">
      <li>
        <strong>Language</strong> — a small cookie (<code>mapvald.locale</code>) remembers the
        language you picked.
      </li>
      <li>
        <strong>Layout</strong> — a cookie (<code>sidebar_state</code>) remembers whether the side
        panel is open.
      </li>
      <li>
        <strong>Your maps</strong> — imported maps are kept in your browser's storage (IndexedDB) so
        they're there next time.
      </li>
      <li>
        <strong>Offline use</strong> — a service worker caches the app so it can run without a
        connection.
      </li>
    </ul>
    <p>You can clear all of this at any time by clearing site data in your browser.</p>
    <h2 className="font-display text-xl font-semibold mt-8">Your rights</h2>
    <p>
      Under GDPR you have the right to access, correct, delete, or restrict processing of your
      personal data, and to lodge a complaint with the Norwegian Data Protection Authority
      (Datatilsynet). You can clear all locally stored maps by clearing site data in your browser.
    </p>
    <h2 className="font-display text-xl font-semibold mt-8">Contact</h2>
    <p>
      Knoph Labs AS —{" "}
      <a
        href="https://knophlabs.no"
        target="_blank"
        rel="noopener noreferrer"
        className="underline"
      >
        knophlabs.no
      </a>
      .
    </p>
  </>
);

const NbContent = (): React.ReactElement => (
  <>
    <p className="text-sm text-muted-foreground">Sist oppdatert: 2. desember 2026</p>
    <p>
      Mapvald drives av Knoph Labs AS (org.nr. 937 285 124), Norge. Vi er behandlingsansvarlig for
      personopplysninger som behandles gjennom Mapvald.
    </p>
    <h2 className="font-display text-xl font-semibold mt-8">Kartfilene blir på enheten din</h2>
    <p>
      Kart-PDF-er du importerer behandles og lagres lokalt i nettleseren din (IndexedDB). De lastes
      aldri opp — Mapvald har ingen server som kan ta imot dem. Vi har ikke tilgang til kartinnhold,
      filnavn eller geografiske grenser.
    </p>
    <h2 className="font-display text-xl font-semibold mt-8">GPS-posisjon</h2>
    <p>
      Hvis du gir tilgang til posisjon, brukes enhetens GPS-koordinater kun lokalt i nettleseren for
      å vise hvor du er på kartet. Vi samler ikke inn og overfører ikke posisjonen din.
    </p>
    <h2 className="font-display text-xl font-semibold mt-8">Ingen kontoer</h2>
    <p>
      Mapvald har ingen brukerkontoer, ingen innlogging og ingen betaling. Vi har ingen
      e-postadresse, passord eller betalingsinformasjon om deg.
    </p>
    <NbAnalytics />
    <h2 className="font-display text-xl font-semibold mt-8">Hva vi lagrer på enheten din</h2>
    <p>
      {isAnalyticsConfigured()
        ? "Bortsett fra de valgfrie analyse-informasjonskapslene beskrevet ovenfor, lagrer Mapvald kun det som trengs for at appen skal fungere og for å huske valgene dine."
        : "Mapvald lagrer kun det som trengs for at appen skal fungere og for å huske valgene dine."}{" "}
      Punktene under er strengt nødvendige for tjenesten og krever ikke samtykke etter ekomloven
      (ePrivacy-reglene).
    </p>
    <ul className="list-disc pl-5 space-y-1">
      <li>
        <strong>Språk</strong> — en liten informasjonskapsel (<code>mapvald.locale</code>) husker
        språket du valgte.
      </li>
      <li>
        <strong>Layout</strong> — en informasjonskapsel (<code>sidebar_state</code>) husker om
        sidepanelet er åpent.
      </li>
      <li>
        <strong>Kartene dine</strong> — importerte kart lagres i nettleserens lagring (IndexedDB)
        slik at de er der neste gang.
      </li>
      <li>
        <strong>Offline bruk</strong> — en service worker mellomlagrer appen slik at den fungerer
        uten nettforbindelse.
      </li>
    </ul>
    <p>Du kan slette alt dette når som helst ved å tømme nettstedsdata i nettleseren.</p>
    <h2 className="font-display text-xl font-semibold mt-8">Dine rettigheter</h2>
    <p>
      Etter GDPR har du rett til innsyn, retting, sletting og begrensning av behandlingen av
      personopplysningene dine, og til å klage til Datatilsynet. Du kan slette alle lokalt lagrede
      kart ved å tømme nettstedsdata i nettleseren.
    </p>
    <h2 className="font-display text-xl font-semibold mt-8">Kontakt</h2>
    <p>
      Knoph Labs AS —{" "}
      <a
        href="https://knophlabs.no"
        target="_blank"
        rel="noopener noreferrer"
        className="underline"
      >
        knophlabs.no
      </a>
      .
    </p>
  </>
);

export const Route = createFileRoute("/privacy")({
  head: () =>
    pageSeo({
      title: "Privacy Policy — Mapvald",
      description:
        "How Mapvald handles your data: maps stay on your device, analytics are opt-in, and there are no accounts.",
      path: "/privacy",
      ogTitle: "Privacy Policy",
    }),
  component: Privacy,
  pendingComponent: ArticleSkeleton,
});
