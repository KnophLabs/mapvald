import { createFileRoute } from "@tanstack/react-router";
import { pageSeo, SOURCE_URL } from "../lib/seo";
import { ArticleSkeleton } from "../components/skeletons/PageSkeletons";
import "../lib/i18n";
import { useTranslation } from "react-i18next";
import { InfoPageShell } from "../components/landing/InfoPageShell";

const HowItWorks = (): React.ReactElement => {
  const { i18n } = useTranslation();
  /* SSR renders the viewer's locale (cookie / Accept-Language), so this branch is
     consistent across server + client — no hydration gate needed. */
  const isNb = i18n.language?.startsWith("nb") ?? false;
  return (
    <InfoPageShell title={isNb ? "Slik fungerer det" : "How it works"}>
      {isNb ? <NbContent /> : <EnContent />}
    </InfoPageShell>
  );
};

const EnContent = (): React.ReactElement => (
  <>
    <p>
      Mapvald runs entirely in your browser. When you open a map, nothing is uploaded to a server —
      your files stay on your device.
    </p>
    <h2 className="font-display text-xl font-semibold mt-8">1. You pick a GeoPDF or GPX track</h2>
    <p>
      A GeoPDF is a normal PDF with embedded geographic coordinates. A GPX file is a track or route
      — a list of latitude/longitude points exported by most trail sites and GPS apps. Either way,
      Mapvald reads the coordinates to know exactly where in the world the map belongs.
    </p>
    <h2 className="font-display text-xl font-semibold mt-8">2. The map is rendered locally</h2>
    <p>
      For a GeoPDF, the first page is rendered to a high-resolution image inside your browser. For a
      GPX track, the route is drawn as a transparent overlay and we snapshot it over the base map
      for the thumbnail. We also generate a small thumbnail for the map library. The original file
      is not kept — only the rendered image, the thumbnail, and the geographic bounds.
    </p>
    <h2 className="font-display text-xl font-semibold mt-8">3. It is stored in your browser</h2>
    <p>
      Maps are saved to your browser's local database (IndexedDB) using a small library called{" "}
      <code>idb-keyval</code>. Each map keeps its image, thumbnail, geographic bounds, name, file
      size, and the date you added it.
    </p>
    <h2 className="font-display text-xl font-semibold mt-8">4. It loads instantly, even offline</h2>
    <p>
      When you open a map again, Mapvald reads it back from local storage and hands it to Leaflet to
      overlay on the live base map. Because everything lives on your device, it works without
      internet access once cached.
    </p>
    <h2 className="font-display text-xl font-semibold mt-8">What this means for you</h2>
    <ul className="list-disc pl-6 space-y-2">
      <li>Your maps, and the PDFs they came from, never leave your device.</li>
      <li>There is no account and no cloud backup — clearing browser data removes your maps.</li>
      <li>Each device keeps its own library; add the same PDF on every device you use.</li>
      <li>No tracking of map content for advertising, ever.</li>
      <li>
        Mapvald is open source — you can read exactly how it works on{" "}
        <a className="underline" href={SOURCE_URL} target="_blank" rel="noreferrer">
          GitHub
        </a>
        .
      </li>
    </ul>
  </>
);

const NbContent = (): React.ReactElement => (
  <>
    <p>
      Mapvald kjører helt og holdent i nettleseren din. Når du åpner et kart, lastes ingenting opp
      til en server — filene blir på enheten din.
    </p>
    <h2 className="font-display text-xl font-semibold mt-8">
      1. Du velger en GeoPDF eller GPX-spor
    </h2>
    <p>
      En GeoPDF er en vanlig PDF med innebygde geografiske koordinater. En GPX-fil er et spor eller
      en rute — en liste med breddegrad/lengdegrad-punkter som de fleste turnettsteder og GPS-apper
      eksporterer. Uansett leser Mapvald koordinatene for å vite nøyaktig hvor i verden kartet hører
      hjemme.
    </p>
    <h2 className="font-display text-xl font-semibold mt-8">2. Kartet gjengis lokalt</h2>
    <p>
      For en GeoPDF gjengis første side til et bilde i høy oppløsning i nettleseren din. For et
      GPX-spor tegnes ruten som et gjennomsiktig overlegg, og vi tar et øyeblikksbilde av det oppå
      bunnkartet til miniatyren. Vi lager også en liten miniatyrversjon. Selve filen lagres ikke —
      bare bildet, miniatyren og de geografiske grensene.
    </p>
    <h2 className="font-display text-xl font-semibold mt-8">3. Det lagres i nettleseren din</h2>
    <p>
      Kart lagres i nettleserens lokale database (IndexedDB) via et lite bibliotek som heter{" "}
      <code>idb-keyval</code>. Hvert kart inneholder bilde, miniatyr, geografiske grenser, navn,
      filstørrelse og dato.
    </p>
    <h2 className="font-display text-xl font-semibold mt-8">4. Det åpnes raskt, også offline</h2>
    <p>
      Når du åpner et kart igjen, leser Mapvald det fra lokal lagring og gir det til Leaflet for å
      vises oppå bunnkartet. Siden alt ligger lokalt, fungerer det uten internett når det først er
      bufret.
    </p>
    <h2 className="font-display text-xl font-semibold mt-8">Hva dette betyr for deg</h2>
    <ul className="list-disc pl-6 space-y-2">
      <li>Kartene dine, og PDF-ene de kom fra, forlater aldri enheten din.</li>
      <li>
        Det finnes ingen konto og ingen skylagring — sletter du nettleserdata, forsvinner kartene.
      </li>
      <li>Hver enhet har sitt eget bibliotek; legg til samme PDF på hver enhet du bruker.</li>
      <li>Innholdet i kartene spores aldri for reklame.</li>
      <li>
        Mapvald er åpen kildekode — du kan lese nøyaktig hvordan den virker på{" "}
        <a className="underline" href={SOURCE_URL} target="_blank" rel="noreferrer">
          GitHub
        </a>
        .
      </li>
    </ul>
  </>
);

export const Route = createFileRoute("/how-it-works")({
  head: () =>
    pageSeo({
      title: "How Mapvald works — Local-first GeoPDF & GPX maps",
      description:
        "How Mapvald renders, stores and displays your GeoPDFs and GPX tracks entirely in the browser, with no upload to a server.",
      path: "/how-it-works",
      ogTitle: "How Mapvald works",
    }),
  component: HowItWorks,
  pendingComponent: ArticleSkeleton,
});
