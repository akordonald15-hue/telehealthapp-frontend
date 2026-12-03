export const dynamic = "force-dynamic";

export function GET() {
  const enabled = process.env.CARETEKK_WEB_PUSH_ENABLED === "true"
    && Boolean(process.env.CARETEKK_BFF_PROXY_SECRET) && Boolean(process.env.VAPID_PUBLIC_KEY);
  return Response.json({ enabled, publicKey: enabled ? process.env.VAPID_PUBLIC_KEY : null }, {
    headers: { "cache-control": "no-store" },
  });
}
