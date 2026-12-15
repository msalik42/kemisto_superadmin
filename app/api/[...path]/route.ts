import { NextRequest } from "next/server";
export const runtime = "nodejs";
async function forward(
  req: NextRequest,
  { params }: { params: Promise<{ path: string[] }> },
) {
  const { path } = await params;
  const route = path.join("/");
  if (
    !/^platform\/(auth\/(login|logout|me|forgot-password|reset-password|change-password)|state|commands|businesses|subdomain)$/.test(
      route,
    ) &&
    !/^platform\/partner-applications(?:\/[0-9a-fA-F-]{36})?$/.test(route) &&
    !/^platform\/qr-codes(?:\/(?:print|[2-9A-HJ-NP-Z]{10}(?:\/(?:history|artwork))?))?$/.test(
      route,
    ) &&
    route !== "public/partner-locations"
  )
    return Response.json({ message: "Endpoint not found." }, { status: 404 });
  const origin = process.env.SUPERADMIN_ORIGIN;
  if (!origin)
    return Response.json(
      { message: "Admin origin is not configured." },
      { status: 503 },
    );
  if (
    !["GET", "HEAD"].includes(req.method) &&
    req.headers.get("origin") !== origin
  )
    return Response.json(
      { message: "Untrusted request origin." },
      { status: 403 },
    );
  try {
    const upstream = await fetch(
      (process.env.API_URL || "http://127.0.0.1:4000") +
        "/" +
        route +
        req.nextUrl.search,
      {
        method: req.method,
        headers: {
          "Content-Type": "application/json",
          Origin: origin,
          Cookie: (req.headers.get("cookie") || "")
            .split(";")
            .map((s) => s.trim())
            .filter(
              (s) =>
                s.startsWith("kemisto_platform=") ||
                s.startsWith("__Host-kemisto_platform="),
            )
            .join("; "),
        },
        body: ["GET", "HEAD"].includes(req.method)
          ? undefined
          : await req.text(),
        cache: "no-store",
        signal: AbortSignal.timeout(
          route.endsWith("qr-codes/print") ? 120000 : 30000,
        ),
      },
    );
    const headers = new Headers({
      "Content-Type":
        upstream.headers.get("content-type") || "application/json",
      "Cache-Control": "no-store",
    });
    const disposition = upstream.headers.get("content-disposition");
    if (disposition) headers.set("Content-Disposition", disposition);
    for (const cookie of upstream.headers.getSetCookie())
      headers.append("Set-Cookie", cookie);
    return new Response(upstream.body, { status: upstream.status, headers });
  } catch {
    return Response.json(
      { message: "Could not connect to the API. Please try again." },
      { status: 503 },
    );
  }
}
export const GET = forward,
  POST = forward,
  PUT = forward,
  DELETE = forward,
  PATCH = forward;
