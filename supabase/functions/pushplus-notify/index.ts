// Supabase Edge Function: pushplus-notify
// 监听 Supabase Database Webhook（flea_wants / flea_messages INSERT）并通过 PushPlus 推送微信提醒给管理员。
// 安全机制：
//   1. PUSHPLUS_TOKEN 与 WEBHOOK_SECRET 均从 Supabase 云端 Secrets 读取，严禁硬编码；
//   2. 校验请求头 x-webhook-secret，未通过直接返回 401；
//   3. 零第三方依赖，可直接在 Supabase Dashboard 网页编辑器部署，也可通过 CLI 部署。

const SITE_URL = "https://henanmaosf.github.io/shiwuji/";
const PUSHPLUS_API = "https://www.pushplus.plus/send";
const DEDUP_WINDOW_MS = 3000; // 过滤与 flea_wants 同秒（3 秒内）写入的首条重复买方消息

interface WebhookPayload {
  type?: string;
  table?: string;
  schema?: string;
  record?: Record<string, unknown>;
}

function escapeHtml(input: unknown): string {
  return String(input ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatModuleName(mod: unknown): string {
  if (mod === "goods") return "朋友圈小集市";
  if (mod === "skills") return "巧手相助";
  return "好物相赠";
}

function formatTimeCN(ts?: unknown): string {
  const n = Number(ts) || Date.now();
  try {
    return new Intl.DateTimeFormat("zh-CN", {
      timeZone: "Asia/Shanghai",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    }).format(new Date(n));
  } catch {
    return new Date(n).toISOString();
  }
}

async function fetchTableRow(
  table: string,
  id: string,
): Promise<Record<string, unknown> | null> {
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceKey =
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ||
    Deno.env.get("SUPABASE_ANON_KEY");
  if (!supabaseUrl || !serviceKey || !id) return null;

  const url = `${supabaseUrl}/rest/v1/${encodeURIComponent(table)}?id=eq.${encodeURIComponent(id)}&select=id,data,created_at&limit=1`;
  try {
    const res = await fetch(url, {
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
      },
    });
    if (!res.ok) return null;
    const rows = await res.json();
    return Array.isArray(rows) && rows.length > 0 ? rows[0] : null;
  } catch (err) {
    console.warn(`[pushplus-notify] fetchTableRow(${table}, ${id}) failed:`, err);
    return null;
  }
}

async function shouldIncludePushContent(): Promise<boolean> {
  const cfgRow = await fetchTableRow("flea_escrow", "sys_admin_config");
  const cfgData =
    cfgRow && cfgRow.data && typeof cfgRow.data === "object"
      ? (cfgRow.data as Record<string, unknown>)
      : null;
  return cfgData?.pushIncludeContent === true;
}

async function sendPushPlus(
  token: string,
  title: string,
  htmlContent: string,
): Promise<{ ok: boolean; status: number; body: unknown }> {
  const res = await fetch(PUSHPLUS_API, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      token,
      title,
      content: htmlContent,
      template: "html",
    }),
  });
  let body: unknown = null;
  try {
    body = await res.json();
  } catch {
    body = await res.text().catch(() => "");
  }
  const code =
    body && typeof body === "object" && "code" in body
      ? Number((body as { code: unknown }).code)
      : res.status;
  return { ok: res.ok && code === 200, status: res.status, body };
}

