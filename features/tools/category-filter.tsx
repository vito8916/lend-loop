import { cn } from "cn"

import { CategoryIcon } from "@/features/tools/category-icon"
import { CATEGORY_LABELS, type Category } from "@/features/tools/labels"

const OPTIONS = [["", "All"], ...Object.entries(CATEGORY_LABELS)] as [
  Category | "",
  string,
][]

export function CategoryFilter({
  value,
  onChange,
  categories,
}: {
  /** Leave out while the category isn't known yet: nothing is selected. */
  value?: Category | ""
  onChange?: (category: Category | "") => void
  /** Only offer these. Leave out to offer every category. */
  categories?: ReadonlySet<Category>
}) {
  return (
    <div
      role="group"
      aria-label="Filter by category"
      className="-mx-4 no-scrollbar flex gap-1 overflow-x-auto border-b px-4 md:mx-0 md:px-0"
    >
      {OPTIONS.filter(
        ([category]) => !category || !categories || categories.has(category)
      ).map(([category, label]) => (
        <button
          key={category}
          type="button"
          aria-pressed={value === category}
          onClick={() => onChange?.(category)}
          className={cn(
            "-mb-px flex h-10 shrink-0 items-center gap-1.5 border-b-2 border-transparent px-2.5 text-sm font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:bg-muted",
            "aria-pressed:border-primary aria-pressed:text-foreground"
          )}
        >
          {category && <CategoryIcon category={category} className="size-4" />}
          {label}
        </button>
      ))}
    </div>
  )
}
