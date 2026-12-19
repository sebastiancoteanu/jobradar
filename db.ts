import {drizzle as postgres} from 'drizzle-orm/node-postgres'
import {drizzle as local} from 'drizzle-orm/pglite'
import {PGlite} from '@electric-sql/pglite'
import pg from 'pg'
import {readFileSync} from 'node:fs'

export async function connect(url=process.env.DATABASE_URL) {
  const client=url ? new pg.Client({connectionString:url}) : new PGlite(process.env.DATA_DIR || '.data')
  if(client instanceof pg.Client) await client.connect()
  const query=async(sql:string,args:unknown[]=[])=>{
    if(client instanceof pg.Client) return (await client.query(sql,args)).rows
    return (await client.query<Record<string,any>>(sql,args)).rows
  }
  const close=()=>client instanceof pg.Client ? client.end() : client.close()
  const migrate=async()=>{
    const sql=['001','002'].map(id=>readFileSync(process.cwd()+'/migrations/'+id+'.sql','utf8')).join('\n')
    if(client instanceof pg.Client) await client.query(sql)
    else await client.exec(sql)
  }
  const orm=client instanceof pg.Client ? postgres(client) : local(client)
  return {query,close,migrate,orm}
}
export type DB=Awaited<ReturnType<typeof connect>>
