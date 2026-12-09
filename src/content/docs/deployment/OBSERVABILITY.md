---
title: Observability
description: Privacy-safe client error reporting and profile API health monitoring.
---

# Observability

## Client errors

Set `PUBLIC_ERROR_REPORT_URL` to an HTTPS endpoint that accepts the `SafeErrorPayload` contract. The client reporter is disabled when the variable is absent, redacts URLs, email addresses, UUID-like ids, query strings, and caps reports at five per minute by default.

The reporter sends only the error name, redacted message and stack, event source, path without query/hash, and timestamp. It does not send profile names, task payloads, local-storage contents, webhook values, or full URLs.

## Profile API health

The server exposes `GET /api/health` with a cache-free JSON response. Run the monitor against a deployed target with:

```bash
PROFILE_API_HEALTH_URL=https://example.com/api/health npm run monitor:profile-api
```

The monitor intentionally skips when no target is configured, so local development does not pretend to be production uptime coverage. A deployment workflow should schedule this command after a live URL and monitoring owner are selected.

For release smoke coverage across all canonical routes and the health endpoint:

```bash
DEPLOYMENT_URL=https://example.com npm run smoke:deployment
```

