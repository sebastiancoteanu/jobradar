import test from 'node:test'
import assert from 'node:assert/strict'
import {connect} from './db.ts'
import {sync} from './ashby.ts'
import {assess,search} from './search.ts'
import {Client} from '@modelcontextprotocol/sdk/client/index.js'
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js'
import {mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'

const job={jobUrl:'https://jobs.ashbyhq.com/supabase/test',title:'Senior Engineer',
 location:'Remote, Romania',isRemote:true,isListed:true,
 descriptionPlain:'React\nRomania annual gross base salary: EUR 42,000–58,000'}
test('eligibility and reported salary',()=>{
 assert.equal(assess(job)?.salary?.minAnnualEur,42000)
 assert.equal(assess(job)?.salary?.maxAnnualEur,58000)
 assert.equal(assess({...job,location:'Remote, USA'}),null)
 assert.equal(assess({...job,workplaceType:'Hybrid'}),null)
 assert.equal(assess({...job,location:'Remote, EMEA'})?.category,'review')
})

test('sincronizare, întrerupere, redeschidere și MCP stdio',async()=>{
 process.env.DATA_DIR=mkdtempSync(join(tmpdir(),'jobs-'))
 delete process.env.DATABASE_URL
 const db=await connect()
 let calls=0
 const load=async()=>{calls++;return {jobs:[job]}}
 try{
  await db.migrate()
  await sync(db,load)
  await sync(db,load)
  assert.equal((await db.query('SELECT * FROM events')).length,1)
  for(let i=0;i<10;i++) assert.equal((await search(db,{})).jobs.length,1)
  assert.equal((await search(db,{minAnnualEur:42000})).jobs.length,1)
  assert.equal((await search(db,{minAnnualEur:42001})).jobs.length,0)
  assert.equal(calls,2)
  const other=async()=>({jobs:[{...job,jobUrl:job.jobUrl+'2'}]})
  await sync(db,other)
  await assert.rejects(sync(db,async()=>({jobs:[job],hasMore:true})))
  const page=await search(db,{limit:1})
  assert.equal(page.status.latest,'failed')
  assert.ok(page.nextCursor)
  assert.equal((await search(db,{cursor:page.nextCursor})).jobs.length,1)
  await sync(db,other)
  assert.equal((await search(db,{})).jobs.length,1)
  await sync(db,load)
  assert.equal((await db.query("SELECT * FROM events WHERE kind='reopened'")).length,1)
 }finally{await db.close()}
 const client=new Client({name:'test',version:'1'})
 try{
  await client.connect(new StdioClientTransport({command:process.execPath,args:['--import','tsx','cli.ts','mcp'],
   env:{DATA_DIR:process.env.DATA_DIR}}))
  const result=await client.callTool({name:'search_jobs',arguments:{role:'Senior',limit:1}})
  assert.equal((result.structuredContent as {jobs:unknown[]}).jobs.length,1)
 }finally{await client.close()}
})

import {isOwner} from './lib/access.ts'
test('acces exclusiv pentru email confirmat',()=>{
 const user={email:'test@example.com',email_confirmed_at:'2026-01-01'}
 assert.ok(isOwner(user,user.email))
 assert.ok(!isOwner(user,'someone@example.com'))
 assert.ok(!isOwner(user))
 assert.ok(!isOwner({email:user.email},user.email))
 assert.ok(!isOwner(null,user.email))
})

import {dashboard} from './lib/dashboard.ts'
import {normalize,boards} from './lib/sources.ts'
test('beneficiile americane nu limitează eligibilitatea rolului',()=>{
 const descriptionPlain='Retirement plan + company match (US only)'
 assert.ok(assess({...job,descriptionPlain}))
 assert.equal(assess({...job,descriptionPlain:descriptionPlain+'\nUS only'}),null)
})
test('surse independente, linkuri, text, deduplicare și locație',async()=>{
 const lever={text:'Site Reliability Engineer',workplaceType:'remote',categories:{location:'Europe'},
 hostedUrl:'https://jobs.lever.co/offchainlabs/test',descriptionPlain:'Go',lists:[{text:'Skills',content:'<li>React</li>'}]}
 const gh={title:'Engineer',location:{name:'Romania'},absolute_url:'https://jobs.elastic.co/jobs?gh_jid=1',content:'&lt;p&gt;React &amp;amp; Go&lt;/p&gt;'}
 const {jobs,failed}=await dashboard(async ([,slug])=>{
 if(slug==='elastic')return {jobs:[gh,gh]}
 if(slug==='offchainlabs')return [lever,{...lever,hostedUrl:lever.hostedUrl+'2',categories:{location:'Canada'}}]
 if(slug==='supabase')return {jobs:[job]}
 throw Error('offline')
 })
 assert.deepEqual(failed,boards.filter(([,slug])=>!['supabase','elastic','offchainlabs'].includes(slug)).map(b=>b[2]))
 assert.deepEqual(jobs.map(j=>j.source),['Ashby','Greenhouse','Lever'])
 assert.equal(jobs[1].description,'React & Go')
 assert.ok(jobs[2].tech.includes('React'))
 assert.throws(()=>normalize(boards[5],[{...lever,hostedUrl:'https://example.com/'}]))
 await assert.rejects(dashboard(async()=>null))
})

import {publishedPay} from './lib/salary.ts'
test('salarii în anunț, fără beneficii sau finanțări',()=>{
 for(const value of ['326.400 Lei—516.400 Lei','€73.300—€115.900','$140,000 - $180,000 USD','48,000 USD to 70,000 USD','£65k','€55/hour']){
 assert.equal(publishedPay('Salary range for this role is:\n\n'+value),value)
 }
 assert.equal(publishedPay('Comp: $140,000 - $160,000 USD.'),'$140,000 - $160,000 USD')
 for(const text of ['Learning budget of 2,000USD','Over $1B raised','Competitive salary. We match up to $2000','Salary plus bonus of $500','Salary negotiable'])assert.equal(publishedPay(text),null)
})

test('catalog unic și validare a domeniilor pe companie',()=>{
 assert.equal(new Set(boards.map(([platform,slug])=>platform+'/'+slug)).size,boards.length)
 const railway=boards.find(b=>b[1]==='Railway')!
 const data={jobs:[{...job,jobUrl:job.jobUrl.replace('supabase','Railway')}]}
 assert.equal(normalize(railway,data).length,1)
 assert.throws(()=>normalize(boards[0],data))
 const stripe=boards.find(b=>b[1]==='stripe')!
 const gh={jobs:[{title:'Engineer',location:{name:'Remote'},content:'React',absolute_url:'https://stripe.com/jobs/search?gh_jid=1'}]}
 assert.equal(normalize(stripe,gh).length,1)
 assert.throws(()=>normalize(boards[3],gh))
})
