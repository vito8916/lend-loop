import Image from "next/image"
import { cn } from "cn"

function initials(name: string) {
  const words = name.trim().split(/\s+/)
  const letters = words.length > 1 ? [words[0], words[words.length - 1]] : words
  return letters.map((word) => word.charAt(0).toUpperCase()).join("")
}

/** Decorative: always shown next to the member's name. */
export function MemberPhoto({
  member,
  className,
}: {
  member: { name: string; pictureUrl: string | null }
  className?: string
}) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "relative flex shrink-0 items-center justify-center overflow-hidden bg-muted text-sm font-medium text-muted-foreground",
        className
      )}
    >
      {member.pictureUrl ? (
        // Served by Clerk, which already sizes profile photos.
        <Image
          src={member.pictureUrl}
          alt=""
          fill
          unoptimized
          className="object-cover"
        />
      ) : (
        initials(member.name)
      )}
    </div>
  )
}
