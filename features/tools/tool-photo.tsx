import Image from "next/image"
import { cn } from "cn"

import { CategoryIcon } from "@/features/tools/category-icon"
import type { Category } from "@/features/tools/labels"

/** Fills the size given by `className`; shows the category without a photo. */
export function ToolPhoto({
  tool,
  className,
}: {
  tool: { name: string; category: Category; imageUrl: string | null }
  className?: string
}) {
  return (
    <div
      className={cn(
        "relative flex shrink-0 items-center justify-center overflow-hidden bg-muted text-muted-foreground",
        className
      )}
    >
      {tool.imageUrl ? (
        // Already resized before upload, so it needs no optimizing.
        <Image
          src={tool.imageUrl}
          alt={`Photo of ${tool.name}`}
          fill
          unoptimized
          className="object-cover"
        />
      ) : (
        <CategoryIcon category={tool.category} className="size-2/5 max-w-10" />
      )}
    </div>
  )
}
