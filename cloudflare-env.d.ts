declare namespace Cloudflare {
  interface Env {
    DB: D1Database
    ASSETS: Fetcher
    SAUNA_ADMIN_KEY?: string
    EMAIL?: SendEmail
    SCANDICA_MAIL_FROM?: string
  }
}
declare module "*.css"
