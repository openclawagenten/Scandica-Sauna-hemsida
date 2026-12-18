declare namespace Cloudflare {
  interface Env {
    DB: D1Database
    ASSETS: Fetcher
    SAUNA_ADMIN_KEY?: string
  }
}
declare module "*.css"
