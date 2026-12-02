import i18next, { type i18n as I18nInstance } from "i18next";
import { initReactI18next } from "react-i18next";
import { createIsomorphicFn } from "@tanstack/react-start";
import { getCookie, getRequestHeader } from "@tanstack/react-start/server";

import { matchAcceptLanguage } from "./acceptLanguage";

import en from "../locales/en.json";
import nb from "../locales/nb.json";

export const LOCALE_COOKIE = "mapvald.locale";

export enum SupportedLocale {
  En = "en",
  Nb = "nb",
}

/* A single "translation" namespace per language — all copy lives in one file,
 * so every component can use a bare useTranslation() / t("key"). */
const resources = {
  en: { translation: en },
  nb: { translation: nb },
};

/* Derived from the enum rather than listing its members. Spelled out, this was
 * a place to forget: adding a locale and missing this line would silently
 * reject a perfectly valid stored cookie and fall back to detection. */
const SUPPORTED_LOCALES: ReadonlySet<string> = new Set(Object.values(SupportedLocale));

const isSupported = (value: string | undefined): value is SupportedLocale =>
  value !== undefined && SUPPORTED_LOCALES.has(value);

/* Which language tags map onto which shipped locale.
 *
 * Keyed by primary subtag. Every Norwegian variant lands on Bokmål: a Nynorsk
 * or generic-"no" speaker is far better served by it than by English, and we
 * only ship the one.
 *
 * This table is the whole of Mapvald's tag-to-locale knowledge. Adding a locale
 * also needs a SupportedLocale member, a translation file and a `resources`
 * entry — see wiki/Internationalization.md — but the header parsing in
 * lib/acceptLanguage.ts needs no changes at all. */
const LOCALE_BY_SUBTAG: Readonly<Record<string, SupportedLocale>> = {
  nb: SupportedLocale.Nb,
  nn: SupportedLocale.Nb,
  no: SupportedLocale.Nb,
  en: SupportedLocale.En,
};

/* Resolve one language range. Exact tag first so a future locale can be
 * region-specific (pt-br distinct from pt-pt) without changing this shape;
 * primary subtag otherwise, so nb-NO reaches Bokmål. */
const resolveRange = (tag: string, primary: string): SupportedLocale | undefined =>
  LOCALE_BY_SUBTAG[tag] ?? LOCALE_BY_SUBTAG[primary];

/* Map a language tag, or a full Accept-Language list, to a shipped locale.
 *
 * The parsing — quality values, ordering, wildcards, malformed input — belongs
 * to lib/acceptLanguage.ts. All that is decided here is which of the client's
 * preferences we can actually serve, and what to do when we can serve none of
 * them.
 *
 * English is both the wildcard answer and the fallback: it is the locale most
 * likely to be readable by someone whose own language we do not ship. */
export const detectLocale = (tag: string | null | undefined): SupportedLocale =>
  matchAcceptLanguage(tag, resolveRange, SupportedLocale.En) ?? SupportedLocale.En;

/* The name goes into a RegExp, and LOCALE_COOKIE contains a dot — unescaped it
 * is a wildcard, so `mapvald.locale` would also match a `mapvaldXlocale` cookie
 * and hand back someone else's value. */
const escapeForRegExp = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const readCookie = (cookieString: string, name: string): string | undefined =>
  cookieString.match(new RegExp(`(?:^|;\\s*)${escapeForRegExp(name)}=([^;]+)`))?.[1];

/* Resolve the viewer's locale. An explicit cookie choice wins on both sides.
 * Failing that the server negotiates from Accept-Language — and the client
 * adopts that decision rather than forming its own.
 *
 * The client deliberately does NOT re-detect from navigator.language.
 * Accept-Language and navigator.language are separate browser settings that can
 * disagree: privacy tooling normalises the header, and a cached SSR response
 * can carry a locale negotiated for someone else. When they disagree, a client
 * that re-detects renders different text than the server did, so React throws
 * the whole SSR tree away and rebuilds it — the page flashes the wrong language
 * and every control is dead for the duration, dropping taps that land in the
 * gap. Trusting the server costs such a viewer a language they'd have had to
 * re-pick anyway; the switcher writes a cookie, which then wins on both sides. */
export const resolveLocale = createIsomorphicFn()
  .server((): SupportedLocale => {
    const cookie = getCookie(LOCALE_COOKIE);
    if (isSupported(cookie)) return cookie;
    return detectLocale(getRequestHeader("accept-language") ?? null);
  })
  .client((): SupportedLocale => {
    const cookie = readCookie(document.cookie, LOCALE_COOKIE);
    if (isSupported(cookie)) return cookie;
    /* What the server committed to, serialised into <html lang> by __root. */
    const rendered = document.documentElement.lang;
    if (isSupported(rendered)) return rendered;
    /* No server-rendered lang to follow (a client-only render), so detect. */
    return detectLocale(navigator.language);
  });

/* Build a fully-initialised i18n instance for a locale. initImmediate:false makes
 * init synchronous (all resources are bundled), so it's renderable immediately —
 * the server creates one per request; the client creates one for the session. */
export const createI18nInstance = (locale: SupportedLocale): I18nInstance => {
  const instance = i18next.createInstance();
  /* Declared as a const (not an inline literal) so `initImmediate` — a real
   * i18next runtime option missing from this version's types — doesn't trip the
   * excess-property check. initImmediate:false makes init fully synchronous. */
  const options = {
    resources,
    lng: locale,
    fallbackLng: SupportedLocale.En,
    supportedLngs: [SupportedLocale.En, SupportedLocale.Nb],
    ns: ["translation"],
    defaultNS: "translation",
    interpolation: { escapeValue: false },
    react: { useSuspense: false },
    initImmediate: false,
  };
  void instance.use(initReactI18next).init(options);
  return instance;
};

/* The client's single instance, created once in the resolved locale. (On the
 * server, getRouter creates a fresh instance per request instead.) */
export const clientI18n: I18nInstance =
  typeof document !== "undefined"
    ? createI18nInstance(resolveLocale())
    : createI18nInstance(SupportedLocale.En);

/* Persist an explicit language choice in a cookie (so the next SSR renders it)
 * and apply it live to the client instance. */
export const setLocale = (locale: SupportedLocale): Promise<unknown> => {
  if (typeof document !== "undefined") {
    document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;
  }
  return clientI18n.changeLanguage(locale);
};

export const getActiveLocale = (): SupportedLocale =>
  clientI18n.language === SupportedLocale.Nb ? SupportedLocale.Nb : SupportedLocale.En;
