import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";

/**
 * Mounted once inside <BrowserRouter>, outside <Routes>.
 * - On pathname change: scroll to top (instant — never smooth, for reduced motion)
 *   and move focus to #main so SR/keyboard users start at the content.
 * - On a hash (e.g. cross-page "/#pricing"): scroll the target into view after paint,
 *   retrying briefly for lazy content.
 * - Hash-only changes within the same pathname don't re-scroll to top.
 */
export function ScrollToTop() {
  const { pathname, hash } = useLocation();
  const prevPathname = useRef<string | null>(null);

  useEffect(() => {
    const pathnameChanged = prevPathname.current !== pathname;
    prevPathname.current = pathname;

    if (hash) {
      let id = hash.slice(1);
      try { id = decodeURIComponent(id); } catch { /* A literal percent is also valid in an element ID. */ }
      const scrollToTarget = () => {
        const target = document.getElementById(id);
        if (!target) return false;
        target.scrollIntoView({ block: "start" });
        return true;
      };
      if (scrollToTarget()) return;

      // Subscription checks and lazy panels can finish well after the first paint.
      const observer = new MutationObserver(() => { if (scrollToTarget()) observer.disconnect(); });
      observer.observe(document.body, { childList: true, subtree: true });
      const timeout = window.setTimeout(() => observer.disconnect(), 15000);
      return () => { observer.disconnect(); window.clearTimeout(timeout); };
    }

    if (!pathnameChanged) return;

    window.scrollTo(0, 0);
    const main = document.getElementById("main");
    if (main) {
      main.focus({ preventScroll: true });
    }
  }, [pathname, hash]);

  return null;
}

export default ScrollToTop;
