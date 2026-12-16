// Supabase Edge Function: push-notify
// Dipanggil trigger database saat ada pesan teman baru (friend_messages) atau ajakan main (invites),
// lalu mengirim notifikasi FCM ke semua perangkat milik penerima.
// Android (FCM): secret FCM_SERVICE_ACCOUNT. iPad/iPhone/browser (Web Push): VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT.
// Keduanya: WEBHOOK_SECRET.
import { createClient } from "npm:@supabase/supabase-js@2";
import { SignJWT, importPKCS8 } from "npm:jose@5";
import { buildPushPayload } from "npm:@block65/webcrypto-web-push@2";

const GAMES: Record<string, string> = {
  mono: "Monopoli", ludo: "Ludo", ut: "Ular Tangga", uno: "WAUNO", wano: "Wano & Allwa",
  catur: "Cawatur", cong: "Congklawa", bil: "Walliard", bnt: "Bentengan",
};
const sa = JSON.parse(Deno.env.get("FCM_SERVICE_ACCOUNT") ?? "{}");
const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

const VAPID = {
  subject: Deno.env.get("VAPID_SUBJECT") ?? "https://allwapolyapp.vercel.app",
  publicKey: Deno.env.get("VAPID_PUBLIC_KEY") ?? "",
  privateKey: Deno.env.get("VAPID_PRIVATE_KEY") ?? "",
};

let cached: { t: string; exp: number } | null = null;
async function accessToken(): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  if (cached && cached.exp - 60 > now) return cached.t;
  const key = await importPKCS8(sa.private_key, "RS256");
  const jwt = await new SignJWT({ scope: "https://www.googleapis.com/auth/firebase.messaging" })
    .setProtectedHeader({ alg: "RS256", typ: "JWT" })
    .setIssuer(sa.client_email).setAudience("https://oauth2.googleapis.com/token")
    .setIssuedAt(now).setExpirationTime(now + 3600).sign(key);
  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: jwt }),
  });
  const j = await r.json();
  if (!j.access_token) throw new Error("Gagal ambil token FCM: " + JSON.stringify(j));
  cached = { t: j.access_token, exp: now + (j.expires_in ?? 3600) };
  return cached.t;
}

async function sendOne(token: string, title: string, body: string, data: Record<string, string>, tag: string, ttl: string) {
  const r = await fetch(`https://fcm.googleapis.com/v1/projects/${sa.project_id}/messages:send`, {
    method: "POST",
    headers: { Authorization: "Bearer " + (await accessToken()), "Content-Type": "application/json" },
    body: JSON.stringify({ message: {
      token, notification: { title, body }, data,
      android: { priority: "HIGH", ttl, notification: { channel_id: "chat", tag, sound: "default" } },
    } }),
  });
  if (!r.ok) {
    const t = await r.text();
    if (r.status === 404 || /UNREGISTERED|INVALID_ARGUMENT/.test(t)) await db.from("push_tokens").delete().eq("token", token);
    console.error("FCM", r.status, t.slice(0, 300));
  }
}

async function sendWeb(sub: { endpoint: string; p256dh: string; auth: string }, payload: unknown, ttl: number) {
  try {
    const msg = await buildPushPayload(
      { data: JSON.stringify(payload), options: { ttl, urgency: "high" } },
      { endpoint: sub.endpoint, expirationTime: null, keys: { p256dh: sub.p256dh, auth: sub.auth } },
      VAPID,
    );
    const r = await fetch(sub.endpoint, msg);
    if (r.status === 404 || r.status === 410) await db.from("web_push_subs").delete().eq("endpoint", sub.endpoint);
    else if (!r.ok) console.error("WebPush", r.status, (await r.text()).slice(0, 200));
  } catch (e) {
    console.error("WebPush gagal", e);
  }
}

Deno.serve(async (req) => {
  if (req.headers.get("x-webhook-secret") !== Deno.env.get("WEBHOOK_SECRET")) return new Response("forbidden", { status: 403 });
  try {
    const p = await req.json();
    if (p.type !== "INSERT" || !p.record) return new Response("ignored");
    const rec = p.record;
    let to: string, title: string, body: string, data: Record<string, string>, tag: string, ttl: string;
    if (p.table === "friend_messages") {
      const { data: pr } = await db.from("profiles").select("display_name").eq("uid", rec.from_uid).maybeSingle();
      const name = pr?.display_name ?? "Teman";
      to = rec.to_uid; title = "💬 " + name; body = String(rec.body).slice(0, 120);
      data = { type: "chat", from_uid: rec.from_uid, name }; tag = "chat-" + rec.from_uid; ttl = "86400s";
    } else if (p.table === "invites") {
      const g = GAMES[rec.game] ?? String(rec.game ?? "game");
      to = rec.to_uid; title = "🎮 Ajakan main!"; body = `${rec.from_name ?? "Temanmu"} mengajak main ${g}`;
      data = { type: "invite", game: String(rec.game ?? ""), code: String(rec.code ?? "") }; tag = "invite-" + (rec.id ?? ""); ttl = "180s";
    } else return new Response("ignored");
    const { data: toks } = await db.from("push_tokens").select("token").eq("uid", to);
    const { data: subs } = VAPID.publicKey && VAPID.privateKey
      ? await db.from("web_push_subs").select("endpoint,p256dh,auth").eq("uid", to)
      : { data: [] as { endpoint: string; p256dh: string; auth: string }[] };
    const ttlSec = parseInt(ttl) || 86400;
    await Promise.all([
      ...(toks ?? []).map((t) => sendOne(t.token, title, body, data, tag, ttl)),
      ...(subs ?? []).map((s) => sendWeb(s, { title, body, tag, data }, ttlSec)),
    ]);
    return new Response("ok " + (toks?.length ?? 0) + "/" + (subs?.length ?? 0));
  } catch (e) {
    console.error(e);
    return new Response("error", { status: 500 });
  }
});
