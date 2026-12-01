import { describe, it, expect } from 'vitest'
import { buildRawMime } from '../ses-mime.js'
import { parseEmailBuffer } from '@maildev/smtp'

describe('buildRawMime', () => {
  it('builds raw MIME for simple text email', async () => {
    const raw = await buildRawMime(
      'sender@example.com',
      ['recipient@example.com'],
      undefined,
      undefined,
      undefined,
      {
        subject: 'Hello World',
        text: 'This is test text body.',
      }
    )

    expect(Buffer.isBuffer(raw)).toBe(true)

    const parsed = await parseEmailBuffer(raw)
    expect(parsed.subject).toBe('Hello World')
    expect(parsed.from?.[0]?.address).toBe('sender@example.com')
    expect(parsed.to?.[0]?.address).toBe('recipient@example.com')
    expect(parsed.text).toContain('This is test text body.')
  })

  it('builds raw MIME with html and attachment', async () => {
    const raw = await buildRawMime(
      'sender@example.com',
      ['recipient@example.com'],
      undefined,
      undefined,
      undefined,
      {
        subject: 'HTML & Attachment',
        html: '<p>Hello HTML</p>',
        attachments: [
          {
            filename: 'hello.txt',
            contentType: 'text/plain',
            rawContent: Buffer.from('file content').toString('base64'),
          },
        ],
      }
    )

    const parsed = await parseEmailBuffer(raw)
    expect(parsed.subject).toBe('HTML & Attachment')
    expect(parsed.html).toContain('Hello HTML')
    expect(parsed.attachments).toHaveLength(1)
    expect(parsed.attachments?.[0]?.filename).toBe('hello.txt')
    expect(parsed.attachments?.[0]?.content?.toString()).toBe('file content')
  })
})
