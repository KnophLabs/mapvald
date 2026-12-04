/* Google Analytics (GA4 / gtag.js) loader, gated on consent.
 *
 * IMPORTANT: importing this module has no DOM, cookie or network side effects.
 * Import time only reads the Measurement ID and initialises module state; the
 * script is injected and the first hit is sent ONLY when loadAnalytics() is
 * called, which the consent gate does exclusively after the visitor opts in.
 * That is what keeps us on the right side of the ePrivacy/cookie rules — GA
 * sets no cookie and sends no data until then. Keep it that way: any new
 * top-level statement here must stay side-effect-free. Withdrawing consent
 * calls disableAnalytics(), which stops further hits, clears GA's cookies and
 * takes the tag back off the page.
 *
 * The Measurement ID comes from VITE_GA_MEASUREMENT_ID (build-time). When it's
 * unset the whole analytics + consent surface is inert — isAnalyticsConfigured()
 * returns false and the banner/gate/settings button render nothing. */

/* Trimmed so an empty or whitespace-only env value counts as "not configured". */
const rawId = import.meta.env.VITE_GA_MEASUREMENT_ID;
const MEASUREMENT_ID = typeof rawId === "string" ? rawId.trim() : "";

export const getMeasurementId = (): string => MEASUREMENT_ID;

export const isAnalyticsConfigured = (): boolean => MEASUREMENT_ID.length > 0;

/* The handle teardown removes the <script> by. The element used to be created
 * without an id, which is precisely why disableAnalytics() could not take it
 * off the page. */
const SCRIPT_ID = "mapvald-gtag";

/* True once gtag.js has been injected in this page session. Deliberately stays
 * true across a withdrawal — see disableAnalytics(). */
let scriptInjected = false;

/* DO NOT convert this to an arrow function, and do not "modernise" it to push a
 * rest-parameter array. gtag.js scans dataLayer and only treats an entry as a
 * command when it is a real `arguments` object; a plain Array is read as an
 * ordinary data-layer push and ignored. Getting this wrong is silent — gtag.js
 * still loads and the <script> tag still appears, but `config` never runs and
 * not one hit is ever sent. That shipped to production once already: the tag was
 * present on mapvald.com (now mapvald.app) and /g/collect fired zero times.
 *
 * Arrow functions have no `arguments`, which is why this is a function
 * expression. The call signature is declared on the const so callers stay typed. */
const pushGtag: (...args: GtagArgs) => void = function (): void {
  window.dataLayer = window.dataLayer ?? [];
  /* eslint-disable-next-line prefer-rest-params -- the arguments object IS the payload */
  window.dataLayer.push(arguments);
};

/* Load gtag.js and start measuring. Safe to call repeatedly and on every
 * consent change — the actual <script> is added at most once. No-op on the
 * server and when no Measurement ID is configured. */
