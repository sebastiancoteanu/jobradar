import {and,gt,isNull,sql} from 'drizzle-orm'
import {jobs as listings} from './schema.ts'
import {z} from 'zod'
import type {Posting} from './ashby.ts'
import type {DB} from './db.ts'

export const filters=z.object({
 country:z.literal('RO').default('RO'), remoteOnly:z.literal(true).default(true),
 role:z.string().optional(),company:z.string().optional(),stack:z.array(z.string()).default([]),
 minAnnualEur:z.number().nonnegative().optional(),
 categories:z.array(z.enum(['confirmed','review'])).default(['confirmed','review']),
 since:z.string().datetime({offset:true}).optional(),limit:z.number().int().min(1).max(50).default(20),
 cursor:z.string().base64url().optional()
}).strict()

export function assess(j:Posting){
 const {location,descriptionPlain:text}=j
 const restrictions=text.replace(/\b(?:retirement plan|401\(k\))[^.\n]{0,60}\(US only\)/gi,'')
 if(j.isRemote===false || /hybrid|onsite|on-site/i.test(j.workplaceType||location)
 || /^(Remote, )?(USA|APAC|AMER|Japan|London UK|Bay Area.*|.*, US)$/i.test(location)
 || /\bUS only|must be based in the US|hybrid in Bucharest/i.test(restrictions)) return null
 const local=/^(Remote, )?Romania$/i.test(location) && j.isRemote===true
 const band=text.match(/^Romania (?:annual gross base salary|gross base salary per year): EUR ([\d,]+)\s*[-–]\s*([\d,]+)$/im)
 const [low,high]=band?.slice(1).map(n=>Number(n.replaceAll(',','')))??[]
 const valid=local && band && low>0 && high>=low
 const stack=['React','TypeScript','Node.js','Go','Temporal','PostgreSQL','ClickHouse','accessibility']
 .filter(s=>new RegExp('\\b'+s.replace('.','\\.')+'\\b',s==='Go'?'':'i').test(text))
 return {category:valid?'confirmed':'review',location,stack,
 eligibility:local?'Remote explicit în România':'De verificat pentru România',
 salary:valid?{evidence:band[0],minAnnualEur:low,maxAnnualEur:high}:null,
 contract:j.employmentType??null}
}

export async function search(db:DB,input:unknown){
 const f=filters.parse(input)
 const after=f.cursor?Buffer.from(f.cursor,'base64url').toString():''
 const rows=await db.orm.select().from(listings).where(and(
  isNull(listings.closed),gt(listings.url,after),
  f.since ? sql`coalesce(${listings.published},${listings.firstSeen}) >= ${f.since}::timestamptz` : undefined
 )).orderBy(listings.url)
 const jobs=[]
 for(const row of rows){
  if(!'supabase'.includes(f.company?.toLowerCase()??'') ||
    !row.title.toLowerCase().includes(f.role?.toLowerCase()??'')) continue
  const info=assess(row.raw)
  if(!info || !f.categories.some(c=>c===info.category) ||
    !f.stack.every(term=>row.raw.descriptionPlain.toLowerCase().includes(term.toLowerCase()))) continue
  if(f.minAnnualEur!==undefined && (!info.salary || info.salary.minAnnualEur<f.minAnnualEur)) continue
  jobs.push({company:'Supabase',title:row.title,url:row.url,publishedAt:row.published,firstSeenAt:row.firstSeen,...info})
  if(jobs.length>f.limit) break
 }
 const [status]=await db.query(`SELECT (SELECT status FROM runs ORDER BY id DESC LIMIT 1) AS latest,
 max(finished) FILTER(WHERE status='complete') AS last_success FROM runs`)
 return {source:'Ashby / Supabase',status,jobs:jobs.slice(0,f.limit),
 nextCursor:jobs.length>f.limit?Buffer.from(jobs[f.limit-1].url).toString('base64url'):null}
}
