import { type ReactElement, type ReactNode } from "react";

interface TraySectionProps {
  /* The eyebrow above the group — "Account", "Preferences", "About". */
  title: string;
  children: ReactNode;
}

/* A titled group in the menu tray, separated by a hairline.
 *
 * The eyebrow is the landing hero's treatment verbatim: primary, 12px, medium,
 * uppercase, 0.18em tracking. Borrowing it is what makes the tray read as the
 * same product rather than a system menu bolted on. No icon beside it — the hero
 * pairs one compass with one eyebrow, and repeated per section the glyph
 * collided with the row icon directly beneath. The tracking alone carries it,
 * which is what the treatment is for. */
export const TraySection = ({ title, children }: TraySectionProps): ReactElement => (
  <div className="mt-5 border-t border-border pt-5">
    <p className="mb-2 px-3 text-xs font-medium tracking-[0.18em] text-primary uppercase">
      {title}
    </p>
    {children}
  </div>
);
