import { Logo } from "@/components/logo"
import { EntryButton } from "@/features/members/entry-button"
import { PublicCatalog } from "@/features/tools/public-catalog"

const STEPS = [
  {
    title: "Pick your dates",
    text: "Choose a tool and the days you need it. Days already taken can’t be booked.",
  },
  {
    title: "Wait for a yes",
    text: "The owner gets an email and approves or declines your request.",
  },
  {
    title: "Bring it back",
    text: "Return it by the last day. If you forget, we’ll email you a reminder.",
  },
]

export default function HomePage() {
  return (
    <>
      <header className="border-b">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-8">
          <Logo />
          <EntryButton />
        </div>
      </header>
      <main className="mx-auto flex max-w-6xl flex-col px-4 sm:px-8">
        <section className="flex flex-col gap-4 py-12 lg:py-16">
          <h1 className="max-w-2xl text-4xl leading-[1.08] font-semibold tracking-tight text-balance sm:text-5xl">
            Borrow what you need. Lend what you don’t.
          </h1>
          <p className="max-w-xl text-lg text-muted-foreground">
            Share tools with the people next door. We’ll handle the requests and
            the reminders.
          </p>
        </section>

        <section aria-label="Available tools" className="flex flex-col gap-6">
          <PublicCatalog />
        </section>

        <section
          aria-labelledby="how"
          className="grid gap-6 py-16 lg:grid-cols-[1fr_2fr] lg:gap-16 lg:py-24"
        >
          <h2 id="how" className="text-2xl font-semibold tracking-tight">
            How borrowing works
          </h2>
          <ol className="divide-y border-y">
            {STEPS.map((step, index) => (
              <li key={step.title} className="flex gap-4 py-5">
                <span
                  aria-hidden="true"
                  className="flex size-8 shrink-0 items-center justify-center rounded-md bg-approved font-semibold text-primary"
                >
                  {index + 1}
                </span>
                <div className="flex flex-col gap-1 pt-1">
                  <h3 className="font-semibold">{step.title}</h3>
                  <p className="text-muted-foreground">{step.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>
      </main>
      <footer className="bg-primary text-primary-foreground">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-4 py-12 sm:px-8 md:flex-row md:items-center">
          <div className="flex flex-col gap-1">
            <h2 className="text-2xl font-semibold tracking-tight">
              Got a tool you rarely use?
            </h2>
            <p className="text-primary-foreground/80">
              List it for your neighbors. You approve every request.
            </p>
          </div>
          <div className="text-foreground">
            <EntryButton variant="outline" size="lg" />
          </div>
        </div>
      </footer>
    </>
  )
}
