# Analytics Architecture (Cloudflare Web Analytics + Workers Analytics Engine)

Tò He Craft pairs **cookieless Cloudflare Web Analytics** (for global traffic, referrers, countries, and Core Web Vitals) with **Cloudflare Workers Analytics Engine** (for custom main-game funnel, share, and client error events) without touching the transactional D1 `ROOMS` database.

## 1. Cloudflare Web Analytics (`tohe-ulis`)

Two supported activation modes (choose one so the beacon is not loaded twice):

1. **Cloudflare Pages Dashboard (recommended)**:
   - Open Cloudflare Dashboard → **Workers & Pages** → `tohe-ulis` → **Metrics** → **Enable Web Analytics**.
   - Cloudflare automatically injects the cookieless beacon into `/` and reports daily visitors, referrers, countries, and Core Web Vitals.
2. **Build-time beacon injection**:
   - Set `NEXT_PUBLIC_CF_BEACON_TOKEN=<your-cf-web-analytics-token>` in Cloudflare Pages build environment variables.
   - `src/app/layout.tsx` emits `<script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token":"...","spa":true}' />`.

## 2. Workers Analytics Engine (`GAME_ANALYTICS` → `tohe_game_events`)

Configured in `wrangler.jsonc`:

```jsonc
"analytics_engine_datasets": [
  {
    "binding": "GAME_ANALYTICS",
    "dataset": "tohe_game_events"
  }
]
```

### Fixed Column Schema (`functions/api/events.js`)

Respects Workers Analytics Engine limits (12 blobs ≤ 20, 3 doubles ≤ 20, 1 index). Zero cookies, zero IP addresses, and zero PII are stored.

| Column    | Field            | Description / Allowed Values |
|-----------|------------------|------------------------------|
| `index1`  | `sessionId`      | Ephemeral per-tab random ID (`sessionStorage`, max 48 chars) |
| `blob1`   | `event`          | `lang_change`, `mode_start`, `mode_complete`, `share_action`, `client_error` |
| `blob2`   | `country`        | Coarse ISO country code from `request.cf.country` (fallback `XX`) |
| `blob3`   | `lang`           | `en`, `kr`, `jp`, `fr`, `cn`, `ru`, `vi`, `unknown` |
| `blob4`   | `playMode`       | `orders`, `rush`, `daily`, `free`, `stage-express`, `landing`, `album`, `none` |
| `blob5`   | `sessionId`      | Ephemeral per-tab random ID (max 48 chars) |
| `blob6`   | `referrerDomain` | External referrer hostname only, or `direct` |
| `blob7`   | `utmSource`      | Sanitized `utm_source` token |
| `blob8`   | `utmMedium`      | Sanitized `utm_medium` token |
| `blob9`   | `utmCampaign`    | Sanitized `utm_campaign` token |
| `blob10`  | `action`         | Event sub-type (previous lang, entry point, share channel, error kind) |
| `blob11`  | `detail`         | Coarse detail (mascot `baseId` or sanitized error summary) |
| `blob12`  | `path`           | Sanitized pathname (e.g. `/`) |
| `double1` | `value`          | Numeric stars / score / metric |
| `double2` | `durationSec`    | Completion duration in seconds |
| `double3` | `count`          | Always `1` |

### Example SQL API Queries (Last 90 Days)

**Gameplay funnel grouped by country, language, referrer domain, and play mode:**

```sql
SELECT
  blob2 AS country,
  blob3 AS lang,
  blob6 AS referrer_domain,
  blob4 AS play_mode,
  blob1 AS event_name,
  SUM(_sample_interval) AS events,
  COUNT(DISTINCT blob5) AS tab_sessions
FROM tohe_game_events
WHERE timestamp >= NOW() - INTERVAL '90' DAY
  AND blob1 IN ('mode_start', 'mode_complete', 'share_action')
GROUP BY country, lang, referrer_domain, play_mode, event_name
ORDER BY events DESC
```

**Client error summary:**

```sql
SELECT
  blob10 AS error_kind,
  blob11 AS detail,
  blob3 AS lang,
  blob4 AS play_mode,
  SUM(_sample_interval) AS errors
FROM tohe_game_events
WHERE timestamp >= NOW() - INTERVAL '30' DAY
  AND blob1 = 'client_error'
GROUP BY error_kind, detail, lang, play_mode
ORDER BY errors DESC
LIMIT 50
```

## 3. Legacy `/study` Telemetry Auth (`GET /api/telemetry`)

- Unauthenticated `GET /api/telemetry` returns only safe aggregate counters (`totalLiveSessions`, `completedCount`, `totalFeedback`, `avgDurationSec`, `avgConfidence`, `avgFirstTryAccuracy`, `avgRetryAccuracy`, `facultyCup`, `dailyTrend`) required by `LobbyScreen`.
- Raw `recentSessions` and `recentFeedback` rows are returned only when `TELEMETRY_ADMIN_TOKEN` is configured as a Cloudflare Pages secret and the request sends `Authorization: Bearer <TELEMETRY_ADMIN_TOKEN>`.
