"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { UserButton } from "@clerk/nextjs"
import { cn } from "cn"
import { useQuery } from "convex/react"
import {
  InboxIcon,
  PackageIcon,
  SendIcon,
  ShieldIcon,
  WrenchIcon,
} from "lucide-react"

import { Logo } from "@/components/logo"
import { api } from "@/convex/_generated/api"

const LINKS = [
  { href: "/tools", label: "Tools", short: "Tools", icon: WrenchIcon },
  {
    href: "/listings",
    label: "My listings",
    short: "Listings",
    icon: PackageIcon,
  },
  {
    href: "/requests",
    label: "My requests",
    short: "Requests",
    icon: SendIcon,
  },
  {
    href: "/incoming",
    label: "Incoming requests",
    short: "Incoming",
    icon: InboxIcon,
  },
]
const ADMIN_LINK = {
  href: "/admin",
  label: "Admin",
  short: "Admin",
  icon: ShieldIcon,
}

/** A sidebar on desktop; a top bar and a bottom tab bar on phones. */
export function MemberNav() {
  const pathname = usePathname()
  const member = useQuery(api.users.current)
  const incoming = useQuery(api.loans.listIncoming, member ? {} : "skip")
  const waiting =
    incoming?.filter((loan) => loan.status === "requested").length ?? 0
  const links = member?.role === "admin" ? [...LINKS, ADMIN_LINK] : LINKS

  return (
    <header className="flex items-center justify-between border-b px-4 py-3 md:sticky md:top-0 md:h-svh md:flex-col md:items-stretch md:gap-8 md:border-r md:border-b-0 md:px-3 md:py-5">
      <div className="md:px-3">
        <Logo />
      </div>
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-30 flex border-t bg-background p-1 pb-[max(0.25rem,env(safe-area-inset-bottom))] md:static md:flex-1 md:flex-col md:gap-1 md:border-t-0 md:p-0"
      >
        {links.map(({ href, label, short, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            aria-current={pathname === href ? "page" : undefined}
            className={cn(
              "relative flex flex-1 flex-col items-center gap-1 rounded-md py-2 text-xs font-medium text-muted-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring aria-[current=page]:text-primary",
              "md:flex-none md:flex-row md:gap-3 md:px-3 md:py-2 md:text-sm md:hover:text-foreground md:aria-[current=page]:bg-muted md:aria-[current=page]:text-foreground md:aria-[current=page]:[&>svg]:text-primary"
            )}
          >
            <Icon aria-hidden="true" className="size-5 md:size-4" />
            <span className="md:hidden">{short}</span>
            <span className="max-md:hidden">{label}</span>
            {href === "/incoming" && waiting > 0 && (
              <span className="absolute top-1 right-1/4 min-w-5 rounded-sm bg-primary px-1 text-center text-xs font-semibold text-primary-foreground md:static md:ml-auto">
                {waiting}
                <span className="sr-only"> waiting</span>
              </span>
            )}
          </Link>
        ))}
      </nav>
      <div className="flex h-7 items-center gap-3 md:h-auto md:border-t md:px-3 md:pt-4">
        <UserButton />
        <span className="truncate text-sm font-medium max-md:hidden">
          {member?.name}
        </span>
      </div>
    </header>
  )
}
