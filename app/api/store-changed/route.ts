// 점주가 상호·업종·동네를 바꾸면 운영자에게 웹 푸시로 알린다 (Vercel 서버)
// Supabase 함수 claim_store_change_targets 가 '내 가게·아직 안 알린 30분 안의 변경 기록'을 꺼내
// 운영자 기기 알림 주소와 함께 돌려준다. 알림 글은 DB 기록으로만 만든다 (13_store_edit.sql).

import { createClient } from "@supabase/supabase-js";
import webpush from "web-push";
import { LEGAL } from "@/lib/legal";
import { categoryOf, type Category } from "@/lib/types";

export const runtime = "nodejs";

interface Change {
  field: "name" | "category" | "area";
  from: string | null;
  to: string | null;
}
interface Target {
  endpoint: string;
  p256dh: string;
  auth: string;
  store_name: string;
  changes: Change[];
}

const FIELD = { name: "상호", category: "업종", area: "동네" } as const;
const show = (c: Change, v: string | null) => (v == null ? "없음" : c.field === "category" ? (categoryOf(v as Category)?.label ?? v) : v);

function json(body: unknown, status = 200) {
  return Response.json(body, { status });
}

export async function POST(req: Request) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const vapidPublic = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const vapidPrivate = process.env.VAPID_PRIVATE_KEY;
  if (!url || !key) return json({ error: "Supabase 환경변수가 없어요" }, 500);

  const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return json({ error: "로그인이 필요해요" }, 401);

  let storeId = "";
  try {
    storeId = String(((await req.json()) as { storeId?: string }).storeId ?? "");
  } catch {
    /* 아래에서 처리 */
  }
  if (!/^[0-9a-f-]{36}$/i.test(storeId)) return json({ error: "잘못된 요청이에요" }, 400);

  const supabase = createClient(url, key, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data, error } = await supabase.rpc("claim_store_change_targets", { p_store_id: storeId });
  if (error) return json({ error: error.message }, 403);
  const targets = (data ?? []) as Target[];
  if (targets.length === 0 || !vapidPublic || !vapidPrivate) return json({ sent: 0 });

  webpush.setVapidDetails(LEGAL.siteUrl, vapidPublic, vapidPrivate);
  const t0 = targets[0];
  const lines = t0.changes.map((c) => `${FIELD[c.field]} ${show(c, c.from)} → ${show(c, c.to)}`);
  const payload = JSON.stringify({
    title: `가게 정보 변경: ${t0.store_name}`,
    body: lines.join(" · "),
    url: "/admin",
  });

  const results = await Promise.allSettled(
    targets.map((t) =>
      webpush.sendNotification({ endpoint: t.endpoint, keys: { p256dh: t.p256dh, auth: t.auth } }, payload, {
        TTL: 60 * 60 * 24 * 3,
        urgency: "normal",
      })
    )
  );
  return json({ sent: results.filter((r) => r.status === "fulfilled").length });
}
