declare namespace Cloudflare {
  interface Env {
    DB: D1Database
    STAT_LIMIT?: RateLimit
    REVIEW_LIMIT?: RateLimit
    ASSETS: Fetcher
    SAUNA_ADMIN_KEY?: string
    EMAIL?: SendEmail
    SCANDICA_MAIL_FROM?: string
  }
}
declare module "*.css"
declare module "*.html" { const html:string; export default html }
