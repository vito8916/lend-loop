"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { UserButton } from "@clerk/nextjs"
import { useQuery } from "convex/react"

import { buttonVariants } from "@/components/ui/button"
import { api } from "@/convex/_generated/api"

const LINKS = [
  { href: "/tools", label: "Tools" },
  { href: "/listings", label: "My listings" },
  { href: "/requests", label: "My requests" },
  { href: "/incoming", label: "Incoming requests" },
]

export function MemberHeader() {
  const pathname = usePathname()
  const member = useQuery(api.users.current)
  const links =
    member?.role === "admin"
      ? [...LINKS, { href: "/admin", label: "Admin" }]
      : LINKS
  return (
    <header className="border-b">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-2 px-6 py-3">
        <Link href="/" className="font-semibold">
          LendLoop
        </Link>
        <nav
          aria-label="Main"
          className="order-last -mx-2 flex w-full flex-wrap gap-1 md:order-none md:mx-0 md:w-auto"
        >
          {links.map(({ href, label }) => {
            const active = pathname === href
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={buttonVariants({
                  variant: active ? "secondary" : "ghost",
                  size: "sm",
                })}
              >
                {label}
              </Link>
            )
          })}
        </nav>
        <div className="ml-auto flex h-7 items-center">
          <UserButton />
        </div>
      </div>
    </header>
  )
}
