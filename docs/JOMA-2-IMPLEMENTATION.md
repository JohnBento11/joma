# JOMA 2.0 — Attention Intelligence

## Product boundary
Medicsys is the source of record. JOMA is a read-only attention assistant that surfaces operational risk and context from authorized ticket data. It does not change or close Medicsys tickets.

## Implemented in the feature branch
- Corporate home shows attention-first cards and an optional one-at-a-time focus view.
- Alerts are derived from the existing deterministic `analyzeTicketQueue` engine.
- Priority maps existing levels: critical → immediate, warning → anticipated, missing confirmed window → review.
- Cards display original ticket excerpts only when source data is available; analysis summaries are never labeled as original quotations.
- Session-only dismissal does not persist or mutate any ticket.
- Existing task management remains accessible.
- Regression tests cover prioritization, evidence origin, non-alert cases and stable alert identity.
- CI runs the test suite and TypeScript verification.

## Known limitations
- This is not a new LLM model or an independently trained AI.
- Evidence provenance is best-effort; it must be expanded to structured source offsets and precise finding-to-source associations before audit-grade claims.
- Alert dismissal is local to the current page session; it is not persistent acknowledgment.
- Change detection and operational memory are not implemented.
- Mobile Safari cinematic video and real-device behavior remain unverified.
- The production build, deployment and security review must be validated before merge.
- No external Medicsys integration was added.

## Next safe phases
1. Validate CI results, run a production build with authorized non-production configuration, fix failures.
2. Introduce typed evidence spans into the existing analysis engine and add false-positive/negative tests.
3. Design a non-destructive alert snapshot model and verify Supabase RLS before any migration.
4. Improve focus UI, accessibility, and screen-reader announcements, then test on physical iOS.
5. Review the PR and approve deployment separately.

## Release gate
Do not merge to main or publish without verified tests, preview, authorization and a rollback plan.
