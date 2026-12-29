import { clerkMiddleware } from "@clerk/nextjs/server"

const PUBLIC_PATH = "/"

// Convenience only: signed-out visitors go straight to sign-in, on every page
// but the public one. The pages hold no member data. Access to it is enforced
// inside the Convex functions.
export default clerkMiddleware(async (auth, request) => {
  if (request.nextUrl.pathname === PUBLIC_PATH) return
  const { isAuthenticated, redirectToSignIn } = await auth()
  if (!isAuthenticated) return redirectToSignIn({ returnBackUrl: request.url })
})

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
}
