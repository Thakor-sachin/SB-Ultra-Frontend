"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Search, X } from "lucide-react";
import { BrandWordmark } from "@/components/BrandWordmark";
import { useCatalogSearch } from "@/components/CatalogSearchProvider";
import type { DeviceCategory } from "@/types/device";

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function scrollToSection(id: string) {
  const target = document.getElementById(id);
  if (!target) return;
  target.scrollIntoView({
    behavior: prefersReducedMotion() ? "auto" : "smooth",
    block: "start",
  });
}

function scrollToTop() {
  window.scrollTo({
    top: 0,
    behavior: prefersReducedMotion() ? "auto" : "smooth",
  });
}

function navLinkClasses(isActive: boolean): string {
  return `relative whitespace-nowrap py-1 pb-0.5 text-sm transition-colors border-b-2 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600 ${
    isActive
      ? "border-blue-600 font-semibold text-blue-600"
      : "border-transparent font-medium text-slate-700 hover:text-blue-600"
  }`;
}

export function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const autoScrollTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const {
    category,
    query,
    setCategory,
    setQuery,
    clearFilters,
    syncUrlNow,
  } = useCatalogSearch();

  useEffect(() => {
    const handleGlobalShortcut = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.select();
      }
    };

    window.addEventListener("keydown", handleGlobalShortcut);
    return () => {
      window.removeEventListener("keydown", handleGlobalShortcut);
      if (autoScrollTimerRef.current) {
        clearTimeout(autoScrollTimerRef.current);
      }
    };
  }, []);

  const isHomeRoute = pathname === "/";
  const isHomeActive = isHomeRoute && category === "all";
  const isSmartphonesActive = isHomeRoute && category === "smartphone";
  const isLaptopsActive = isHomeRoute && category === "laptop";
  const isAboutActive = pathname === "/about";

  const handleHomeClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
    clearFilters({ syncUrl: isHomeRoute });
    if (isHomeRoute) {
      event.preventDefault();
      scrollToTop();
    }
  };

  const handleCategoryClick = (
    event: React.MouseEvent<HTMLAnchorElement>,
    targetCategory: DeviceCategory
  ) => {
    setQuery("", { syncUrl: false });
    setCategory(targetCategory, { syncUrl: false });
    if (isHomeRoute) {
      event.preventDefault();
      syncUrlNow(targetCategory, "", "#catalog");
      scrollToSection("catalog");
    }
  };

  const handleSearchChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const nextValue = event.target.value;
    const wasEmpty = query.trim().length === 0;
    const nowHasText = nextValue.trim().length > 0;

    setQuery(nextValue, { syncUrl: isHomeRoute });

    if (isHomeRoute) {
      // When typing starts from above or below the catalog, gently bring the catalog into view once.
      if (autoScrollTimerRef.current) {
        clearTimeout(autoScrollTimerRef.current);
      }
      if (wasEmpty && nowHasText) {
        autoScrollTimerRef.current = setTimeout(() => {
          const catalog = document.getElementById("catalog");
          if (!catalog) return;
          const rect = catalog.getBoundingClientRect();
          if (rect.top > window.innerHeight * 0.55 || rect.bottom < 80) {
            scrollToSection("catalog");
          }
        }, 220);
      }
    }
  };

  const handleSearchSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (autoScrollTimerRef.current) {
      clearTimeout(autoScrollTimerRef.current);
    }

    const trimmed = query.trim();

    if (isHomeRoute) {
      syncUrlNow(category, trimmed, trimmed || category !== "all" ? "#catalog" : undefined);
      scrollToSection("catalog");
      inputRef.current?.blur();
      return;
    }

    const params = new URLSearchParams();
    if (trimmed) {
      params.set("q", trimmed);
    }
    const qs = params.toString();
    router.push(`${qs ? `/?${qs}` : "/"}#catalog`);
    inputRef.current?.blur();
  };

  const handleClearSearch = () => {
    if (autoScrollTimerRef.current) {
      clearTimeout(autoScrollTimerRef.current);
    }
    setQuery("", { syncUrl: false });
    if (isHomeRoute) {
      syncUrlNow(category, "", category !== "all" ? "#catalog" : undefined);
    }
    inputRef.current?.focus();
  };

  const handleSearchKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape" && query) {
      event.preventDefault();
      handleClearSearch();
    }
  };

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/95 backdrop-blur-md shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:gap-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-6 lg:gap-8">
          <BrandWordmark size="md" onClick={handleHomeClick} className="shrink-0" />

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-4 lg:gap-6"
          >
            <Link
              href="/"
              onClick={handleHomeClick}
              aria-current={isHomeActive ? "page" : undefined}
              className={navLinkClasses(isHomeActive)}
            >
              Home
            </Link>
            <Link
              href="/?category=smartphone#catalog"
              onClick={(e) => handleCategoryClick(e, "smartphone")}
              aria-current={isSmartphonesActive ? "true" : undefined}
              className={navLinkClasses(isSmartphonesActive)}
            >
              Smartphones
            </Link>
            <Link
              href="/?category=laptop#catalog"
              onClick={(e) => handleCategoryClick(e, "laptop")}
              aria-current={isLaptopsActive ? "true" : undefined}
              className={navLinkClasses(isLaptopsActive)}
            >
              Laptops
            </Link>
            <Link
              href="/about"
              aria-current={isAboutActive ? "page" : undefined}
              className={navLinkClasses(isAboutActive)}
            >
              About
            </Link>
          </nav>
        </div>

        <form
          role="search"
          onSubmit={handleSearchSubmit}
          className="relative w-full max-w-[190px] sm:max-w-[230px] md:w-64 md:max-w-none lg:w-80 shrink-0"
        >
          <label htmlFor="navbar-search" className="sr-only">
            Search devices by model, brand, chipset, display, or battery
          </label>
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
            aria-hidden="true"
          />
          <input
            ref={inputRef}
            id="navbar-search"
            type="search"
            value={query}
            onChange={handleSearchChange}
            onKeyDown={handleSearchKeyDown}
            placeholder="Search devices..."
            autoComplete="off"
            enterKeyHint="search"
            className="w-full rounded-full border border-slate-300/90 bg-slate-50 py-2 pl-9 pr-14 text-sm text-slate-900 placeholder:text-slate-500 shadow-inner transition-all hover:border-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 [&::-webkit-search-cancel-button]:hidden"
          />
          {query ? (
            <button
              type="button"
              onClick={handleClearSearch}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-[#64748b] transition-colors hover:bg-[#e2e8f0] hover:text-[#0f172a]"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : (
            <kbd
              aria-hidden="true"
              className="pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 items-center rounded border border-slate-200 bg-white px-1.5 py-0.5 font-sans text-[10px] font-medium text-slate-500 lg:inline-flex"
            >
              Ctrl K
            </kbd>
          )}
        </form>
      </div>
    </header>
  );
}
