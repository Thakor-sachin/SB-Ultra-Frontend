"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Home, Laptop, Search, Smartphone } from "lucide-react";

export function MobileBottomNav() {
  const pathname = usePathname();
  const router = useRouter();

  const handleSearchTap = () => {
    const searchInput = document.getElementById("catalog-search") as HTMLInputElement | null;
    if (searchInput) {
      searchInput.scrollIntoView({ behavior: "smooth", block: "center" });
      searchInput.focus({ preventScroll: true });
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
          className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors ${
            pathname === "/" ? "text-[#2563eb]" : "text-[#64748b] hover:text-[#0f172a]"
          }`}
        >
          <Home className="h-5 w-5" aria-hidden="true" />
          <span>Home</span>
        </Link>

        <Link
          href="/?category=smartphone#catalog"
          className="flex flex-col items-center justify-center gap-1 text-[11px] font-medium text-[#64748b] transition-colors hover:text-[#0f172a]"
        >
          <Smartphone className="h-5 w-5" aria-hidden="true" />
          <span>Phones</span>
        </Link>

        <Link
          href="/?category=laptop#catalog"
          className="flex flex-col items-center justify-center gap-1 text-[11px] font-medium text-[#64748b] transition-colors hover:text-[#0f172a]"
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
