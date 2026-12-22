import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";

import type {Configuration} from "../lib/options"

export const requests=sqliteTable("forfragningar",{
  id:text("referens").primaryKey(),
  requestKey:text("request_id").notNull().unique(),
  mailStatus:text("mejlstatus",{enum:["sending","accepted","activation","failed","unknown","local"]}),
  mailAttempt:integer("mejlforsok"),
  created:integer("skapad").notNull(),
  model:integer("modell").notNull(),
  metal:integer("falsad_plat",{mode:"boolean"}).notNull(),
  fire:integer("vedeldad",{mode:"boolean"}).notNull(),
  configuration:text("utforande",{mode:"json"}).$type<Configuration>(),
  price:integer("grundpris_sek").notNull(),
  name:text("namn").notNull(),
  phone:text("telefon").notNull(),
  email:text("epost").notNull(),
  zip:text("postnummer").notNull(),
  message:text("meddelande").notNull(),
  secret:text("offertnyckel").unique(),
  extra:integer("tillval_sek"),
  shipping:integer("frakt_sek"),
  returns:integer("returfrakt_sek"),
  terms:text("leverans_och_villkor"),
  expires:text("giltig_till"),
  sent:integer("offert_skapad"),
  bought:integer("bestallning"),
  address:text("leveransadress")
});
export const withdrawals=sqliteTable('angermeddelanden',{
  id:text("kvitto").primaryKey(),
  ref:text("orderreferens").notNull(),
  name:text("namn").notNull(),
  email:text("epost").notNull(),
  created:integer("mottaget").notNull()
});
export type Inquiry=typeof requests.$inferSelect

export const feedback=sqliteTable("recensioner",{
  id:integer("id").primaryKey(),
  key:text("request_id").notNull().unique(),
  created:integer("mottaget").notNull(),
  rating:integer("betyg").notNull(),
  headline:text("rubrik").notNull(),
  comment:text("kommentar").notNull(),
  experienceDate:text("upplevelsedatum").notNull()
})
export type Feedback=Omit<typeof feedback.$inferSelect,"key">
