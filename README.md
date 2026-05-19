# statjot/tracker

The open-source tracking snippet powering [Statjot](https://statjot.com) — privacy-first product analytics for indie hackers.

![no cookies](https://img.shields.io/badge/no%20cookies-yes-38BDF8)
![size](https://img.shields.io/badge/gzipped-~1.2kb-38BDF8)
![GDPR](https://img.shields.io/badge/GDPR-by%20default-22C55E)
![license](https://img.shields.io/badge/license-MIT-0F172A)

---

## What it does

One script tag. No cookies. No localStorage. No fingerprinting. No PII ever leaves the browser.

- Tracks pageviews automatically, including SPAs (React, Next.js, Vue, Svelte)
- Tracks scroll depth per page
- Exposes a `statjot()` API for custom events
- Session ID lives in memory only — gone when the tab closes
- Respects `localStorage.setItem('statjot_ignore', 'true')` to opt out

---

## Install

```html
<script defer src="https://statjot.com/track.js" data-site="YOUR_PUBLIC_KEY"></script>
```

Get your public key from [statjot.com](https://statjot.com) after creating a site.

---

## Custom events

```js
// Track any user action
statjot('event', 'signup_complete')

// With properties
statjot('event', 'upgrade', { plan: 'indie', mrr: 9 })
statjot('event', 'cta_click', { button: 'get-started', location: 'hero' })
statjot('event', 'export_csv', { rows: 142 })
```

---

## Next.js / SPA usage

The snippet automatically intercepts `pushState` and `replaceState` for SPA route changes. For Next.js App Router, add it to your root layout:

```tsx
// app/layout.tsx
export default function RootLayout({ children }) {
  return (
    <html>
      <head>
        <script
          defer
          src="https://statjot.com/track.js"
          data-site="YOUR_PUBLIC_KEY"
        />
      </head>
      <body>{children}</body>
    </html>
  )
}
```

---

## Self-hosting

Point the snippet at your own ingest endpoint:

```html
<script
  defer
  src="https://statjot.com/track.js"
  data-site="YOUR_PUBLIC_KEY"
  data-api="https://your-domain.com/api/ingest"
></script>
```

---

## How privacy works

| What most tools do | What this snippet does |
|---|---|
| Store a persistent cookie | No cookies, ever |
| Fingerprint browser/IP | Never |
| Send IP to server | IP used only for country lookup, never stored |
| Use localStorage for identity | Session ID in memory only |
| Track across tabs/sessions | Each tab is a fresh session |

No consent banner required in most jurisdictions. GDPR-compliant by design.

---

## What gets tracked

```
{
  "type": "pageview" | "custom" | "scroll",
  "url": "https://yoursite.com/pricing",
  "referrer": "https://google.com",
  "session_id": "<random, in-memory UUID>",
  "properties": { ... },
  "timestamp": "2026-05-18T09:00:00.000Z"
}
```

No IP address. No user agent beyond what the server already sees. No email. No name. Nothing that identifies a person.

---

## Build from source

```bash
npm install
npm run build   # outputs track.js
```

---

## License

MIT. Use it, fork it, self-host it.

Built by [Daniel](https://statjot.com) — solo founder shipping from Panama.
