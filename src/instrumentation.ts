import { registerOTel, OTLPHttpJsonTraceExporter } from '@vercel/otel';
import { FISimpleSpanProcessor, isFISpan } from '@traceai/vercel';
import { diag, DiagConsoleLogger, DiagLogLevel } from '@opentelemetry/api';
import type { ReadableSpan } from '@opentelemetry/sdk-trace-base';

export function register(): void {
  if ((globalThis as any).__OTEL_SETUP_DONE) return;
  (globalThis as any).__OTEL_SETUP_DONE = true;

  diag.setLogger(new DiagConsoleLogger(), DiagLogLevel.INFO);

  const serviceName = 'serverless-demo';
  const projectAttributes = {
    project_name: 'serverless-demo',
    project_type: 'observe',
  } as const;

  const fiApiKey = process.env.FI_API_KEY;
  const fiSecretKey = process.env.FI_SECRET_KEY;

  const spanProcessors: FISimpleSpanProcessor[] = [];

  if (fiApiKey && fiSecretKey) {
    spanProcessors.push(
      new FISimpleSpanProcessor({
        exporter: new OTLPHttpJsonTraceExporter({
          url: 'https://api.futureagi.com/tracer/v1/traces',
          headers: {
            'X-Api-Key': fiApiKey,
            'X-Secret-Key': fiSecretKey,
          },
        }),
        spanFilter: (() => {
          const parentIdsToInclude = new Set<string>();

          return (span: ReadableSpan) => {
            if (isFISpan(span)) {
              if (span.parentSpanId && span.parentSpanId !== '0000000000000000') {
                parentIdsToInclude.add(span.parentSpanId);
              }
              return true;
            }
            return parentIdsToInclude.has(span.spanContext().spanId);
          };
        })(),
      })
    );
  } else {
    diag.warn('FI_API_KEY or FI_SECRET_KEY not set. Skipping FI exporter setup.');
  }

  registerOTel({
    serviceName,
    attributes: projectAttributes,
    spanProcessors,
  });

  diag.info('Instrumentation complete using @vercel/otel exporter and FI span processor.');
}
