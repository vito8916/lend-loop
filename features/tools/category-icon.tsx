import {
  BoxIcon,
  CookingPotIcon,
  DrillIcon,
  HammerIcon,
  ShovelIcon,
  SprayCanIcon,
  TentIcon,
  type LucideIcon,
} from "lucide-react"

import type { Category } from "@/features/tools/labels"

/** A new category only needs a label and one icon from the Lucide set. */
const CATEGORY_ICONS: Record<Category, LucideIcon> = {
  power_tools: DrillIcon,
  hand_tools: HammerIcon,
  garden: ShovelIcon,
  kitchen: CookingPotIcon,
  camping: TentIcon,
  cleaning: SprayCanIcon,
  other: BoxIcon,
}

export function CategoryIcon({
  category,
  className,
}: {
  category: Category
  className?: string
}) {
  const Icon = CATEGORY_ICONS[category]
  return <Icon aria-hidden="true" strokeWidth={1.75} className={className} />
}
