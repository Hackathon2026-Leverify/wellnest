import { connectApp } from "@/lib/server/auth";

/** The Windows app swaps its code for a session here. Its answer sets the same cookie as a normal sign-in. */
export async function POST(request: Request) {
  // Web pages can't add this header to a request to another site, so no page can sign someone in to a different account.
  if (request.headers.get("x-deskbloom-app") !== "1") return new Response(null, { status: 403 });
  const { code, verifier } = await request.json().catch(() => ({})) ?? {};
  if (typeof code !== "string" || typeof verifier !== "string" || code.length > 100 || verifier.length > 100) return new Response(null, { status: 400 });
  try {
    return new Response(null, { status: (await connectApp(code, verifier)) ? 204 : 410 });
  } catch (e) {
    console.error("App sign-in error:", e instanceof Error ? e.message : e);
    return new Response(null, { status: 503 });
  }
}
