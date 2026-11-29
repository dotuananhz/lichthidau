// Worker entry point: serves the Astro site (fetch) and runs the data sync (scheduled).
import { handle } from "@astrojs/cloudflare/handler";
import { COMPETITIONS } from "@/lib/competitions";
import { pruneOldMatches, pruneSyncRuns, runLogged, tasksFor, type Task } from "@/lib/sync";

/** Canonical host; the old host permanently redirects here so existing links keep working. */
const CANONICAL_HOST = "lichthidau.dtanh.com";
const LEGACY_HOSTS = new Set(["xemgihomnay.dtanh.com"]);

/** Pause between tasks of a manual sync, to stay under the API limit of 10 requests per minute. */
const MANUAL_SYNC_GAP_MS = 7_000;

const standingsTasks = (): Task[] => COMPETITIONS.map((c) => ({ kind: "standings", code: c.code }));

/** Task lists accepted by POST /admin/sync?task=…; unknown values fall back to "recent". */
const MANUAL_TASKS: Record<string, () => Task[]> = {
  recent: () => [{ kind: "recent" }],
  upcoming: () => [{ kind: "upcoming" }],
  past: () => [{ kind: "past" }],
  standings: standingsTasks,
  all: () => [{ kind: "recent" }, { kind: "upcoming" }, { kind: "past" }, ...standingsTasks()],
};

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function isAuthorized(request: Request, env: Env): boolean {
  return !!env.ADMIN_TOKEN && request.headers.get("Authorization") === `Bearer ${env.ADMIN_TOKEN}`;
}

/**
 * POST /admin/sync?task=recent|upcoming|past|standings|all
 * Header: Authorization: Bearer <ADMIN_TOKEN>
 * Loads data on demand (e.g. right after deploying) instead of waiting for the nightly cron.
 */
async function adminSync(request: Request, env: Env): Promise<Response> {
  if (request.method !== "POST") return new Response("Method Not Allowed", { status: 405 });
  if (!isAuthorized(request, env)) return new Response("Unauthorized", { status: 401 });

  const which = new URL(request.url).searchParams.get("task") ?? "recent";
  const tasks = (MANUAL_TASKS[which] ?? MANUAL_TASKS.recent)();

  const results = [];
  for (const [index, task] of tasks.entries()) {
    if (index > 0) await sleep(MANUAL_SYNC_GAP_MS);
    results.push(await runLogged(env.DB, env.FOOTBALL_DATA_TOKEN, task, new Date(), env.FOOTBALL_DATA_URL));
  }
  return Response.json(results);
}

/** Daily cleanup slot: 20:30 UTC, after the nightly sync tasks have finished. */
const isCleanupMinute = (now: Date) => now.getUTCHours() === 20 && now.getUTCMinutes() === 30;

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (LEGACY_HOSTS.has(url.hostname)) {
      url.protocol = "https:";
      url.hostname = CANONICAL_HOST;
      return Response.redirect(url.toString(), 301);
    }
    if (url.pathname === "/admin/sync") return adminSync(request, env);
    return handle(request, env, ctx);
  },

  async scheduled(controller, env, ctx) {
    const now = new Date(controller.scheduledTime);
    for (const task of tasksFor(now)) {
      await runLogged(env.DB, env.FOOTBALL_DATA_TOKEN, task, now, env.FOOTBALL_DATA_URL);
    }
    if (isCleanupMinute(now)) {
      ctx.waitUntil(Promise.all([pruneSyncRuns(env.DB), pruneOldMatches(env.DB)]));
    }
  },
} satisfies ExportedHandler<Env>;
