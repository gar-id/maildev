# Amazon SESv2 API

MailDev includes an optional, flag-gated **Amazon SESv2 API** compatible with
the AWS SDK for JavaScript v3 (`@aws-sdk/client-sesv2`), Boto3, and other
SESv2 clients.

---

## Enabling SESv2 Support

Enable the SESv2 endpoint by passing `--ses` to the CLI or setting `ses: { enabled: true }` programmatically.

### CLI

```bash
maildev --ses
```

### Programmatic API

```typescript
import { MailDev } from 'maildev'

const maildev = new MailDev({
  smtp: 1025,
  web: 1080,
  ses: true, // or via APIServerOptions { ses: { enabled: true } }
})

await maildev.start()
```

---

## Pointing Your SESv2 Client at MailDev

Configure your SESv2 client instance to target MailDev's web/API port (default `1080`) using the `endpoint` override:

```typescript
import { SESv2Client, SendEmailCommand } from "@aws-sdk/client-sesv2"

const client = new SESv2Client({
  region: "us-east-1",
  endpoint: "http://localhost:1080",
  // Dummy credentials required by AWS SDK even when MailDev has no auth
  credentials: {
    accessKeyId: "test",
    secretAccessKey: "test",
  },
})

await client.send(new SendEmailCommand({
  FromEmailAddress: "sender@example.com",
  Destination: {
    ToAddresses: ["recipient@example.com"],
  },
  Content: {
    Simple: {
      Subject: { Data: "Hello from SESv2" },
      Body: {
        Text: { Data: "This is a test email sent via SESv2 API." },
      },
    },
  },
}))
```

---

## Supported Operations

- **`SendEmail`** (`POST /v2/email/outbound-emails`):
  - `Content.Raw` (pre-built MIME message, base64-encoded)
  - `Content.Simple` (Subject, Text body, HTML body, and Attachments)
- **Configuration Sets**:
  - `CreateConfigurationSet` (`POST /v2/email/configuration-sets`)
  - `ListConfigurationSets` (`GET /v2/email/configuration-sets`)
  - `DeleteConfigurationSet` (`DELETE /v2/email/configuration-sets/:name`)

---

## Unsupported Operations

- Email templates (`Content.Template`)
- Identity, DKIM, or address verification
- Receiving emails via SES
- AWS SigV4 request signature verification (requests reaching MailDev are trusted unconditionally when enabled, identical to MailDev's unauthenticated SMTP behavior)
