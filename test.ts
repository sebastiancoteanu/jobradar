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
