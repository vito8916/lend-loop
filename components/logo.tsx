import Link from "next/link"

/** Two linked loops: one lends, one borrows. */
export function Logo() {
  return (
    <Link
      href="/"
      className="flex w-fit items-center gap-2 rounded-sm text-lg font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <svg
        viewBox="0 0 40 28"
        aria-hidden="true"
        fill="none"
        strokeWidth="6"
        className="h-5"
      >
        <rect x="4" y="4" width="20" height="20" rx="7" stroke="currentColor" />
        <path
          d="M23 24h6a7 7 0 0 0 7-7v-6a7 7 0 0 0-7-7h-6a7 7 0 0 0-7 7v3"
          stroke="currentColor"
          opacity="0.55"
        />
      </svg>
      LendLoop
    </Link>
  )
}
