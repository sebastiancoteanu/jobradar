import {sql} from 'drizzle-orm'
import {bigserial,integer,jsonb,pgTable,text,timestamp} from 'drizzle-orm/pg-core'
import type {Posting} from './ashby.ts'

const instant=(name:string)=>timestamp(name,{withTimezone:true})
export const jobs=pgTable('jobs',{
  url:text('url').primaryKey(),
  title:text('title').notNull(),
  raw:jsonb('raw').$type<Posting>().notNull(),
  published:instant('published'),
  firstSeen:instant('first_seen').defaultNow(),
  lastSeen:instant('last_seen').defaultNow(),
  missed:integer('missed').default(0),
  closed:instant('closed')
})
export const events=pgTable('events',{
  id:bigserial('id',{mode:'bigint'}).primaryKey(),
  url:text('url').references(()=>jobs.url),
  kind:text('kind').notNull(),
  observed:instant('observed').defaultNow(),
  snapshot:jsonb('snapshot').$type<Posting>().notNull()
})
export const runs=pgTable('runs',{
  id:bigserial('id',{mode:'number'}).primaryKey(),
  finished:instant('finished').default(sql`clock_timestamp()`),
  status:text('status').notNull(),
  requests:integer('requests').notNull(),
  listings:integer('listings')
})