export const loadAnalytics = (): void => {
  if (typeof document === "undefined" || !isAnalyticsConfigured()) return;

  /* Re-enable if consent was previously withdrawn in this session. */
  window[`ga-disable-${MEASUREMENT_ID}`] = false;

  if (scriptInjected) {
    /* gtag.js has already executed in this page and cannot be un-executed, so
     * re-granting is a re-enable rather than a re-injection: a second <script>
     * would give us two gtag.js instances reading two different queues, and
     * double-counted hits. window.gtag is reassigned because teardown deletes
     * it — this branch is the only thing that puts it back. */
    window.gtag = pushGtag;
    pushGtag("consent", "update", { analytics_storage: "granted" });
    return;
  }
  scriptInjected = true;

  window.gtag = pushGtag;

  /* Consent BEFORE config. gtag.js applies these in dataLayer order, so a
   * `config` that landed first would ignore the denials below for that hit, and
   * nothing reports it. We only reach here with consent granted, so
   * analytics_storage is granted — this block's remaining job is to keep every
   * advertising signal explicitly denied rather than merely unset. Mapvald runs
   * no advertising surface on any plan. */
  pushGtag("consent", "default", {
    analytics_storage: "granted",
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
    ads_data_redaction: true,
  });

  pushGtag("js", new Date());
  /* anonymize_ip is on by default in GA4, but we set it explicitly so the
   * intent is auditable from our own code, not just Google's defaults. */
  pushGtag("config", MEASUREMENT_ID, { anonymize_ip: true });

  const script = document.createElement("script");
  script.id = SCRIPT_ID;
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(MEASUREMENT_ID)}`;
  document.head.appendChild(script);
};

/* Every domain a GA cookie on this host could be scoped to, widest-first: the
 * host itself, then each parent domain. Guessing the registrable domain as the
 * last two labels is wrong under multi-part TLDs — it yields ".co.uk" for
 * www.example.co.uk, which the browser rejects, leaving the real ".example.co.uk"
 * cookie alive after withdrawal. Enumerating every suffix is cheap and always
 * includes the right one. IP literals and single-label hosts cannot carry a
 * domain-scoped cookie at all, so they get none. */
export const gaCookieDomains = (hostname: string): string[] => {
  const isIpv4 = /^\d{1,3}(?:\.\d{1,3}){3}$/.test(hostname);
  /* location.hostname renders IPv6 bracketed ("[::1]"); either form has a colon. */
  const isIpv6 = hostname.includes(":");
  if (isIpv4 || isIpv6) return [];

  const labels = hostname.split(".");
  const domains: string[] = [];
  /* Stop at length - 2: a bare TLD (".no") is never a valid cookie domain. */
  for (let index = 0; index <= labels.length - 2; index += 1) {
    const domain = labels.slice(index).join(".");
    domains.push(domain, `.${domain}`);
  }
  return domains;
};

/* Exactly GA's own cookies: _ga, _ga_<container> and _gid. A loose /^_ga|^_gid/
 * also matches unrelated names that merely start the same way — _game_session,
 * _gauge, _gidget — and withdrawal would silently delete a visitor's data that
 * has nothing to do with us. Anchored at both ends, with _ga_ the only prefix
 * form GA actually uses. */
const GA_COOKIE_PATTERN = /^(?:_ga|_ga_[A-Za-z0-9-]+|_gid)$/;

export const isGaCookieName = (name: string): boolean => GA_COOKIE_PATTERN.test(name);

/* Expire every GA cookie this host could be carrying. Independent of whether
 * gtag ever loaded in this page session, on purpose — see disableAnalytics(). */
const clearGaCookies = (): void => {
  const expiry = "expires=Thu, 01 Jan 1970 00:00:00 GMT";
  const domains = gaCookieDomains(window.location.hostname);
  for (const cookie of document.cookie.split(";")) {
    const name = cookie.split("=")[0]?.trim() ?? "";
    if (!isGaCookieName(name)) continue;
    /* Host-only first — the one delete that also works for IP/localhost hosts. */
    document.cookie = `${name}=; path=/; ${expiry}`;
    for (const domain of domains) {
      document.cookie = `${name}=; path=/; domain=${domain}; ${expiry}`;
    }
  }
};

/* Stop all measurement and take Google Analytics back off the page.
 *
 * What actually stops the data is the trio of window["ga-disable-<ID>"] = true
 * — gtag.js's documented kill switch, consulted before every hit — a denied
 * consent update, and the deletion of GA's cookies. Everything after that is
 * about not leaving the tag sitting in the page afterwards, because that is
 * what the bug report was: reject analytics, open DevTools, and gtag.js is
 * still in <head> with window.gtag still callable. Removing the node and the
 * global costs nothing, and means our own code cannot push another command even
 * by accident.
 *
 * Two things deliberately survive a withdrawal. window.dataLayer is left alone:
 * gtag.js captured that array at load and works off its own reference, so
 * deleting the global would not take it away from the script — it would only
 * guarantee that a later re-grant pushes commands into a different array
 * nothing is watching, silently breaking turning analytics back on.
 * scriptInjected stays true for the same reason: gtag.js has executed in this
 * page and cannot be un-executed, so a re-grant is a re-enable, never a second
 * <script>.
 *
 * And no page reload. A reload is the only way to prove an executed third-party
 * script is gone, but the kill switch is Google's supported opt-out, and
 * yanking the page out from under somebody who just changed a setting is a real
 * cost against a theoretical one. */
export const disableAnalytics = (): void => {
  if (typeof document === "undefined" || !isAnalyticsConfigured()) return;

  /* Runs whether or not gtag loaded in THIS page session. Cookies outlive the
   * session that set them, so a visitor who accepted yesterday, closed the tab
   * and withdraws today has _ga on disk while gtag never loaded here. */
  clearGaCookies();

  window[`ga-disable-${MEASUREMENT_ID}`] = true;

  /* Nothing was injected, so there is no tag to tear down and no queue anybody
   * is reading — a consent update here would only conjure an empty dataLayer. */
  if (!scriptInjected) return;

  pushGtag("consent", "update", { analytics_storage: "denied" });

  document.getElementById(SCRIPT_ID)?.remove();
  delete window.gtag;
};
