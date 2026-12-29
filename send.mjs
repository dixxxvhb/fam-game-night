// Delivers sealed notifications that are due. No secrets here: every body is encrypted for one phone, and nothing is printed about it.
import fs from 'node:fs'
const q = JSON.parse(fs.readFileSync('queue.json', 'utf8'))
const sent = fs.existsSync('sent.json') ? JSON.parse(fs.readFileSync('sent.json', 'utf8')) : {}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const LOOK = Number(process.env.LOOK_MIN ?? 13) * 60000
const start = Date.now()
let bad = 0
for (const n of q.sort((a, b) => a.at - b.at)) {
  if (sent[n.at] || Date.now() - n.at > n.ttl * 1000) continue
  if (n.at > start + LOOK) break
  if (n.at > Date.now()) await sleep(n.at - Date.now())
  let code = 0
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch(n.url, { method: 'POST', body: Buffer.from(n.body, 'base64'), headers: { TTL: String(n.ttl), Urgency: 'high', Authorization: n.auth, 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream' } })
      code = r.status
    } catch { code = -1 }
    if ((code >= 200 && code < 300) || [400, 403, 404, 410, 413].includes(code)) break
    await sleep(3000)
  }
  console.log(new Date(n.at).toISOString(), 'late by', Math.round((Date.now() - n.at) / 1000), 's, status', code)
  if (code >= 200 && code < 300) { sent[n.at] = Date.now(); fs.writeFileSync('sent.json', JSON.stringify(sent, null, 1)) } else bad++
}
if (bad) process.exitCode = 1
