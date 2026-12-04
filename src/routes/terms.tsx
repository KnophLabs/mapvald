import { createFileRoute } from "@tanstack/react-router";
import { pageSeo, SOURCE_URL } from "../lib/seo";
import { ArticleSkeleton } from "../components/skeletons/PageSkeletons";
import "../lib/i18n";
import { useTranslation } from "react-i18next";
import { InfoPageShell } from "../components/landing/InfoPageShell";

const Terms = (): React.ReactElement => {
  const { i18n } = useTranslation();
  const isNb = i18n.language?.startsWith("nb") ?? false;
  return (
    <InfoPageShell title={isNb ? "Vilkår for bruk" : "Terms of Service"}>
      {isNb ? <NbContent /> : <EnContent />}
    </InfoPageShell>
  );
};

const EnContent = (): React.ReactElement => (
  <>
    <p className="text-sm text-muted-foreground">Last updated: 2 December 2026</p>
    <p>
      These terms govern your use of the Mapvald web app hosted at mapvald.app by Knoph Labs AS
      (org. no. 937 285 124), Norway. By using it you agree to these terms.
    </p>
    <h2 className="font-display text-xl font-semibold mt-8">1. The service</h2>
    <p>
      Mapvald lets you overlay georeferenced PDF maps on a live base map in your browser. It is free
      to use, needs no account, and stores your maps only in your own browser.
    </p>
    <h2 className="font-display text-xl font-semibold mt-8">2. Open source</h2>
    <p>
      Mapvald's source code is published under the MIT License at{" "}
      <a className="underline" href={SOURCE_URL} target="_blank" rel="noopener noreferrer">
        github.com/KnophLabs/mapvald
      </a>
      . The licence governs your use of the code; these terms govern your use of the hosted app.
    </p>
    <h2 className="font-display text-xl font-semibold mt-8">3. Your content</h2>
    <p>
      You are responsible for the map files you import and for having the right to use them. Mapvald
      does not claim any rights to your files. They are processed and stored locally on your device
      and are never uploaded to us.
    </p>
    <h2 className="font-display text-xl font-semibold mt-8">4. Acceptable use</h2>
    <p>
      Do not use Mapvald to break the law, infringe third-party rights, or attempt to disrupt the
      service. Maps and GPS positioning are tools, not substitutes for proper navigation training
      and judgement.
    </p>
    <h2 className="font-display text-xl font-semibold mt-8">5. No warranty</h2>
    <p>
      Mapvald is provided "as is", without warranties of any kind. Positioning accuracy depends on
      your device and on the georeferencing of your map files. Do not rely on Mapvald as the sole
      means of navigation in situations where errors could cause harm. Nothing in this section
      limits your mandatory rights as a consumer under Norwegian law.
    </p>
    <h2 className="font-display text-xl font-semibold mt-8">6. Limitation of liability</h2>
    <p>
      To the maximum extent permitted by law, Knoph Labs AS is not liable for any indirect,
      incidental, or consequential damages arising from your use of Mapvald. This limitation does
      not affect your mandatory rights as a consumer under Norwegian law.
    </p>
    <h2 className="font-display text-xl font-semibold mt-8">7. Availability and changes</h2>
    <p>
      We may change, suspend or stop hosting Mapvald at any time. Because your maps live in your own
      browser, and the code is open source, you can keep running it yourself. We may also update
      these terms; continued use after changes means you accept the updated terms.
    </p>
    <h2 className="font-display text-xl font-semibold mt-8">8. Contact</h2>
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
      Disse vilkårene regulerer bruken av Mapvald-nettappen på mapvald.app, driftet av Knoph Labs AS
      (org.nr. 937 285 124), Norge. Ved å bruke den godtar du disse vilkårene.
    </p>
    <h2 className="font-display text-xl font-semibold mt-8">1. Tjenesten</h2>
    <p>
      Mapvald lar deg legge georefererte PDF-kart oppå et live bunnkart i nettleseren din. Den er
      gratis, krever ingen konto, og lagrer kartene dine kun i din egen nettleser.
    </p>
    <h2 className="font-display text-xl font-semibold mt-8">2. Åpen kildekode</h2>
    <p>
      Kildekoden til Mapvald er publisert under MIT-lisensen på{" "}
      <a className="underline" href={SOURCE_URL} target="_blank" rel="noopener noreferrer">
        github.com/KnophLabs/mapvald
      </a>
      . Lisensen regulerer bruken av koden; disse vilkårene regulerer bruken av den driftede appen.
    </p>
    <h2 className="font-display text-xl font-semibold mt-8">3. Ditt innhold</h2>
    <p>
      Du er ansvarlig for kartene du importerer, og for å ha rett til å bruke dem. Mapvald krever
      ingen rettigheter til filene dine. De behandles og lagres lokalt på enheten din og lastes
      aldri opp til oss.
    </p>
    <h2 className="font-display text-xl font-semibold mt-8">4. Akseptabel bruk</h2>
    <p>
      Ikke bruk Mapvald til å bryte loven, krenke tredjeparts rettigheter eller forsøke å forstyrre
      tjenesten. Kart og GPS-posisjonering er hjelpemidler, ikke erstatning for ordentlig
      navigasjonstrening og vurdering.
    </p>
    <h2 className="font-display text-xl font-semibold mt-8">5. Ingen garanti</h2>
    <p>
      Mapvald leveres «som det er», uten noen form for garantier. Posisjonsnøyaktighet avhenger av
      enheten din og av georeferansen i kartfilene. Ikke stol på Mapvald som eneste
      navigasjonsmiddel i situasjoner der feil kan forårsake skade. Ingenting i denne delen
      begrenser dine ufravikelige rettigheter som forbruker etter norsk rett.
    </p>
    <h2 className="font-display text-xl font-semibold mt-8">6. Ansvarsbegrensning</h2>
    <p>
      Så langt loven tillater, er Knoph Labs AS ikke ansvarlig for indirekte, tilfeldige eller
      følgeskader som følge av bruk av Mapvald. Denne begrensningen påvirker ikke dine ufravikelige
      rettigheter som forbruker etter norsk rett.
    </p>
    <h2 className="font-display text-xl font-semibold mt-8">7. Tilgjengelighet og endringer</h2>
    <p>
      Vi kan endre, stanse eller slutte å drifte Mapvald når som helst. Siden kartene dine ligger i
      din egen nettleser, og koden er åpen, kan du fortsette å kjøre den selv. Vi kan også oppdatere
      disse vilkårene; fortsatt bruk etter endringer innebærer at du godtar de oppdaterte vilkårene.
    </p>
    <h2 className="font-display text-xl font-semibold mt-8">8. Kontakt</h2>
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

export const Route = createFileRoute("/terms")({
  head: () =>
    pageSeo({
      title: "Terms of Service — Mapvald",
      description:
        "Terms of Service for Mapvald, the georeferenced PDF map viewer by Knoph Labs AS.",
      path: "/terms",
      ogTitle: "Terms of Service",
    }),
  component: Terms,
  pendingComponent: ArticleSkeleton,
});
