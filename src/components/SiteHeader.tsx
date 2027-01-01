"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Search } from "lucide-react";
import { BrandWordmark } from "@/components/BrandWordmark";

const NAV_ITEMS = [
  { href: "/", label: "Featured" },
  { href: "/?category=smartphone#catalog", label: "Smartphones" },
  { href: "/?category=laptop#catalog", label: "Laptops" },
  { href: "/about", label: "About" },
] as const;

export function SiteHeader() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 border-b border-[#e2e8f0] bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-8">
          <BrandWordmark size="md" />

          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-6">
            {NAV_ITEMS.map((item) => {
              const isActive =
                item.href === "/" ? pathname === "/" : pathname === item.href;
              return (
                <Link
                  key={item.label}
                  href={item.href}
                  className={`text-sm font-medium transition-colors ${
                    isActive
                      ? "text-[#2563eb]"
                      : "text-[#475569] hover:text-[#0f172a]"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/#catalog"
            className="inline-flex items-center gap-2 rounded-full border border-[#e2e8f0] bg-[#f8fafc] px-3.5 py-1.5 text-sm font-medium text-[#475569] transition-colors hover:border-[#cbd5e1] hover:text-[#0f172a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563eb]"
          >
            <Search className="h-4 w-4 text-[#64748b]" aria-hidden="true" />
            <span className="hidden sm:inline">Search devices</span>
            <span className="sm:hidden">Search</span>
          </Link>
        </div>
      </div>
    </header>
  );
}
