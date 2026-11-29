/// <reference types="astro/client" />
/// <reference types="@cloudflare/workers-types" />

// Worker bindings and secrets (see wrangler.jsonc).
declare namespace Cloudflare {
  interface Env {
    DB: D1Database;
    ASSETS: Fetcher;
    FOOTBALL_DATA_TOKEN: string;
    ADMIN_TOKEN?: string;
    /** Override for testing against a mock server; defaults to https://api.football-data.org/v4. */
    FOOTBALL_DATA_URL?: string;
  }
}
interface Env extends Cloudflare.Env {}
