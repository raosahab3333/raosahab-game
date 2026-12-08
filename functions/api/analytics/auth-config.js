import { jsonResponse } from "../../_lib/analytics.js";

// Public OAuth Client ID endpoint (never returns secrets)
export async function onRequestGet(context) {
  const { env } = context;
  const googleClientId = env && typeof env.GOOGLE_CLIENT_ID === "string" ? env.GOOGLE_CLIENT_ID.trim() : "";
  return jsonResponse({
    ok: true,
    googleEnabled: Boolean(googleClientId),
    googleClientId: googleClientId || "",
  });
}
