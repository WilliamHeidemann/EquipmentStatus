import { NextRequest } from "next/server";

async function proxy(request: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  const { path } = await context.params;
  const base = (process.env.EQUIPMENT_API_URL || "http://localhost:5153").replace(/\/$/, "");
  const url = new URL(`${base}/${path.map(encodeURIComponent).join("/")}`);
  url.search = request.nextUrl.search;
  try {
    const upstream = await fetch(url, {
      method: request.method,
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });
    return new Response(upstream.body, {
      status: upstream.status,
      headers: {
        "Content-Type": upstream.headers.get("content-type") ?? "application/json",
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return Response.json({ error: "The local equipment API is unavailable." }, { status: 502 });
  }
}

export const dynamic = "force-dynamic";
export const GET = proxy;
export const POST = proxy;
