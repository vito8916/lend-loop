/** HMAC-SHA256 helpers shared by the outbound webhook and the inbound HTTP endpoints. */
const MAX_SKEW_SECONDS = 5 * 60
const encoder = new TextEncoder()

function importKey(secret: string) {
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  )
}

export async function sign(secret: string, message: string) {
  const signature = await crypto.subtle.sign(
    "HMAC",
    await importKey(secret),
    encoder.encode(message)
  )
  return Array.from(new Uint8Array(signature), (byte) =>
    byte.toString(16).padStart(2, "0")
  ).join("")
}

/**
 * Inbound signatures cover `timestamp.METHOD.path.body`, so a captured request
 * can't be replayed later or against another endpoint.
 */
export async function verifyRequest(
  secret: string,
  request: Request,
  body: string
) {
  const timestamp = request.headers.get("x-lendloop-timestamp") ?? ""
  const signature = request.headers.get("x-lendloop-signature") ?? ""
  if (!/^\d{1,12}$/.test(timestamp) || !/^[0-9a-f]{64}$/.test(signature)) {
    return false
  }
  if (Math.abs(Date.now() / 1000 - Number(timestamp)) > MAX_SKEW_SECONDS) {
    return false
  }
  const path = new URL(request.url).pathname
  const bytes = Uint8Array.from(signature.match(/../g)!, (h) => parseInt(h, 16))
  // subtle.verify compares in constant time.
  return crypto.subtle.verify(
    "HMAC",
    await importKey(secret),
    bytes,
    encoder.encode(`${timestamp}.${request.method}.${path}.${body}`)
  )
}
