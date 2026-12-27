// Redacts provider API-key material that could leak into error messages /
// causes before any event leaves the server. BYOK app: never ship a user's key
// to Sentry. Used in beforeSend + beforeSendSpan on every Sentry config.

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type SentryEvent = any;
type SpanLike = { name: string; attributes: Record<string, unknown> };

const KEY_PATTERNS: RegExp[] = [
  /AIza[0-9A-Za-z_\-]{20,}/g, // Google / Gemini
  /sk-or-[A-Za-z0-9_\-]{20,}/g, // OpenRouter
  /gsk_[A-Za-z0-9]{20,}/g, // Groq
  /sk-[A-Za-z0-9_\-]{20,}/g, // OpenAI-style (incl. sk-proj-, sk-ant-)
  /Bearer\s+[A-Za-z0-9._\-]{20,}/g, // auth headers
];

function redact(s: string): string {
  let out = s;
  for (const re of KEY_PATTERNS) out = out.replace(re, "[REDACTED_KEY]");
  return out;
}

// Redacts every string inside a nested value, in place. Only used on parts of
// the event that the SDK has already normalized (plain, depth-limited copies).
function redactDeep(value: unknown, seen = new WeakSet<object>()): unknown {
  if (typeof value === "string") return redact(value);
  if (!value || typeof value !== "object" || seen.has(value)) return value;
  seen.add(value);
  const obj = value as Record<string, unknown>;
  for (const k of Object.keys(obj)) obj[k] = redactDeep(obj[k], seen);
  return value;
}

// Streamed spans (Sentry v11) never pass through beforeSend. Redact keys and
// drop query strings, which can carry license refs or reset tokens.
export function scrubSpan<T extends SpanLike>(span: T): T {
  try {
    span.name = redact(span.name);
    for (const [k, v] of Object.entries(span.attributes ?? {})) {
      if (/(^|\.)url\.query$|^http\.(query|fragment)$|^url\.fragment$/.test(k)) {
        delete span.attributes[k];
      } else if (typeof v === "string") {
        span.attributes[k] = redact(
          /^(https?:\/)?\//.test(v) ? v.replace(/[?#].*$/, "") : v,
        );
      } else {
        span.attributes[k] = redactDeep(v);
      }
    }
  } catch {
    /* scrubbing must never throw */
  }
  return span;
}

export function scrubEvent(event: SentryEvent): SentryEvent {
  try {
    // Never send request bodies/headers/cookies (may carry sensitive data).
    if (event.request) {
      delete event.request.data;
      delete event.request.cookies;
      delete event.request.headers;
    }
    if (event.message) event.message = redact(String(event.message));
    for (const ex of event.exception?.values ?? []) {
      if (ex.value) ex.value = redact(String(ex.value));
    }
    // Breadcrumbs include captured console.* output, which repeats raw errors.
    redactDeep(event.breadcrumbs);
    redactDeep(event.extra);
    redactDeep(event.contexts);
  } catch {
    /* scrubbing must never throw */
  }
  return event;
}
