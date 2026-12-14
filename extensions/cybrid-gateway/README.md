# Cybrid Agentic gateway — foundation v0.1

Status: reference contract and unit tests, not a deployed API. Preserve the upstream engine and license. No customer records, secrets, hosted workspace IDs or business-specific files belong in this public fork.

## Architecture
Customer UI (Lovable or native clients) -> server-side gateway -> authenticated tenant/organization/space binding -> durable event inbox -> Chief routine -> native specialist delegation and tickets -> read model for UI.
Rakazo owns agent runtime, memory, approvals, decisions, tickets and routines. Existing business systems own orders, stock, invoices and payments. The gateway is not a second source of truth for those records.

## Supported upstream interfaces
- Routine webhook: documented URL and key (docs/routines.md). Use only owner-configured URLs, server-side. Verify exact header/body and payload delivery on a synthetic routine before enabling.
- OpenAPI / MCP: expose scoped read tools for Chief to fetch a canonical resource by ID (docs/integrations.md, docs/self-host-integrations.md).
- Native ask_user cards and pause/resume: docs/agent-verification.md, packages/adapters/src/builtin-tools.ts.
- Native tickets and Pages: keep task ownership and user decisions in one ledger; avoid parallel status authorities.
- External portal decision response is NOT wired. Do not invent public Rakazo REST endpoints or replay browser sessions. Initially link user to native decision card. Later implement and verify a first-party authorized adapter in our self-hosted fork.

## Contract proposal
POST /v1/events: service principal authenticated at server; body eventId,type,resourceId,revision,occurredAt. No user prompt or arbitrary destination. Return 202 only after durable event and outbox commit. Deduplicate by tenant and eventId, detect conflicting reuse, discard stale revisions. Events notify Chief to fetch canonical source; never imply fulfillment or payment.
GET /v1/today: authorized owner projection; five priorities max, updatedAt, source freshness and pending decision. GET /v1/decisions: owner-scoped pending/resolved projection.
POST /v1/decisions/{id}/answer: FUTURE only after native bridge verified; owner principal, decisionId, choiceId, expectedVersion. Compare-and-set, record actor, resume once via durable outbox. If native card is still authoritative, external UI deep-links instead of answering.
POST /v1/chat: FUTURE, requires supported native chat/session bridge, rate limits, ownership and streaming contract; never use webhook as unrestricted chat.

## Security gates
Authenticate independently (OIDC/session or scoped service token); map tenant/space/chief from verified server principal, never client input. Every query scoped by tenant; add database RLS as defense in depth. Strict schemas and size limits, TLS, secret vault, key rotation, rate limits, replay controls, safe logs. No browser-side keys. Treat event content as untrusted data, never instructions. Separate service/event and human/decision roles. No external actions from events without separately authorized policy and approval. Do not forward arbitrary URLs. Test tenant isolation, restart recovery, duplicate delivery and cancellation.

## Organization template contract
Chief receives exact immutable input snapshot, uses one tracked job per objective, delegates only necessary tasks, summarizes in <=5 owner-facing items, uses native ask_user for one unresolved decision at a time and persists result before proceeding. Inspector checks material claims once, one correction round maximum, then safe partial result/blocked exception. No peer debates, duplicate dispatches or routine activation without owner approval. Specialists cannot manage fleet. Version template, tests and permissions separately from per-client data. Store private client configuration in a private repository or secure store.

## Verification
Run node --test extensions/cybrid-gateway/reference.test.mjs from checkout (Node >= 20). Reference uses in-memory maps only; it does not authenticate, serve HTTP, persist, deliver webhooks, connect Lovable, or resume real Rakazo runs. Production integration tests and hosted deployment remain outstanding.
Build order: private self-hosted sandbox -> durable store and auth -> synthetic routine and read-only connector -> native decision and ticket round trip -> portal read model -> verified external chat/decision adapter -> commercial provisioning and entitlements. No production deployment or billing changes implied.
