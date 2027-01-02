"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Home, Laptop, Search, Smartphone } from "lucide-react";
import { useCatalogSearch } from "@/components/CatalogSearchProvider";
import type { DeviceCategory } from "@/types/device";

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function MobileBottomNav() {
  const pathname = usePathname();
  const router = useRouter();
  const { category, setCategory, setQuery, clearFilters, syncUrlNow } =
    useCatalogSearch();

  const isHomeRoute = pathname === "/";

  const handleHomeTap = (event: React.MouseEvent<HTMLAnchorElement>) => {
    clearFilters({ syncUrl: isHomeRoute });
    if (isHomeRoute) {
      event.preventDefault();
      window.scrollTo({
        top: 0,
        behavior: prefersReducedMotion() ? "auto" : "smooth",
      });
    }
  };

  const handleCategoryTap = (
    event: React.MouseEvent<HTMLAnchorElement>,
    targetCategory: DeviceCategory
  ) => {
    setQuery("", { syncUrl: false });
    setCategory(targetCategory, { syncUrl: false });
    if (isHomeRoute) {
      event.preventDefault();
      syncUrlNow(targetCategory, "", "#catalog");
      document.getElementById("catalog")?.scrollIntoView({
        behavior: prefersReducedMotion() ? "auto" : "smooth",
        block: "start",
      });
    }
  };

  const handleSearchTap = () => {
    const searchInput = document.getElementById("navbar-search") as HTMLInputElement | null;
    if (searchInput) {
      searchInput.focus();
      return;
    }
    router.push("/#catalog");
  };

  const isHomeActive = isHomeRoute && category === "all";
  const isPhonesActive = isHomeRoute && category === "smartphone";
  const isLaptopsActive = isHomeRoute && category === "laptop";

  const tabClass = (isActive: boolean) =>
    `flex h-full flex-col items-center justify-center gap-1 border-t-2 text-[11px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-blue-600 ${
      isActive
        ? "border-blue-600 bg-blue-50/70 font-semibold text-blue-600"
        : "border-transparent font-medium text-slate-600 hover:text-slate-900"
    }`;

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed bottom-0 inset-x-0 z-50 border-t border-slate-200/90 bg-white/95 backdrop-blur-md shadow-[0_-2px_10px_rgba(15,23,42,0.06)] md:hidden pb-[env(safe-area-inset-bottom)]"
    >
      <div className="grid h-16 grid-cols-4">
        <Link
          href="/"
          onClick={handleHomeTap}
          aria-current={isHomeActive ? "page" : undefined}
          className={tabClass(isHomeActive)}
        >
          <Home
            className="h-5 w-5"
            strokeWidth={isHomeActive ? 2.25 : 1.85}
            aria-hidden="true"
          />
          <span>Home</span>
        </Link>

        <Link
          href="/?category=smartphone#catalog"
          onClick={(e) => handleCategoryTap(e, "smartphone")}
          aria-current={isPhonesActive ? "true" : undefined}
          className={tabClass(isPhonesActive)}
        >
          <Smartphone
            className="h-5 w-5"
            strokeWidth={isPhonesActive ? 2.25 : 1.85}
            aria-hidden="true"
          />
          <span>Phones</span>
        </Link>

        <Link
          href="/?category=laptop#catalog"
          onClick={(e) => handleCategoryTap(e, "laptop")}
          aria-current={isLaptopsActive ? "true" : undefined}
          className={tabClass(isLaptopsActive)}
        >
          <Laptop
            className="h-5 w-5"
            strokeWidth={isLaptopsActive ? 2.25 : 1.85}
            aria-hidden="true"
          />
          <span>Laptops</span>
        </Link>

        <button
          type="button"
          onClick={handleSearchTap}
          className={tabClass(false)}
        >
          <Search
            className="h-5 w-5"
            strokeWidth={1.85}
            aria-hidden="true"
          />
          <span>Search</span>
        </button>
      </div>
    </nav>
  );
}
