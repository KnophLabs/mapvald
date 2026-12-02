import { vi } from "vitest";
import "@testing-library/jest-dom/vitest";

/* Component-test setup. Runs once before all jsdom test files: shims browser
 * globals jsdom doesn't provide and stubs modules that crash without a real
 * environment (i18n). */

/* jsdom doesn't implement these — Radix UI, Embla, and other libs hit them. */
if (typeof window !== "undefined") {
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;

  Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
}

class ResizeObserverStub {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
}
class IntersectionObserverStub {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
  takeRecords(): IntersectionObserverEntry[] {
    return [];
  }
  root = null;
  rootMargin = "";
  thresholds: ReadonlyArray<number> = [];
}

globalThis.ResizeObserver = ResizeObserverStub as unknown as typeof ResizeObserver;
globalThis.IntersectionObserver =
  IntersectionObserverStub as unknown as typeof IntersectionObserver;

/* react-i18next is initialised lazily from src/lib/i18n.ts; in tests we just
 * want a stable `t` that returns the key so assertions are deterministic. */
vi.mock("react-i18next", () => {
  const t = (key: string): string => key;
  return {
    useTranslation: () => ({
      t,
      i18n: { changeLanguage: vi.fn(), language: "en" },
    }),
    Trans: ({ children }: { children?: React.ReactNode }) => children,
    initReactI18next: { type: "3rdParty", init: vi.fn() },
  };
});
