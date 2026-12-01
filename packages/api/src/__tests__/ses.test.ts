import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { MemoryStorage } from '@maildev/core'
import { SMTPServer } from '@maildev/smtp'
import { APIServer } from '../server.js'

describe('SESv2 API', () => {
  let mailDir: string
  let storage: MemoryStorage
  let smtp: SMTPServer
  let api: APIServer
  let apiPort: number

  beforeEach(async () => {
    mailDir = await mkdtemp(join(tmpdir(), 'maildev-ses-api-'))
    storage = new MemoryStorage()
    await storage.initialize()
    smtp = new SMTPServer({ storage, mailDir, port: 0 })
    await smtp.start()

    api = new APIServer({
      storage,
      smtp,
      port: 0,
      ses: { enabled: true },
    })
    await api.start()
    apiPort = api.getPort()!
  })

  afterEach(async () => {
    await api.stop()
    await smtp.stop()
    await rm(mailDir, { recursive: true, force: true })
  })

  it('sends email via Content.Raw and returns MessageId', async () => {
    const rawMime = [
      'From: sender@example.com',
      'To: recipient@example.com',
      'Subject: Raw SESv2 Test',
      'MIME-Version: 1.0',
      'Content-Type: text/plain; charset=utf-8',
      '',
      'Raw body text',
      '',
    ].join('\r\n')

    const res = await fetch(`http://localhost:${apiPort}/v2/email/outbound-emails`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        FromEmailAddress: 'sender@example.com',
        Destination: { ToAddresses: ['recipient@example.com'] },
        Content: {
          Raw: {
            Data: Buffer.from(rawMime).toString('base64'),
          },
        },
      }),
    })

    expect(res.status).toBe(200)
    const json = await res.json() as any
    expect(json.MessageId).toBeDefined()

    const email = await storage.getById(json.MessageId)
    expect(email).toBeDefined()
    expect(email?.subject).toBe('Raw SESv2 Test')
    expect(email?.text).toContain('Raw body text')
  })

  it('sends email via Content.Simple with text and html', async () => {
    const res = await fetch(`http://localhost:${apiPort}/v2/email/outbound-emails`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        FromEmailAddress: 'sender@example.com',
        Destination: { ToAddresses: ['recipient@example.com'] },
        Content: {
          Simple: {
            Subject: { Data: 'Simple SESv2 Test' },
            Body: {
              Text: { Data: 'Hello text' },
              Html: { Data: '<p>Hello html</p>' },
            },
          },
        },
      }),
    })

    expect(res.status).toBe(200)
    const json = await res.json() as any
    expect(json.MessageId).toBeDefined()

    const email = await storage.getById(json.MessageId)
    expect(email?.subject).toBe('Simple SESv2 Test')
    expect(email?.text).toContain('Hello text')
    expect(email?.html).toContain('Hello html')
  })

  it('manages configuration sets', async () => {
    // Create
    const createRes = await fetch(`http://localhost:${apiPort}/v2/email/configuration-sets`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ConfigurationSetName: 'my-config-set' }),
    })
    expect(createRes.status).toBe(200)

    // List
    const listRes = await fetch(`http://localhost:${apiPort}/v2/email/configuration-sets`)
    expect(listRes.status).toBe(200)
    const listJson = await listRes.json() as any
    expect(listJson.ConfigurationSets).toEqual([{ ConfigurationSetName: 'my-config-set' }])

    // Delete
    const delRes = await fetch(`http://localhost:${apiPort}/v2/email/configuration-sets/my-config-set`, {
      method: 'DELETE',
    })
    expect(delRes.status).toBe(200)

    // List empty
    const listRes2 = await fetch(`http://localhost:${apiPort}/v2/email/configuration-sets`)
    const listJson2 = await listRes2.json() as any
    expect(listJson2.ConfigurationSets).toEqual([])
  })
})
