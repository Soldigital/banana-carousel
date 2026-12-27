import * as Sentry from "@sentry/nextjs";
import { DATA_COLLECTION } from "@/lib/observability/sentry-data";
import { scrubEvent, scrubSpan } from "@/lib/observability/sentry-scrub";

// Browser runtime. No Session Replay and no PII: this app has API-key input
// fields, and keeping the client lean matters for Core Web Vitals. Error +
// light tracing only. (Replay can be added later if needed.)
Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  environment: process.env.NODE_ENV,
  tracesSampleRate: process.env.NODE_ENV === "development" ? 1.0 : 0.1,
  dataCollection: DATA_COLLECTION,
  beforeSend: scrubEvent,
  beforeSendSpan: scrubSpan,
});

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
