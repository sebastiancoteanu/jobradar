import {eq,sql} from 'drizzle-orm'
import {events,runs,jobs as listings} from './schema.ts'
import {parseBoard,fetchBoard,type Posting} from './lib/board.ts'
export {endpoint,type Posting} from './lib/board.ts'
import type {DB} from './db.ts'

export async function sync(db:DB,load:()=>Promise<unknown>=fetchBoard){
 const {query}=db
 try{
  const jobs=parseBoard(await load())
  const urls=jobs.map(j=>j.jobUrl)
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
