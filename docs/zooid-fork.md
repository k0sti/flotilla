# Zooid Fork — Custom Kind Support for Snowclaw

## Problem

Zooid is a NIP-29 group relay that only persists standard group event kinds (9, 11, 12, plus relay management kinds). Snowclaw's agent protocol requires custom kinds (1121, 1621, 1630-1637, 30078, 31121, 31923) to be stored and relayed.

Publishing these events to zooid returns `OK` but the events are silently dropped — they don't appear in subsequent queries.

Agent events need to live on the same relay as group messages because:
- Events are scoped to groups via `h` tag (e.g., `["h", "techteam"]`)
- Task cards and action cards should appear inline in group conversation feeds
- Config events reference specific groups
- Splitting across relays breaks the "relay as the backend" model

## What Needs to Change in Zooid

### 1. Kind Allowlist Extension

Zooid needs to accept and persist these additional kinds:

| Kind | Type | Purpose |
|------|------|---------|
| 1121 | Regular | Action request/response (agent commands) |
| 1621 | Regular | Task definition |
| 1630-1637 | Regular | Task status changes |
| 30078 | Addressable (d-tag) | Config/memory events |
| 31121 | Addressable (d-tag) | Agent state (online/offline) |
| 31923 | Addressable (d-tag) | Task run state (live progress) |

### 2. Storage Behavior

- **Regular events (1121, 1621, 1630-1637):** Store all, same as kind 9 group messages
- **Addressable events (30078, 31121, 31923):** Store only latest per pubkey+d-tag (standard NIP-01 replaceable behavior)

### 3. Subscription Filtering

These events should be queryable via standard NIP-01 filters:
```json
{"kinds": [1621], "#h": ["techteam"]}
{"kinds": [31121]}
{"kinds": [1121], "#h": ["techteam"], "since": 1234567890}
```

### 4. Access Control

Same auth rules as group messages:
- Events with `h` tag → require group membership (NIP-29 auth)
- Events without `h` tag (e.g., agent state 31121) → require relay membership
- Addressable events → only author can replace their own

## Zooid Source

- **Repo:** https://gitea.coracle.social/coracle/zooid (or check coracle-social GitHub)
- **Binary location:** `~/work/nostronautti/zooid/bin/zooid`
- **Config:** `~/work/nostronautti/config/zooid/zooid.atlantislabs.space.toml`
- **Language:** Likely Go or Rust (needs investigation)

## Implementation Approach

### Option A: Config-based (preferred if supported)
Add an `allowed_kinds` or `extra_kinds` list to zooid config:
```toml
[policy]
extra_kinds = [1121, 1621, 1630, 1631, 1632, 1633, 1634, 1635, 1636, 1637, 30078, 31121, 31923]
```

### Option B: Source modification
1. Find the kind filtering/validation code
2. Add Snowclaw kinds to the allowlist
3. Ensure addressable event replacement logic works for 30000-39999 range
4. Build and deploy custom binary

### Option C: Relay proxy
Run strfry alongside zooid, proxy custom kinds to strfry while group messages stay on zooid. Flotilla connects to both. **Least preferred** — splits the data model.

## Verification

After the fix, these should work:
```bash
# Publish kind 1621 task
echo '{"kind":1621,...}' | ws send wss://zooid.atlantislabs.space

# Query it back
nak req --auth --sec $NSEC -k 1621 wss://zooid.atlantislabs.space
# Should return the event
```

## Current Workaround

None — the Flotilla UI is built and deployed but shows empty tasks/config because the relay drops custom kinds. The UI code is correct and will work once the relay accepts these events.

## Timeline

This is the last blocker for the Snowclaw Flotilla UI to be fully functional.

## Related Files

- Flotilla subscription code: `src/app/core/sync.ts` (already subscribes to these kinds)
- Task store: `src/app/snowclaw/tasks.ts`
- Agent store: `src/app/snowclaw/agents.ts`
- Config store: `src/app/snowclaw/config.ts`
- Nostr event spec: `~/work/snowclaw/docs/spec/nostr-events.md`
