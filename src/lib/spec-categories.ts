import {
  BatteryCharging,
  Camera,
  Cpu,
  HardDrive,
  Monitor,
  Wifi,
  type LucideIcon,
} from "lucide-react";
import type { SpecCategoryId } from "@/types/device";

export interface SpecCategoryMeta {
  id: SpecCategoryId;
  label: string;
  shortLabel: string;
  icon: LucideIcon;
  /** Soft pastel-tinted circular badge classes per the SB Ultra design system. */
  badgeClass: string;
  iconClass: string;
  ringAccentClass: string;
}

export const SPEC_CATEGORY_META: Record<SpecCategoryId, SpecCategoryMeta> = {
  display: {
    id: "display",
    label: "Display",
    shortLabel: "Display",
    icon: Monitor,
    badgeClass: "bg-blue-50 ring-1 ring-inset ring-blue-100",
    iconClass: "text-blue-600",
    ringAccentClass: "border-blue-300",
  },
  "chipset-ram": {
    id: "chipset-ram",
    label: "Chipset & RAM",
    shortLabel: "Chipset",
    icon: Cpu,
    badgeClass: "bg-indigo-50 ring-1 ring-inset ring-indigo-100",
    iconClass: "text-indigo-600",
    ringAccentClass: "border-indigo-300",
  },
  camera: {
    id: "camera",
    label: "Camera",
    shortLabel: "Camera",
    icon: Camera,
    badgeClass: "bg-rose-50 ring-1 ring-inset ring-rose-100",
    iconClass: "text-rose-600",
    ringAccentClass: "border-rose-300",
  },
  battery: {
    id: "battery",
    label: "Battery",
    shortLabel: "Battery",
    icon: BatteryCharging,
    badgeClass: "bg-emerald-50 ring-1 ring-inset ring-emerald-100",
    iconClass: "text-emerald-600",
    ringAccentClass: "border-emerald-300",
  },
  "os-storage": {
    id: "os-storage",
    label: "OS & Storage",
    shortLabel: "OS & Storage",
    icon: HardDrive,
    badgeClass: "bg-amber-50 ring-1 ring-inset ring-amber-100",
    iconClass: "text-amber-600",
    ringAccentClass: "border-amber-300",
  },
  connectivity: {
    id: "connectivity",
    label: "Connectivity",
    shortLabel: "Connectivity",
    icon: Wifi,
    badgeClass: "bg-cyan-50 ring-1 ring-inset ring-cyan-100",
    iconClass: "text-cyan-600",
    ringAccentClass: "border-cyan-300",
  },
};
