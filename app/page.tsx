import { EntryButton } from "@/features/members/entry-button"
import { PublicToolList } from "@/features/tools/public-tool-list"

export default function HomePage() {
  return (
    <main className="mx-auto flex max-w-4xl flex-col gap-16 px-6 py-16 sm:py-24">
      <section className="flex flex-col items-start gap-6">
        <p className="font-medium">LendLoop</p>
        <h1 className="max-w-2xl text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
          Borrow what you need. Lend what you don’t.
        </h1>
        <p className="max-w-xl text-lg text-muted-foreground">
          Share tools with the people next door. We’ll handle the requests and
          the reminders.
        </p>
        <EntryButton />
      </section>
      <section aria-labelledby="available" className="flex flex-col gap-4">
        <h2 id="available" className="text-xl font-semibold">
          Available now
        </h2>
        <PublicToolList />
      </section>
    </main>
  )
}
