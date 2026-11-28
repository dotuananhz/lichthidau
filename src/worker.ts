// Điểm vào của Worker: web Astro (fetch) + job đồng bộ dữ liệu (scheduled).
import { handle } from "@astrojs/cloudflare/handler";
import { COMPETITIONS } from "./lib/competitions";
import { pruneOldMatches, pruneSyncRuns, runLogged, tasksFor, type Task } from "./lib/sync";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * POST /admin/sync?task=recent|upcoming|past|standings|all  (header: Authorization: Bearer <ADMIN_TOKEN>)
 * Dùng để nạp dữ liệu lần đầu, không phải chờ tới 3h sáng. "all" chạy hết, cách nhau 7 giây
 * để không vượt 10 request/phút.
 */
async function adminSync(request: Request, env: Env): Promise<Response> {
  if (request.method !== "POST") return new Response("Method Not Allowed", { status: 405 });
  if (!env.ADMIN_TOKEN || request.headers.get("Authorization") !== `Bearer ${env.ADMIN_TOKEN}`) {
    return new Response("Unauthorized", { status: 401 });
  }
  const which = new URL(request.url).searchParams.get("task") ?? "recent";
  const tasks: Task[] =
    which === "all"
      ? [{ kind: "recent" }, { kind: "upcoming" }, { kind: "past" }, ...COMPETITIONS.map((c) => ({ kind: "standings" as const, code: c.code }))]
      : which === "past"
        ? [{ kind: "past" }]
      : which === "standings"
        ? COMPETITIONS.map((c) => ({ kind: "standings" as const, code: c.code }))
        : which === "upcoming"
          ? [{ kind: "upcoming" }]
          : [{ kind: "recent" }];
  const results = [];
  for (const [i, task] of tasks.entries()) {
    if (i > 0) await sleep(7000);
    results.push(await runLogged(env.DB, env.FOOTBALL_DATA_TOKEN, task, new Date(), env.FOOTBALL_DATA_URL));
  }
  return Response.json(results);
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === "/admin/sync") return adminSync(request, env);
    return handle(request, env, ctx);
  },

  async scheduled(controller, env, ctx) {
    const now = new Date(controller.scheduledTime);
    for (const task of tasksFor(now)) {
      await runLogged(env.DB, env.FOOTBALL_DATA_TOKEN, task, now, env.FOOTBALL_DATA_URL);
    }
    if (now.getUTCHours() === 20 && now.getUTCMinutes() === 30) {
      ctx.waitUntil(Promise.all([pruneSyncRuns(env.DB), pruneOldMatches(env.DB)]));
    }
  },
} satisfies ExportedHandler<Env>;
