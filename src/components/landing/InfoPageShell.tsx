import { Link } from "@tanstack/react-router";
import { SiteFooter } from "./SiteFooter";
import logoUrl from "../../assets/mapvald-logo.svg";

type InfoPageShellProps = {
  title: string;
  children: React.ReactNode;
};

export const InfoPageShell = ({ title, children }: InfoPageShellProps): React.ReactElement => {
  return (
    <div className="min-h-screen bg-background">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4 sm:px-6 sm:py-5">
        <Link to="/" className="flex items-center gap-2 min-w-0">
          <img
            src={logoUrl}
            alt="Mapvald"
            width={36}
            height={36}
            className="h-8 w-8 sm:h-9 sm:w-9 rounded-md border border-border"
          />
          <span className="font-display text-lg font-semibold tracking-tight sm:text-xl">
            Mapvald
          </span>
        </Link>
      </header>
      <main className="mx-auto max-w-3xl px-5 py-10 sm:px-6 sm:py-16">
        <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl mb-8">
          {title}
        </h1>
        <article className="prose prose-neutral dark:prose-invert max-w-none space-y-5 text-foreground/90 leading-relaxed">
          {children}
        </article>
      </main>
      <SiteFooter />
    </div>
  );
};
