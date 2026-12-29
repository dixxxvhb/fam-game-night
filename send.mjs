// Delivers sealed notifications that are due. No secrets here: every body is encrypted for one phone, and nothing is printed about it.
import fs from 'node:fs'
import { execSync } from 'node:child_process'
const q = JSON.parse(fs.readFileSync('queue.json', 'utf8'))
const sent = fs.existsSync('sent.json') ? JSON.parse(fs.readFileSync('sent.json', 'utf8')) : {}
const end = Date.now() + Number(process.env.LOOK_MIN ?? 330) * 60000
const sleep = (ms) => new Promise((r) => setTimeout(r, Math.max(0, ms)))
const dies = (n) => n.at + n.ttl * 1000
const due = (n) => Math.max(n.at, n.next || 0)
const left = () => q.filter((n) => !sent[n.at] && Math.max(Date.now(), due(n)) < dies(n)).sort((a, b) => due(a) - due(b))
const sh = (c) => { try { execSync(c, { stdio: 'pipe' }); return true } catch { return false } }
const record = (n, v) => {
  sent[n.at] = v
  fs.writeFileSync('sent.json', JSON.stringify(sent, null, 1))
  sh('git add sent.json && git commit -qm sent')
  for (let i = 0; i < 3 && !sh('git push -q'); i++) sh('git pull -q --rebase')
}
let bad = 0
for (let n; (n = left()[0]); ) {
  if (due(n) > end) { await sleep(end - Date.now()); break }
  await sleep(due(n) - Date.now())
  let code = -1
  try {
    const ttl = String(Math.max(60, Math.floor((dies(n) - Date.now()) / 1000)))
    const r = await fetch(n.url, { method: 'POST', signal: AbortSignal.timeout(20000), body: Buffer.from(n.body, 'base64'), headers: { TTL: ttl, Urgency: 'high', Authorization: n.auth, 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream' } })
    code = r.status
  } catch {}
  console.log(new Date(n.at).toISOString(), 'late by', Math.round((Date.now() - n.at) / 1000), 's, status', code)
  if (code >= 200 && code < 300) record(n, Date.now())
  else if ([400, 403, 404, 410, 413].includes(code)) { bad++; record(n, 'refused ' + code) }
  else n.next = Date.now() + Number(process.env.RETRY_MS ?? 60000)
}
if (left().length) fs.writeFileSync('more', '1')
if (bad) process.exitCode = 1
