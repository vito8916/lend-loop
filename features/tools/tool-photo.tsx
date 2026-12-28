import Image from "next/image"
import { cn } from "cn"
import { WrenchIcon } from "lucide-react"

/** Fills the size given by `className`, with an icon when there is no photo. */
export function ToolPhoto({
  tool,
  className,
}: {
  tool: { name: string; imageUrl: string | null }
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
        <WrenchIcon aria-hidden="true" className="size-1/3 max-w-6" />
      )}
    </div>
  )
}
