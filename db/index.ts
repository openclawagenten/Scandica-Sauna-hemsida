import { env } from "cloudflare:workers";
import { drizzle } from "drizzle-orm/d1";
import * as schema from "./schema";

export function getDb() {
  if (!env.DB) {
    throw new Error(
      "Databasen DB är inte konfigurerad i Cloudflare Workers."
    );
  }

  return drizzle(env.DB, { schema });
}
