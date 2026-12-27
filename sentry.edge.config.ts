import * as Sentry from "@sentry/nextjs";
import { DATA_COLLECTION } from "@/lib/observability/sentry-data";
import { scrubEvent, scrubSpan } from "@/lib/observability/sentry-scrub";

// Edge runtime (middleware). Same hardening as the server config.
Sentry.init({
  dsn: process.env.SENTRY_DSN,
  environment: process.env.VERCEL_ENV ?? process.env.NODE_ENV ?? "development",
  tracesSampleRate: process.env.NODE_ENV === "development" ? 1.0 : 0.1,
  dataCollection: DATA_COLLECTION,
  beforeSend: scrubEvent,
  beforeSendSpan: scrubSpan,
});
