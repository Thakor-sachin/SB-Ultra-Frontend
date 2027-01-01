import { SPEC_CATEGORY_META } from "@/lib/spec-categories";
import type { SpecCategoryId } from "@/types/device";

interface SpecCategoryIconProps {
  categoryId: SpecCategoryId;
  size?: "sm" | "md" | "lg";
}

export function SpecCategoryIcon({
  categoryId,
  size = "md",
}: SpecCategoryIconProps) {
  const meta = SPEC_CATEGORY_META[categoryId];
  const Icon = meta.icon;

  const containerSize = {
    sm: "h-8 w-8",
    md: "h-10 w-10",
    lg: "h-11 w-11",
  }[size];

  const iconSize = {
    sm: "h-4 w-4",
    md: "h-[18px] w-[18px]",
    lg: "h-5 w-5",
  }[size];

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full ${containerSize} ${meta.badgeClass}`}
      aria-hidden="true"
    >
      <Icon className={`${iconSize} ${meta.iconClass}`} strokeWidth={1.9} />
    </span>
  );
}
