import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server"

const isMemberRoute = createRouteMatcher([
  "/tools(.*)",
  "/listings(.*)",
  "/requests(.*)",
  "/incoming(.*)",
  "/admin(.*)",
])

// Convenience only: this redirects signed-out visitors. Data access is
// enforced inside the Convex functions.
export default clerkMiddleware(async (auth, request) => {
  if (isMemberRoute(request)) await auth.protect()
})

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
}
