import Link from "next/link";
import { SITE_CONFIG } from "@/lib/site";

interface BrandWordmarkProps {
  href?: string;
  size?: "sm" | "md" | "lg";
  className?: string;
  onClick?: (event: React.MouseEvent<HTMLAnchorElement>) => void;
}

/**
 * Finalized SB Ultra logo:
 * Flat, minimalist full-name wordmark reading "SB ULTRA" in bold geometric
 * sans-serif typography, slate charcoal (#0f172a) with cobalt blue (#2563eb)
 * accent. Strictly no icons, symbols, or emblems.
 */
export function BrandWordmark({
  href = "/",
  size = "md",
  className = "",
  onClick,
}: BrandWordmarkProps) {
  const sizeClasses = {
    sm: "text-base tracking-tight",
    md: "text-lg tracking-tight",
    lg: "text-2xl tracking-tight",
  }[size];

  const content = (
    <span
      className={`font-display inline-flex items-baseline font-extrabold uppercase leading-none select-none ${sizeClasses} ${className}`}
    >
      <span className="text-slate-900">{SITE_CONFIG.wordmarkPrimary}</span>
      <span className="ml-1 text-blue-600">{SITE_CONFIG.wordmarkAccent}</span>
    </span>
  );

  if (!href) {
    return content;
  }

  return (
    <Link
      href={href}
      onClick={onClick}
      aria-label="SB Ultra home"
      className="inline-flex items-center rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2563eb]"
    >
      {content}
    </Link>
  );
}
