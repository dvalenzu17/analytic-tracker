/**
 * Statjot track.js snippet
 * No cookies. No localStorage. No fingerprinting.
 * Session ID: in-memory only, scoped to tab lifetime.
 *
 * Usage: <script defer src="/track.js" data-site="pk_xxx"></script>
 * API:   statjot('pageview') | statjot('event', name, props?)
 */

type EventProperties = Record<string, string | number | boolean>

interface QueuedEvent {
  public_key: string
  type: 'pageview' | 'custom' | 'scroll'
  url: string
  referrer: string
  session_id: string
  properties?: EventProperties
  timestamp: string
}

const SESSION_ID =
  typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2) + Date.now().toString(36)

let PUBLIC_KEY = ''
let ENDPOINT = ''
const queue: QueuedEvent[] = []
let flushTimer: ReturnType<typeof setInterval> | null = null

// ---------------------------------------------------------------------------
// Scroll depth tracking
// ---------------------------------------------------------------------------
let maxScrollPct = 0
let scrollTrackedUrl = ''

function updateScrollDepth() {
  if (!scrollTrackedUrl) return
  const scrolled = window.scrollY + window.innerHeight
  const total = Math.max(document.documentElement.scrollHeight, 1)
  const pct = Math.min(100, Math.round((scrolled / total) * 100))
  if (pct > maxScrollPct) maxScrollPct = pct
}

function sendScrollDepth(url: string, depth: number) {
  if (!PUBLIC_KEY || depth === 0) return
  const event: QueuedEvent = {
    public_key: PUBLIC_KEY,
    type: 'scroll',
    url,
    referrer: '',
    session_id: SESSION_ID,
    properties: { scroll_depth: depth },
    timestamp: new Date().toISOString(),
  }
  const body = JSON.stringify(event)
  if (typeof navigator !== 'undefined' && navigator.sendBeacon) {
    navigator.sendBeacon(ENDPOINT, new Blob([body], { type: 'text/plain' }))
  }
}

function resetScrollTracking() {
  if (scrollTrackedUrl && maxScrollPct > 0) {
    sendScrollDepth(scrollTrackedUrl, maxScrollPct)
  }
  maxScrollPct = 0
  scrollTrackedUrl = location.href
}

// ---------------------------------------------------------------------------
// Core event pipeline
// ---------------------------------------------------------------------------
function currentUrl(): string {
  return location.href
}

function currentReferrer(): string {
  return document.referrer ?? ''
}

function buildEvent(type: 'pageview' | 'custom', props?: EventProperties): QueuedEvent {
  return {
    public_key: PUBLIC_KEY,
    type,
    url: currentUrl(),
    referrer: currentReferrer(),
    session_id: SESSION_ID,
    properties: props,
    timestamp: new Date().toISOString(),
  }
}

function flush() {
  if (!queue.length || !PUBLIC_KEY) return
  const events = queue.splice(0, queue.length)
  const body = JSON.stringify(events.length === 1 ? events[0] : events)

  if (typeof navigator !== 'undefined' && navigator.sendBeacon) {
    navigator.sendBeacon(ENDPOINT, new Blob([body], { type: 'text/plain' }))
  } else {
    fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain' },
      body,
      keepalive: true,
    }).catch(() => {/* silent fail */})
  }
}

function enqueue(event: QueuedEvent) {
  queue.push(event)
  if (queue.length >= 10) flush()
}

function trackPageview() {
  resetScrollTracking()
  enqueue(buildEvent('pageview'))
}

function trackEvent(name: string, props?: EventProperties) {
  enqueue(buildEvent('custom', { name, ...props }))
}

// ---------------------------------------------------------------------------
// SPA navigation interception
// ---------------------------------------------------------------------------
function patchHistory() {
  const original = {
    pushState: history.pushState.bind(history),
    replaceState: history.replaceState.bind(history),
  }

  history.pushState = function (...args) {
    original.pushState(...args)
    trackPageview()
  }

  history.replaceState = function (...args) {
    original.replaceState(...args)
  }

  window.addEventListener('popstate', () => trackPageview())
}

// ---------------------------------------------------------------------------
// Flush on visibility change / page unload
// ---------------------------------------------------------------------------
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') {
    sendScrollDepth(scrollTrackedUrl, maxScrollPct)
    flush()
  }
})

window.addEventListener('pagehide', () => {
  sendScrollDepth(scrollTrackedUrl, maxScrollPct)
  flush()
})

window.addEventListener('scroll', updateScrollDepth, { passive: true })

// ---------------------------------------------------------------------------
// Public API: statjot('pageview') | statjot('event', name, props?)
// ---------------------------------------------------------------------------
declare global {
  function statjot(command: 'pageview'): void
  function statjot(command: 'event', name: string, props?: EventProperties): void
}

function statjot(command: string, name?: string, props?: EventProperties) {
  if (!PUBLIC_KEY) return
  if (command === 'pageview') trackPageview()
  else if (command === 'event' && name) trackEvent(name, props)
}

// Expose globally
;(window as unknown as Record<string, unknown>).statjot = statjot

// ---------------------------------------------------------------------------
// Auto-initialize from data-site attribute
// ---------------------------------------------------------------------------
function init(publicKey: string, endpoint?: string) {
  if (PUBLIC_KEY) return // already initialised
  if (localStorage.getItem('statjot_ignore') === 'true') return

  PUBLIC_KEY = publicKey
  ENDPOINT = endpoint ?? 'https://statjot.com/api/ingest'

  scrollTrackedUrl = location.href

  trackPageview()
  patchHistory()

  if (!flushTimer) {
    flushTimer = setInterval(flush, 2000)
  }
}

const script = document.currentScript as HTMLScriptElement | null
const siteKey = script?.getAttribute('data-site') ?? ''
const apiEndpoint = script?.getAttribute('data-api') ?? undefined

if (siteKey) {
  init(siteKey, apiEndpoint)
}
