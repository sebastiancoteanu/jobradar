import {eq,sql} from 'drizzle-orm'
import {events,runs,jobs as listings} from './schema.ts'
import {z} from 'zod'
import type {DB} from './db.ts'

export const endpoint='https://api.ashbyhq.com/posting-api/job-board/supabase?includeCompensation=true'
const posting=z.object({
 jobUrl:z.string().regex(/^https:\/\/jobs\.ashbyhq\.com\/supabase\/[\w-]+$/),
 title:z.string().min(1), location:z.string(), isListed:z.boolean(),
 isRemote:z.boolean().nullish(), publishedAt:z.string().datetime({offset:true}).nullish(),
 descriptionPlain:z.string(), workplaceType:z.string().nullish()
}).passthrough()
export type Posting=z.infer<typeof posting>

export async function sync(db:DB,load=async():Promise<unknown>=>{
 const response=await fetch(endpoint,{signal:AbortSignal.timeout(30000)})
 if(!response.ok) throw Error('Ashby HTTP '+response.status)
 return response.json()
}){
 const {query}=db
 try{
  const result=z.object({jobs:z.array(posting).min(1),hasMore:z.literal(false).optional()}).parse(await load())
  const jobs=result.jobs.filter(j=>j.isListed)
  const urls=jobs.map(j=>j.jobUrl)
  if(!jobs.length || new Set(urls).size!==urls.length) throw Error('Snapshot invalid')
  await query('BEGIN')
  await query('LOCK TABLE jobs IN SHARE ROW EXCLUSIVE MODE')
  const event=async(url:string,kind:string,snapshot:Posting)=>
   db.orm.insert(events).values({url,kind,snapshot})
  for(const job of jobs){
   const [old]=await db.orm.select({
    closed:listings.closed,
    changed:sql<boolean>`${listings.raw} <> ${JSON.stringify(job)}::jsonb`
   }).from(listings).where(eq(listings.url,job.jobUrl))
   const values={title:job.title,raw:job,published:job.publishedAt?new Date(job.publishedAt):null}
   await db.orm.insert(listings).values({url:job.jobUrl,...values}).onConflictDoUpdate({
    target:listings.url,set:{...values,lastSeen:sql`now()`,missed:0,closed:null}
   })
   const kind=!old?'discovered':old.closed?'reopened':old.changed?'updated':null
   if(kind) await event(job.jobUrl,kind,job)
  }
  const missing=await query(`UPDATE jobs SET missed=missed+1,
    closed=CASE WHEN missed>=1 THEN now() END
    WHERE closed IS NULL AND NOT(url=ANY($1::text[])) RETURNING *`,[urls])
  for(const row of missing) if(row.closed) await event(row.url,'closed',row.raw)
  const [run]=await db.orm.insert(runs).values({
   status:'complete',requests:1,listings:jobs.length
  }).returning()
  await query('COMMIT')
  return run
 }catch(error){
  await query('ROLLBACK')
  await db.orm.insert(runs).values({status:'failed',requests:1})
  throw error
 }
}
