import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { MemoryStorage } from '@maildev/core'
import { SMTPServer } from '../server.js'

const SAMPLE_EML = [
  'From: sender@example.com',
  'To: recipient@example.com',
  'Subject: Test SES Ingest',
  'Message-ID: <ses-ingest-test@example.com>',
  'Date: Mon, 27 Jul 2026 19:46:05 +0000',
  'MIME-Version: 1.0',
  'Content-Type: text/plain; charset=utf-8',
  '',
  'Hello from SES ingestion test',
  '',
].join('\r\n')

describe('ingestRawEmail', () => {
  let mailDir: string
  let storage: MemoryStorage
  let server: SMTPServer

  beforeEach(async () => {
    mailDir = await mkdtemp(join(tmpdir(), 'maildev-ingest-'))
    storage = new MemoryStorage()
    await storage.initialize()
    server = new SMTPServer({ storage, mailDir })
  })

  afterEach(async () => {
    await rm(mailDir, { recursive: true, force: true })
    await server.stop()
  })

  it('ingests raw email into storage and emits new event', async () => {
    const events: any[] = []
    server.on('new', (email) => {
      events.push(email)
    })

    const id = await server.ingestRawEmail(Buffer.from(SAMPLE_EML), {
      from: 'sender@example.com',
      to: ['recipient@example.com'],
    })

    expect(typeof id).toBe('string')
    expect(id.length).toBeGreaterThan(0)

    const stored = await storage.getById(id)
    expect(stored).toBeDefined()
    expect(stored?.subject).toBe('Test SES Ingest')
    expect(stored?.envelope.from.address).toBe('sender@example.com')
    expect(stored?.envelope.to[0]?.address).toBe('recipient@example.com')

    expect(events).toHaveLength(1)
    expect(events[0].id).toBe(id)
  })
})
