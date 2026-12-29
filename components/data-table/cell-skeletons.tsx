import { Skeleton } from "@/components/ui/skeleton"

export const photoCellSkeleton = (
  <div className="flex items-center gap-3">
    <Skeleton className="size-10" />
    <Skeleton className="h-4 w-28" />
  </div>
)

export const badgeCellSkeleton = <Skeleton className="h-5 w-18" />

export const buttonCellSkeleton = <Skeleton className="h-8 w-20" />
