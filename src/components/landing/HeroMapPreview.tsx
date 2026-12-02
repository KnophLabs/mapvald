import { type ReactElement } from "react";
import { FileText, Navigation } from "lucide-react";

/* Decorative hero visual: a framed georeferenced-map preview that mirrors what
 * Mapvald actually does — contour lines (the GeoPDF), a planned route, and a
 * live GPS position. Purely presentational, hidden from assistive tech. */
export const HeroMapPreview = (): ReactElement => {
  return (
    <div id="HeroMapPreview" className="relative mx-auto w-full max-w-md" aria-hidden="true">
      {/* Soft cast shadow / glow behind the card */}
      <div className="absolute -inset-6 -z-10 rounded-[2rem] bg-primary/10 blur-2xl" />

      <div className="mapvald-float rotate-[1.5deg]">
        <div className="relative aspect-[4/5] overflow-hidden rounded-3xl border border-border bg-card shadow-2xl">
          {/* Contour topography drawn as nested organic rings */}
          <svg
            viewBox="0 0 320 400"
            className="absolute inset-0 h-full w-full"
            preserveAspectRatio="xMidYMid slice"
          >
            <g fill="none" stroke="var(--color-primary)">
              <path
                d="M30 150 C 70 70, 250 60, 300 140 S 250 290, 165 285 S -10 240, 30 150 Z"
                strokeOpacity="0.10"
                strokeWidth="2"
              />
              <path
                d="M58 158 C 95 95, 235 92, 272 152 S 232 262, 165 258 S 24 214, 58 158 Z"
                strokeOpacity="0.16"
                strokeWidth="2"
              />
              <path
                d="M86 166 C 118 120, 214 120, 244 164 S 214 234, 165 232 S 58 188, 86 166 Z"
                strokeOpacity="0.22"
                strokeWidth="2"
              />
              <path
                d="M114 176 C 138 146, 192 146, 214 176 S 192 212, 165 210 S 96 198, 114 176 Z"
                strokeOpacity="0.30"
                strokeWidth="2"
              />
              <path d="M300 330 C 250 300, 230 360, 180 350" strokeOpacity="0.10" strokeWidth="2" />
              <path d="M20 320 C 70 300, 90 350, 150 344" strokeOpacity="0.10" strokeWidth="2" />
            </g>

            {/* Planned route */}
            <path
              d="M70 348 C 108 318, 116 250, 158 232 S 222 196, 246 132"
              fill="none"
              stroke="var(--color-accent)"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeDasharray="1 11"
            />
            <circle cx="70" cy="348" r="5.5" fill="var(--color-accent)" />
            <circle cx="158" cy="232" r="4.5" fill="var(--color-accent)" />
          </svg>

          {/* Live GPS position (reuses the pulsing dot from styles.css) */}
          <div className="absolute left-[72%] top-[30%] -translate-x-1/2 -translate-y-1/2">
            <div className="mapvald-gps-dot" />
          </div>

          {/* GeoPDF overlay badge */}
          <div className="absolute left-4 top-4 flex items-center gap-2 rounded-full border border-border bg-background/85 px-3 py-1.5 text-xs font-medium text-foreground shadow-sm backdrop-blur">
            <FileText className="h-3.5 w-3.5 text-primary" />
            Kartverket.pdf
          </div>

          {/* Coordinate readout chip */}
          <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between rounded-xl border border-border bg-background/85 px-3 py-2 text-xs shadow-sm backdrop-blur">
            <span className="flex items-center gap-1.5 font-medium text-primary">
              <Navigation className="h-3.5 w-3.5" />
              Live GPS
            </span>
            <span className="font-mono tabular-nums text-muted-foreground">N 60.39° · E 5.32°</span>
          </div>
        </div>
      </div>
    </div>
  );
};
