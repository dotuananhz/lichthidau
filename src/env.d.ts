/// <reference types="astro/client" />
/// <reference types="@cloudflare/workers-types" />

// Binding và secret của Worker (xem wrangler.jsonc).
declare namespace Cloudflare {
  interface Env {
    DB: D1Database;
    ASSETS: Fetcher;
    FOOTBALL_DATA_TOKEN: string;
    ADMIN_TOKEN?: string;
    /** Chỉ dùng khi test với server giả; mặc định là https://api.football-data.org/v4 */
    FOOTBALL_DATA_URL?: string;
  }
}
interface Env extends Cloudflare.Env {}
