import MailComposer from 'nodemailer/lib/mail-composer/index.js'

export interface SimpleEmailContent {
  subject?: string
  text?: string
  html?: string
  attachments?: Array<{
    filename?: string
    contentType?: string
    rawContent?: string | Buffer
    contentDisposition?: string
    contentId?: string
  }>
}

/**
 * Build a raw RFC822 MIME Buffer from SESv2 Simple email content using mail-composer
 */
export async function buildRawMime(
  from: string,
  to: string[],
  cc: string[] | undefined,
  bcc: string[] | undefined,
  replyTo: string[] | undefined,
  simple: SimpleEmailContent
): Promise<Buffer> {
  const mailOptions: Record<string, any> = {
    from,
    to,
    subject: simple.subject || '',
    text: simple.text,
    html: simple.html,
  }

  if (cc && cc.length > 0) mailOptions.cc = cc
  if (bcc && bcc.length > 0) mailOptions.bcc = bcc
  if (replyTo && replyTo.length > 0) mailOptions.replyTo = replyTo

  if (simple.attachments && simple.attachments.length > 0) {
    mailOptions.attachments = simple.attachments.map((att) => {
      let content: Buffer | string = ''
      if (att.rawContent) {
        content = Buffer.isBuffer(att.rawContent)
          ? att.rawContent
          : Buffer.from(att.rawContent, 'base64')
      }
      return {
        filename: att.filename,
        contentType: att.contentType,
        content,
        encoding: 'base64',
        contentDisposition: att.contentDisposition
          ? att.contentDisposition.toLowerCase()
          : 'attachment',
        cid: att.contentId,
      }
    })
  }

  const composer = new MailComposer(mailOptions)
  return new Promise((resolve, reject) => {
    composer.compile().build((err: Error | null, message: Buffer) => {
      if (err) {
        reject(err)
      } else {
        resolve(message)
      }
    })
  })
}
