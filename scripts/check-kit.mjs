// Local preflight for the seed kit. No network access or third-party packages.
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'

const root = new URL('../', import.meta.url)
const read = path => readFileSync(new URL(path, root))
const text = path => read(path).toString('utf8').replaceAll('\r\n','\n')
const json = path => JSON.parse(text('examples/' + path + '.json'))
const unique = xs => assert.equal(new Set(xs).size, xs.length, 'Duplicate record ID')
const assets = {
  'relay.svg':'cd08366dc12d9093da8d707bdb3c65f0594d6171bea041de30cafb2fd731d844',
  'covers.webp':'420fb2f21baa6e55f67a2f48896a35c992c0af1195c0982519c077551a6674c0',
  'bangkok.webp':'bf092a1e9781d8a694d2619dc3ddc1a02ad275e3efd1754223ba7856d347980b',
}
for(const [name,digest] of Object.entries(assets)) {
  assert.equal(createHash('sha256').update(read('public/'+name)).digest('hex'),digest,name)
}
const prompt=text('docs/thailabx-relay-full-prompt-v4.md')
assert.ok(prompt.includes(text('public/relay.svg')))
assert.equal([...prompt.matchAll(/^## [0-9]+\./gm)].length,13)
for (const file of ['AGENTS.md','docs/environment.th.md','START-HERE.md']) assert.ok(text(file).length>250)
const env=text('.env.example').split('\n').filter(l=>l&&!l.startsWith('#'))
assert.deepEqual(env,['NEXT_PUBLIC_RELAY_MODE=demo','APP_ORIGIN=http://localhost:3000','NEXT_PUBLIC_SUPABASE_URL=','NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=','EMAIL_MODE=preview','RESEND_API_KEY=','RESEND_FROM=alerts@notify.thailabx.com','NOTIFICATION_TO='])
assert.ok(prompt.includes(env.join('\n')))
const policy=json('notification-policy')
assert.equal(policy.mode,'preview')
assert.equal(policy.timezone,'Asia/Bangkok')
assert.deepEqual(policy.events.map(e=>e.type),['run.failed','approval.requested','usage.threshold','mcp.disconnected','run.succeeded'])
assert.deepEqual(policy.events.map(e=>e.email),[true,true,true,true,false])
assert.deepEqual(policy.events[2].thresholds,[80,100])
for (const e of policy.events) assert.ok(prompt.includes(e.type))
assert.ok(prompt.includes('https://relay.thailabx.com'))
assert.ok(prompt.includes('thailabx-relay'))
assert.ok(text('.gitignore').split('\n').includes('.env*'))
console.log('Notification policy OK | 5 events | preview only')
const {models}=json('model-catalog')
const {servers}=json('mcp-catalog')
unique(models.map(m=>m.id))
unique(servers.map(s=>s.id))
assert.equal(new Set(models.flatMap(m=>m.capabilities)).size,10)
assert.equal(models.length,11)
assert.equal(servers.length,5)
assert.ok(servers.every(s=>s.transport==='mock'))
const tools=servers.flatMap(s=>s.tools.map(t=>t.id))
unique(tools)
const sizes={coding:7,video:8,research:5,blank:0}
for(const [id,count] of Object.entries(sizes)){
  const f=json('factories/'+id)
  assert.equal(f.id,id)
  assert.equal(f.mode,'demo')
  assert.equal(f.stages.length,count)
  unique(f.widgets.map(w=>w.id))
  let row=0
  for(const w of f.widgets){
    assert.ok(Number.isInteger(w.desktopSpan)&&w.desktopSpan>0)
    row+=w.desktopSpan
    assert.ok(row<=12,'Widget overflow')
    if(row===12)row=0
  }
  assert.equal(row,0)
  const prior=new Set()
  for(const s of f.stages){
    assert.ok(!prior.has(s.id))
    assert.ok(s.dependsOn.every(dep=>prior.has(dep)),'Missing dependency or cycle in '+s.id)
    if(s.kind==='model') assert.ok(models.some(m=>m.id===s.modelId&&m.capabilities.includes(s.operation)),'Model mismatch '+s.id)
    if(s.kind==='mcp') assert.ok(tools.includes(s.operation),'Unknown mock tool '+s.operation)
    prior.add(s.id)
  }
}
const video=json('factories/video')
assert.deepEqual(video.scenes.map(x=>[x.startSec,x.endSec]),[[0,4],[4,11],[11,20]])
assert.equal(video.scenes.at(-1).endSec,video.durationSec)
const {runs}=json('recent-runs')
unique(runs.map(r=>r.id))
assert.equal(runs.length,4)
for(const r of runs) {
  assert.ok(r.completedStages<=sizes[r.factoryId])
  if(r.state==='succeeded')assert.equal(r.completedStages,sizes[r.factoryId])
}
console.log('Relay kit OK | 3 assets | 3 factories + blank | 11 models | 5 mock servers | 4 runs | 20s timeline')
console.log('Demo configuration has no credentials. This is a fixture check only.')