function buildHtmlCard(
  badge: string,
  badgeColor: string,
  rows: Array<[string, string]>,
): string {
  const rowsHtml = rows
    .map(
      ([k, v]) =>
        `<p style="margin:6px 0;font-size:14px;line-height:1.6;color:#2c241d;"><strong style="color:#6b5e52;">${escapeHtml(k)}：</strong>${v}</p>`,
    )
    .join("");
  return [
    `<div style="font-family:-apple-system,BlinkMacSystemFont,'PingFang SC',sans-serif;padding:12px 14px;background:#faf6f0;border-radius:10px;border:1px solid #e7dccd;">`,
    `<div style="display:inline-block;padding:2px 10px;border-radius:999px;background:${badgeColor};color:#fff;font-size:12px;font-weight:600;margin-bottom:8px;">${escapeHtml(badge)}</div>`,
    rowsHtml,
    `<div style="margin-top:12px;padding-top:10px;border-top:1px dashed #dfd2c0;">`,
    `<a href="${SITE_URL}" style="display:inline-block;padding:8px 16px;background:#b85d2b;color:#fff;text-decoration:none;border-radius:999px;font-size:13px;font-weight:600;">👉 点击打开安诺兑处理</a>`,
    `</div>`,
    `</div>`,
  ].join("");
}

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ ok: false, error: "Method Not Allowed" }), {
      status: 405,
      headers: { "Content-Type": "application/json" },
    });
  }

  // 1. 校验自定义 Webhook Secret
  const expectedSecret = (Deno.env.get("WEBHOOK_SECRET") || "").trim();
  const incomingSecret = (req.headers.get("x-webhook-secret") || "").trim();
  if (!expectedSecret) {
    console.error("[pushplus-notify] Missing WEBHOOK_SECRET env var");
    return new Response(
      JSON.stringify({ ok: false, error: "Server missing WEBHOOK_SECRET" }),
      { status: 500, headers: { "Content-Type": "application/json" } },
    );
  }
  if (!incomingSecret || incomingSecret !== expectedSecret) {
    return new Response(JSON.stringify({ ok: false, error: "Unauthorized" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  // 2. 读取 PushPlus Token（若未配置或被清空，优雅跳过以便临时关闭推送）
  const pushToken = (Deno.env.get("PUSHPLUS_TOKEN") || "").trim();
  if (!pushToken) {
    console.warn("[pushplus-notify] PUSHPLUS_TOKEN is empty; skip sending.");
    return new Response(
      JSON.stringify({ ok: true, skipped: true, reason: "missing_pushplus_token" }),
      { status: 200, headers: { "Content-Type": "application/json" } },
    );
  }

  // 3. 解析 Webhook 载荷
  let payload: WebhookPayload;
  try {
    payload = await req.json();
  } catch {
    return new Response(JSON.stringify({ ok: false, error: "Invalid JSON" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const eventType = String(payload.type || "").toUpperCase();
  const table = String(payload.table || "");
  const record = payload.record || {};

  if (eventType !== "INSERT") {
    return new Response(
      JSON.stringify({ ok: true, skipped: true, reason: `ignore_event_${eventType}` }),
      { status: 200, headers: { "Content-Type": "application/json" } },
    );
  }

  // 4. 场景 A：flea_wants 新增（新买方问询）
  if (table === "flea_wants") {
    const data =
      record.data && typeof record.data === "object"
        ? (record.data as Record<string, unknown>)
        : record;
    const itemId = String(data.itemId || "");
    const buyerName = String(data.buyerName || "热心邻里");
    const note = String(data.note || "（买方未填写留言）");
    const createdAt = data.createdAt || record.created_at;

    const [itemRow, includeContent] = await Promise.all([
      itemId ? fetchTableRow("flea_items", itemId) : Promise.resolve(null),
      shouldIncludePushContent(),
    ]);
    const itemData =
      itemRow && itemRow.data && typeof itemRow.data === "object"
        ? (itemRow.data as Record<string, unknown>)
        : {};
    const itemTitle = String(itemData.title || itemId || "未命名物品");
    const sellerName = String(itemData.sellerName || "未登记");
    const modName = formatModuleName(itemData.module);
    const priceNum = Number(itemData.price ?? 0);
    const priceLabel = priceNum > 0 ? `¥${priceNum}` : "免费/议价";

    const title = `【安诺兑 · 新买方问询】${itemTitle}`;
    const rows: Array<[string, string]> = includeContent
      ? [
          ["专区 / 商品", `${escapeHtml(modName)} · <strong>${escapeHtml(itemTitle)}</strong>（${escapeHtml(priceLabel)}）`],
          ["卖家称呼", `<strong>${escapeHtml(sellerName)}</strong>`],
          ["买家称呼", escapeHtml(buyerName)],
          ["首条留言", escapeHtml(note)],
          ["触发时间", escapeHtml(formatTimeCN(createdAt))],
        ]
      : [
          ["专区 / 商品", `${escapeHtml(modName)} · <strong>${escapeHtml(itemTitle)}</strong>（${escapeHtml(priceLabel)}）`],
          ["卖家称呼", `<strong>${escapeHtml(sellerName)}</strong>`],
          ["事件提醒", "收到 1 条新买方问询，请打开安诺兑查看详情并通知卖家"],
          ["触发时间", escapeHtml(formatTimeCN(createdAt))],
        ];
    const html = buildHtmlCard("新买方问询 · 请及时通知卖家", "#b85d2b", rows);

    const result = await sendPushPlus(pushToken, title, html);
    return new Response(
      JSON.stringify({
        ok: result.ok,
        scene: "flea_wants",
        pushIncludeContent: includeContent,
        pushplus: result.body,
      }),
      {
        status: result.ok ? 200 : 502,
        headers: { "Content-Type": "application/json" },
      },
    );
  }

  // 5. 场景 B：flea_messages 新增（后续私聊消息 / 系统交易状态变更）
  if (table === "flea_messages") {
    const senderRole = String(record.sender_role || "");
    const senderName = String(record.sender_name || (senderRole === "seller" ? "卖方" : "买方"));
    const content = String(record.content || "");
    const itemId = String(record.item_id || "");
    const threadId = String(record.thread_id || "");
    const msgCreatedAt = Number(record.created_at) || Date.now();

    // 防重复：买方提交意向时会在同毫秒写入 flea_wants 和首条 flea_messages，过滤该首条避免重复推 2 条
    if (senderRole === "buyer" && threadId) {
      const wantRow = await fetchTableRow("flea_wants", threadId);
      if (wantRow) {
        const wantData =
          wantRow.data && typeof wantRow.data === "object"
            ? (wantRow.data as Record<string, unknown>)
            : {};
        const wantTs = Number(wantData.createdAt || wantRow.created_at || 0);
        if (wantTs > 0 && Math.abs(msgCreatedAt - wantTs) <= DEDUP_WINDOW_MS) {
          return new Response(
            JSON.stringify({
              ok: true,
              skipped: true,
              reason: "duplicate_initial_want_message",
            }),
            { status: 200, headers: { "Content-Type": "application/json" } },
          );
        }
      }
    }

    const [itemRow, includeContent] = await Promise.all([
      itemId ? fetchTableRow("flea_items", itemId) : Promise.resolve(null),
      shouldIncludePushContent(),
    ]);
    const itemData =
      itemRow && itemRow.data && typeof itemRow.data === "object"
        ? (itemRow.data as Record<string, unknown>)
        : {};
    const itemTitle = String(itemData.title || itemId || "未命名物品");
    const sellerName = String(itemData.sellerName || "未登记");
    const modName = formatModuleName(itemData.module);

    const isSystem = senderRole === "system";
    const roleLabel =
      senderRole === "seller" ? "卖方" : senderRole === "buyer" ? "买方" : "系统";
    const title = isSystem
      ? `【安诺兑 · 交易状态变更】${itemTitle}`
      : `【安诺兑 · 新私聊消息】${itemTitle}`;
    const rows: Array<[string, string]> = isSystem
      ? [
          ["专区 / 商品", `${escapeHtml(modName)} · <strong>${escapeHtml(itemTitle)}</strong>`],
          ["卖家称呼", `<strong>${escapeHtml(sellerName)}</strong>`],
          ["变更事件", escapeHtml(content)],
          ["触发时间", escapeHtml(formatTimeCN(msgCreatedAt))],
        ]
      : includeContent
        ? [
            ["专区 / 商品", `${escapeHtml(modName)} · <strong>${escapeHtml(itemTitle)}</strong>`],
            ["卖家称呼", `<strong>${escapeHtml(sellerName)}</strong>`],
            ["发送方", `${escapeHtml(roleLabel)} · ${escapeHtml(senderName)}`],
            ["消息内容", escapeHtml(content)],
            ["触发时间", escapeHtml(formatTimeCN(msgCreatedAt))],
          ]
        : [
            ["专区 / 商品", `${escapeHtml(modName)} · <strong>${escapeHtml(itemTitle)}</strong>`],
            ["卖家称呼", `<strong>${escapeHtml(sellerName)}</strong>`],
            ["事件提醒", `收到 1 条新私聊消息（${escapeHtml(roleLabel)}发出），请打开安诺兑查看`],
            ["触发时间", escapeHtml(formatTimeCN(msgCreatedAt))],
          ];
    const html = buildHtmlCard(
      isSystem ? "交易状态变更提醒" : `新私聊消息（${roleLabel}发出）`,
      isSystem ? "#2b593f" : "#3b6ea5",
      rows,
    );

    const result = await sendPushPlus(pushToken, title, html);
    return new Response(
      JSON.stringify({
        ok: result.ok,
        scene: isSystem ? "flea_messages_system" : "flea_messages_chat",
        pushIncludeContent: includeContent,
        pushplus: result.body,
      }),
      {
        status: result.ok ? 200 : 502,
        headers: { "Content-Type": "application/json" },
      },
    );
  }

  return new Response(
    JSON.stringify({ ok: true, skipped: true, reason: `ignore_table_${table}` }),
    { status: 200, headers: { "Content-Type": "application/json" } },
  );
});
