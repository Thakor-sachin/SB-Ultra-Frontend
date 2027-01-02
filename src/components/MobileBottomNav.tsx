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

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-[#e2e8f0] bg-white/95 backdrop-blur-md md:hidden pb-[env(safe-area-inset-bottom)]"
    >
      <div className="grid h-16 grid-cols-4">
        <Link
          href="/"
          onClick={handleHomeTap}
          className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors ${
            isHomeRoute && category === "all"
              ? "text-[#2563eb]"
              : "text-[#64748b] hover:text-[#0f172a]"
          }`}
        >
          <Home className="h-5 w-5" aria-hidden="true" />
          <span>Home</span>
        </Link>

        <Link
          href="/?category=smartphone#catalog"
          onClick={(e) => handleCategoryTap(e, "smartphone")}
          className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors ${
            isHomeRoute && category === "smartphone"
              ? "text-[#2563eb]"
              : "text-[#64748b] hover:text-[#0f172a]"
          }`}
        >
          <Smartphone className="h-5 w-5" aria-hidden="true" />
          <span>Phones</span>
        </Link>

        <Link
          href="/?category=laptop#catalog"
          onClick={(e) => handleCategoryTap(e, "laptop")}
          className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors ${
            isHomeRoute && category === "laptop"
              ? "text-[#2563eb]"
              : "text-[#64748b] hover:text-[#0f172a]"
          }`}
        >
          <Laptop className="h-5 w-5" aria-hidden="true" />
          <span>Laptops</span>
        </Link>

        <button
          type="button"
          onClick={handleSearchTap}
          className="flex flex-col items-center justify-center gap-1 text-[11px] font-medium text-[#64748b] transition-colors hover:text-[#0f172a]"
        >
          <Search className="h-5 w-5" aria-hidden="true" />
          <span>Search</span>
        </button>
      </div>
    </nav>
  );
}
