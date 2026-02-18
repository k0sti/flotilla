# Flotilla Architecture Analysis for Snowclaw UI Extensions

**Date:** 2026-02-18  
**Purpose:** Guide implementation of Snowclaw agent UI extensions in Flotilla  
**Flotilla Version:** 1.6.4 | **Svelte:** 5.x | **nostr-tools:** 2.19.4

---

## 1. Source Structure Map

```
src/
├── app.css                          # Global styles (Tailwind)
├── app.html                         # HTML shell
├── app.d.ts / types.d.ts            # TypeScript declarations
├── service-worker.js                # PWA service worker
│
├── app/
│   ├── core/
│   │   ├── state.ts                 # ⭐ Central state: stores, constants, kind lists, derivations
│   │   ├── sync.ts                  # ⭐ Relay subscriptions: syncSpaces, syncDMs, syncUserData
│   │   ├── commands.ts              # Event creation: publish, delete, react, upload
│   │   ├── requests.ts              # Feed loading: makeFeed (infinite scroll), calendar feed
│   │   └── storage.ts               # IndexedDB + KV persistence
│   │
│   ├── components/                  # ~170 Svelte 5 components
│   │   ├── AppContainer.svelte      # Top-level layout (PrimaryNav + content)
│   │   ├── Chat.svelte              # DM chat view (NIP-17 wrapped messages)
│   │   ├── ChatMessage.svelte       # Individual DM bubble
│   │   ├── RoomItem.svelte          # ⭐ Group room message (kind 9 + content kinds)
│   │   ├── RoomItemContent.svelte   # Delegates to NoteContent based on kind
│   │   ├── NoteContent.svelte       # ⭐ Kind switch: EVENT_TIME|THREAD|CLASSIFIED|ZAP_GOAL → Content
│   │   ├── Content.svelte           # ⭐ Rich text parser (links, mentions, code, emoji, quotes)
│   │   ├── SpaceMenu.svelte         # Sidebar: rooms list per space
│   │   ├── PrimaryNav.svelte        # Left nav: spaces, home, discover, settings
│   │   └── ...                      # Profiles, Rooms, Threads, Calendar, etc.
│   │
│   ├── editor/                      # TipTap rich text editor (compose box)
│   │   ├── index.ts
│   │   ├── EditorContent.svelte
│   │   ├── MentionNodeView.ts
│   │   └── ProfileSuggestion.svelte
│   │
│   └── util/
│       ├── routes.ts                # Path builders: makeSpacePath, makeRoomPath, etc.
│       ├── modal.ts                 # Modal stack management
│       ├── notifications.ts         # Push notifications + badge counts
│       ├── history.ts               # Navigation history tracking
│       ├── policies.ts              # Socket auth/block/trust policies
│       └── theme.ts, toast.ts, etc.
│
├── lib/                             # Reusable UI primitives
│   ├── components/                  # Button, Modal, PageBar, PageContent, Dialog, etc.
│   ├── html.ts                      # DOM helpers (scrollToEvent, createScroller)
│   ├── util.ts                      # General utils
│   └── currency.ts, transition.ts
│
├── routes/                          # SvelteKit file-based routing
│   ├── +layout.svelte               # Root: storage init, sync, policies, theme
│   ├── +page.svelte                 # Landing / redirect
│   ├── home/+page.svelte            # Home view
│   ├── chat/                        # DM views
│   │   ├── +page.svelte             # Chat list
│   │   └── [chat]/+page.svelte      # Individual chat
│   ├── spaces/
│   │   ├── +page.svelte             # Spaces list
│   │   ├── create/+page.svelte      # Create space
│   │   └── [relay]/                 # Per-space views
│   │       ├── +layout.svelte       # Space layout wrapper
│   │       ├── +page.svelte         # Space landing
│   │       ├── [h]/+page.svelte     # ⭐ Room view (main chat, renders RoomItem)
│   │       ├── chat/+page.svelte    # Space-level chat
│   │       ├── threads/             # Thread list + detail
│   │       ├── goals/               # Goals list + detail
│   │       ├── classifieds/         # Classifieds list + detail
│   │       ├── calendar/            # Calendar events
│   │       └── recent/+page.svelte  # Recent activity
│   ├── people/+page.svelte
│   ├── discover/+page.svelte
│   ├── settings/                    # Profile, relays, alerts, wallet, etc.
│   └── [bech32]/+page.svelte        # Universal entity resolver
│
└── assets/icons/                    # ~1400 SVG icons (Solar icon set)
```

## 2. Component Hierarchy for Chat/Room Rendering

### Room Messages (NIP-29 groups — primary target)

```
[relay]/[h]/+page.svelte
  └─ makeFeed({ kinds: MESSAGE_KINDS + ROOM_ADD/REMOVE_MEMBER, "#h": [h] })
  └─ for each event:
       ├─ ROOM_ADD_MEMBER → RoomItemAddMember
       ├─ ROOM_REMOVE_MEMBER → RoomItemRemoveMember
       └─ else → RoomItem.svelte
                   ├─ ProfileCircle (avatar)
                   ├─ ProfileDisplay (name, colored by pubkey hash)
                   ├─ RoomItemContent.svelte
                   │    └─ NoteContent.svelte (kind switch)
                   │         ├─ EVENT_TIME → NoteContentEventTime
                   │         ├─ THREAD → NoteContentThread
                   │         ├─ CLASSIFIED → NoteContentClassified
                   │         ├─ ZAP_GOAL → NoteContentGoal
                   │         └─ default → Content.svelte (rich text parser)
                   ├─ ReactionSummary
                   └─ RoomItemMenuButton (actions: zap, emoji, reply, edit)
```

### DM Messages

```
chat/[chat]/+page.svelte
  └─ Chat.svelte
       └─ deriveChat(pubkeys) → messages from chatsById store
       └─ for each event → ChatMessage.svelte
                              ├─ ProfileCircle
                              ├─ Content.svelte
                              └─ ReactionSummary
```

### Key Insight: Kind Dispatch

**NoteContent.svelte** is the critical dispatch point — it switches on `event.kind` to select specialized renderers. Currently handles only 4 kinds (EVENT_TIME, THREAD, CLASSIFIED, ZAP_GOAL). Everything else falls through to the generic `Content.svelte` text renderer.

**RoomItem.svelte** handles the message wrapper (avatar, name, timestamp, actions). It treats all events uniformly except for `ROOM_ADD_MEMBER`/`ROOM_REMOVE_MEMBER` which get special components.

## 3. Event Subscription Patterns

### Architecture: Welshman Library

Flotilla uses **@welshman/*** (v0.8.4) — a comprehensive Nostr client library suite:

| Package | Role |
|---------|------|
| `@welshman/net` | WebSocket pool, `request()`, `pull()`, negentropy sync |
| `@welshman/app` | High-level stores: `repository`, `tracker`, `pubkey`, profile loading |
| `@welshman/store` | Reactive derivations: `deriveEventsByIdForUrl`, `makeDeriveItem` |
| `@welshman/util` | Event types, kind constants, tag parsing, filtering |
| `@welshman/content` | Content parsing (links, mentions, emoji, code blocks) |
| `@welshman/router` | Relay routing (outbox model) |
| `@welshman/signer` | NIP-07/NIP-46 signing |
| `@welshman/feeds` | Feed construction (intersection, relay, filter feeds) |
| `@welshman/editor` | TipTap editor integration |

### Subscription Flow

```
+layout.svelte
  └─ syncApplicationData() [sync.ts]
       ├─ syncRelays()     → loadRelay() for indexer + user space URLs
       ├─ syncUserData()   → load lists, profiles, follows on login
       ├─ syncSpaces()     → per-space: pullAndListen for room meta, messages, reactions
       └─ syncDMs()        → per-relay: pullAndListen for WRAP events
```

**syncSpace(url)** subscribes to:
- `RELAY_MEMBERS`, `RELAY_ADD_MEMBER`, `RELAY_REMOVE_MEMBER`
- `ROOM_META`, `ROOM_ADMINS`, `ROOM_MEMBERS`, `ROOM_DELETE`, `ROOM_ADD_MEMBER`, `ROOM_REMOVE_MEMBER`
- `MESSAGE_KINDS` (since 1 week ago): `[ZAP_GOAL, EVENT_TIME, THREAD, CLASSIFIED, MESSAGE]`
- `REACTION_KINDS`: `[REPORT, DELETE, REACTION, ZAP_RESPONSE]`
- `COMMENT` kinds (for content types)

**Room view** (`[h]/+page.svelte`) creates an additional `makeFeed()` for:
- `{kinds: [...MESSAGE_KINDS, ROOM_ADD_MEMBER, ROOM_REMOVE_MEMBER], "#h": [h]}`

### Key Constants (state.ts)

```typescript
CONTENT_KINDS = [ZAP_GOAL, EVENT_TIME, THREAD, CLASSIFIED]
MESSAGE_KINDS = [...CONTENT_KINDS, MESSAGE]  // MESSAGE = kind 9
DM_KINDS = [DIRECT_MESSAGE, DIRECT_MESSAGE_FILE]
REACTION_KINDS = [REPORT, DELETE, REACTION, ZAP_RESPONSE?]
```

### Data Flow

```
Relay WebSocket
  → Pool.get().get(url) [welshman/net]
  → repository (global event store) [welshman/app]
  → deriveEventsForUrl(url, filters) [state.ts]
  → Svelte reactive store → component re-render
```

Events are stored in a global `repository` and tracked by URL via `tracker`. Components derive their data using `deriveEventsForUrl()` or `makeFeed()` with filters.

### Negentropy Sync

Flotilla uses `pullWithFallback()` which checks `hasNegentropy(url)` — if the relay supports negentropy (set reconciliation), it uses efficient diff-based sync; otherwise falls back to `since`-based loading.

## 4. Routing Setup

SvelteKit file-based routing:

| Route | View |
|-------|------|
| `/` | Landing/redirect |
| `/home` | Home feed |
| `/chat` | DM list |
| `/chat/[chat]` | Individual DM conversation |
| `/spaces` | Space list |
| `/spaces/create` | Create new space |
| `/spaces/[relay]` | Space landing |
| `/spaces/[relay]/[h]` | **Room view** (main chat) |
| `/spaces/[relay]/chat` | Space-level chat (no room) |
| `/spaces/[relay]/threads[/id]` | Threads list/detail |
| `/spaces/[relay]/goals[/id]` | Goals list/detail |
| `/spaces/[relay]/classifieds[/addr]` | Classifieds list/detail |
| `/spaces/[relay]/calendar[/addr]` | Calendar events |
| `/spaces/[relay]/recent` | Recent activity |
| `/people` | People directory |
| `/discover` | Discover spaces |
| `/settings/*` | Profile, relays, alerts, wallet, content, privacy, about |
| `/[bech32]` | Universal NIP-19 entity resolver |

**Route helpers** (`routes.ts`):
- `makeSpacePath(url, ...extra)` → `/spaces/${encodeRelay(url)}/extra`
- `makeRoomPath(url, h)` → room view path
- `makeThreadPath`, `makeGoalPath`, `makeClassifiedPath`, `makeCalendarPath`

## 5. Existing Plugin/Extension Patterns

**There is no formal plugin system.** However, there are clear extension points:

### 5a. Kind-based dispatch (NoteContent.svelte)
The `NoteContent.svelte` component is a kind-switch. Adding new kinds = adding new `{:else if}` branches. Each kind gets its own `NoteContent*.svelte` component.

### 5b. Content type registration (state.ts)
`CONTENT_KINDS` and `MESSAGE_KINDS` arrays control which kinds are fetched and displayed. New kinds must be added here to be subscribed to.

### 5c. System messages (room view)
`ROOM_ADD_MEMBER` and `ROOM_REMOVE_MEMBER` are rendered as special inline items in the room view. This pattern can be extended for agent status events.

### 5d. Sidebar items (SpaceMenu)
The space sidebar shows rooms. Adding new sections (e.g., "Tasks", "Agent Config") would extend this.

### 5e. Feed system (requests.ts)
`makeFeed()` accepts arbitrary filters. New views can create feeds for any event kinds.

## 6. Key Dependencies

| Dependency | Version | Role |
|-----------|---------|------|
| **Svelte** | 5.48+ | UI framework (Svelte 5 with runes: `$state`, `$derived`, `$props`) |
| **SvelteKit** | 2.50+ | App framework (file routing, SSR/static adapter) |
| **@welshman/*** | 0.8.4 | Complete Nostr client library suite |
| **nostr-tools** | 2.19.4 | Lower-level Nostr utilities (nip19 encoding) |
| **Tailwind CSS** | 3.4.x | Utility-first CSS |
| **DaisyUI** | (via Tailwind) | Component classes (btn, card, badge, tooltip, etc.) |
| **TipTap** | 2.27+ | Rich text editor (compose box) |
| **@capacitor/*** | 8.x | Mobile native bridge (Android/iOS) |
| **@pomade/core** | 0.0.12 | NIP-46 bunker sessions |
| **tippy.js** | (via Tippy.svelte) | Tooltips/popovers |

### UI Patterns
- **Layout:** DaisyUI component classes + Tailwind utilities
- **State:** Svelte stores (writable/derived) + welshman reactive derivations
- **Modals:** Custom stack via `pushModal()` (util/modal.ts)
- **Toasts:** Custom system via `pushToast()` (util/toast.ts)
- **Icons:** Solar icon set as SVG data URLs via vite-plugin-svelte SVG

## 7. How the App Handles Different Event Kinds

### Currently Rendered Kinds

| Kind | Constant | Rendering |
|------|----------|-----------|
| 9 (`MESSAGE`) | `@welshman/util` | `Content.svelte` rich text in `RoomItem` |
| 11 (`THREAD`) | `@welshman/util` | `NoteContentThread.svelte` card |
| 12 (thread reply) | via COMMENT | Comment threading |
| 14 (`DIRECT_MESSAGE`) | `@welshman/util` | `ChatMessage.svelte` bubble |
| 15 (`DIRECT_MESSAGE_FILE`) | `@welshman/util` | File attachment in DM |
| 31922 (`EVENT_TIME`) | `@welshman/util` | `NoteContentEventTime.svelte` card |
| 30402 (`CLASSIFIED`) | `@welshman/util` | `NoteContentClassified.svelte` card |
| 9041 (`ZAP_GOAL`) | `@welshman/util` | `NoteContentGoal.svelte` card |
| 7 (`REACTION`) | `@welshman/util` | `ReactionSummary` badge |
| 1111 (`COMMENT`) | `@welshman/util` | Comment counts on items |
| 9000-9020 (room admin) | `@welshman/util` | `RoomItemAddMember`/`RoomItemRemoveMember` |
| 10009 (`ROOMS`) | `@welshman/util` | User's space/room membership list |
| 39000 (`ROOM_META`) | `@welshman/util` | Room metadata (name, description, icon) |

### Not Currently Handled (Snowclaw kinds)

| Kind | Purpose | Status |
|------|---------|--------|
| 1121 | Action request/response | **Not subscribed, not rendered** |
| 31121 | Agent state | **Not subscribed, not rendered** |
| 1621 | Task definition | **Not subscribed, not rendered** |
| 1630-1637 | Task status | **Not subscribed, not rendered** |
| 31923 | Task run state (live) | **Not subscribed, not rendered** |
| 30078 | Memory/config (NIP-78) | **Not subscribed, not rendered** |

---

## 8. Where to Hook In: Implementation Plan

### Phase 1: Agent Meta Events in Chat

**Goal:** Show agent badges, action cards, status changes, and config notifications inline in room chat.

#### 8.1a Add Kind Constants

**File:** `src/app/core/state.ts`

```typescript
// Add Snowclaw event kinds
export const AGENT_ACTION = 1121
export const AGENT_STATE = 31121
export const TASK_DEFINITION = 1621
export const TASK_STATUS_KINDS = [1630, 1631, 1632, 1633, 1634, 1635, 1636, 1637]
export const TASK_RUN_STATE = 31923
export const AGENT_CONFIG = 30078  // NIP-78

// Agent npubs store (populated from kind 31121 events)
export const agentPubkeys = writable<Set<string>>(new Set())
```

#### 8.1b Extend Subscriptions

**File:** `src/app/core/sync.ts` → `syncSpace()`

Add to the space subscription:
```typescript
// Agent action events in this group
pullAndListen({
  url,
  signal: controller.signal,
  filters: [{kinds: [1121], since}],
})

// Agent state (replaceable — latest only)
pullAndListen({
  url,
  signal: controller.signal,
  filters: [{kinds: [31121]}],
})

// Task events
pullAndListen({
  url,
  signal: controller.signal,
  filters: [
    {kinds: [1621, ...TASK_STATUS_KINDS]},
    {kinds: [31923]},
  ],
})

// Config events (NIP-78)
pullAndListen({
  url,
  signal: controller.signal,
  filters: [{kinds: [30078], "#d": ["snowclaw:config:*"]}],  // Note: prefix filter may not work — may need client-side filtering
})
```

**Also update** `MESSAGE_KINDS` or create `AGENT_KINDS`:
```typescript
export const AGENT_INLINE_KINDS = [1121, 1630, 1631, 1632, 1633, 1634, 1635, 1636, 1637]
```

And include them in the room feed filter in `[h]/+page.svelte`.

#### 8.1c Extend Room View Event Loop

**File:** `src/routes/spaces/[relay]/[h]/+page.svelte`

Currently the feed subscribes to `MESSAGE_KINDS + ROOM_ADD/REMOVE_MEMBER`. Extend:
```typescript
const feed = makeFeed({
  url,
  element: element!,
  filters: [
    {kinds: [...MESSAGE_KINDS, ROOM_ADD_MEMBER, ROOM_REMOVE_MEMBER, ...AGENT_INLINE_KINDS], "#h": [h]},
  ],
})
```

In the render loop, add branches:
```svelte
{:else if TASK_STATUS_KINDS.includes(event.kind)}
  <RoomItemTaskStatus {url} {event} />
{:else if event.kind === AGENT_ACTION}
  <RoomItemAction {url} {event} />
{:else}
  <RoomItem .../>  <!-- existing -->
```

#### 8.1d Create New Components

| Component | Purpose |
|-----------|---------|
| `AgentBadge.svelte` | 🤖 badge shown next to agent names |
| `RoomItemAction.svelte` | Action request/response card (kind 1121) |
| `RoomItemTaskStatus.svelte` | Inline task status change (kind 1630-1637) |
| `RoomItemAgentState.svelte` | Agent online/offline system message (kind 31121) |
| `RoomItemConfig.svelte` | Config change notification (kind 30078) |

#### 8.1e Agent Badge Detection

Modify `RoomItem.svelte` to check if `event.pubkey` is in the `agentPubkeys` set. If so, add the 🤖 badge next to the profile name. The set is populated by subscribing to kind 31121 events and collecting their pubkeys.

### Phase 2: Task Views

**Goal:** New route with task list, detail panel, and live progress.

#### 8.2a New Routes

```
src/routes/spaces/[relay]/tasks/+page.svelte       # Task list
src/routes/spaces/[relay]/tasks/[id]/+page.svelte   # Task detail
```

#### 8.2b New Components

| Component | Purpose |
|-----------|---------|
| `TaskList.svelte` | Filterable task list (subscribe to kind 1621) |
| `TaskItem.svelte` | Single task row (title, priority, status, assignee) |
| `TaskDetail.svelte` | Slide-out panel with full task info |
| `TaskStatusBadge.svelte` | Colored status indicator |
| `TaskProgress.svelte` | Live progress bar (kind 31923) |
| `TaskBoard.svelte` | Optional kanban board view |
| `TaskFilter.svelte` | Filter bar (status, assignee, priority) |

#### 8.2c Task State Derivation

**File:** `src/app/core/state.ts`

```typescript
// Derive latest status for each task
export const deriveTaskStatus = (taskEventId: string) =>
  derived(
    deriveEventsForUrl(url, [{kinds: TASK_STATUS_KINDS, "#e": [taskEventId]}]),
    events => first(sortEventsDesc(events))
  )

// Derive live run state
export const deriveTaskRunState = (taskDTag: string) =>
  deriveLatestEventForUrl(url, [{kinds: [31923], "#d": [taskDTag]}])
```

#### 8.2d Sidebar Addition

**File:** `src/app/components/SpaceMenu.svelte`

Add a "Tasks" item in the space sidebar, linking to `/spaces/[relay]/tasks`.

### Phase 3: Agent Configuration Screen

**Goal:** Guardian-only config UI using NIP-07 signing.

#### 8.3a New Routes

```
src/routes/spaces/[relay]/agent/+page.svelte         # Agent config
src/routes/spaces/[relay]/agent/[npub]/+page.svelte   # Specific agent
```

#### 8.3b Key Components

| Component | Purpose |
|-----------|---------|
| `AgentConfig.svelte` | Main config layout |
| `AgentGroupConfig.svelte` | Per-group respond mode + context history |
| `AgentAccessControl.svelte` | Guardian, allowed pubkeys |
| `AgentEmergency.svelte` | HALT/Stop/Resume buttons |
| `AgentStatus.svelte` | Online/offline from kind 31121 |

#### 8.3c Publishing Config Events

Use welshman's `publishThunk()` to publish kind 30078 or kind 1121 events signed by the guardian. The guardian is detected by matching `$pubkey` against the agent's guardian pubkey (from kind 31121 or 30078 config).

---

## 9. Design Gaps: Spec vs Flotilla

| Gap | Impact | Resolution |
|-----|--------|------------|
| **No kind dispatch extensibility** | NoteContent.svelte is a hardcoded switch | Add more branches; consider a registry pattern for future kinds |
| **MESSAGE_KINDS is static** | New kinds won't be fetched without modification | Must update constant arrays or create parallel subscription |
| **No agent pubkey tracking** | Can't distinguish agent messages from human messages | Create `agentPubkeys` store populated from kind 31121 |
| **No inline system message pattern for arbitrary kinds** | Only ROOM_ADD/REMOVE have system-style rendering | Create generic `RoomItemSystem.svelte` component |
| **No task-related kinds in welshman constants** | Kind 1621, 1630-1637, 31923 not defined | Define locally; they're Snowclaw-specific |
| **No NIP-78 subscription** | Kind 30078 never fetched | Add to syncSpace or create separate sync |
| **Feed filter is room-scoped** | Task events may not have `h` tags | Tasks need separate subscription not scoped by room |
| **Replaceable events (31121, 31923) need special handling** | Repository may not auto-replace correctly | Welshman handles addressable events via `d` tag — should work, but verify |
| **Kind 1121 not in NIP-29 group scope** | Relay may reject if strict NIP-29 and missing `h` tag | Action events should include `h` tag; check relay behavior |
| **`d` tag prefix filtering** | `#d: ["snowclaw:config:*"]` won't work as a relay filter | Fetch all 30078 from specific authors, filter client-side |

## 10. Recommended Implementation Approach

### Principles

1. **Minimal core changes.** Extend existing patterns (kind switch, subscription arrays, feed filters) rather than restructuring.
2. **Progressive enhancement.** Each phase is independently deployable.
3. **All data via Nostr.** No custom APIs. Subscribe → derive → render.
4. **Welshman-native.** Use existing welshman stores, derivations, and helpers.

### Implementation Order

```
Phase 1a: Agent badge (1-2 days)
  → Subscribe to kind 31121
  → Build agentPubkeys store
  → Add 🤖 badge to RoomItem when pubkey matches
  → Minimal, high-visibility change

Phase 1b: Action cards (2-3 days)
  → Subscribe to kind 1121
  → Create RoomItemAction.svelte
  → Link request→response via e tag
  → Add to room feed filters

Phase 1c: Status inline + config notifications (1-2 days)
  → RoomItemTaskStatus, RoomItemConfig, RoomItemAgentState
  → System message styling (centered, muted, with icon)

Phase 2: Task views (5-7 days)
  → New routes + components
  → Task list with filters
  → Task detail panel
  → Live progress (kind 31923)
  → Sidebar link

Phase 3: Config screen (3-5 days)
  → Guardian detection
  → Config read from relay
  → NIP-07 publish for changes
  → Emergency controls
```

### File Changes Summary

| File | Change |
|------|--------|
| `src/app/core/state.ts` | Add kind constants, agent stores, task derivations |
| `src/app/core/sync.ts` | Extend `syncSpace()` with agent/task subscriptions |
| `src/routes/spaces/[relay]/[h]/+page.svelte` | Extend feed filter, add kind branches in render loop |
| `src/app/components/NoteContent.svelte` | Add task kind rendering (optional — tasks may use own component) |
| `src/app/components/RoomItem.svelte` | Agent badge on profile name |
| `src/app/components/SpaceMenu.svelte` | Add "Tasks" and "Agent" sidebar items |
| New: `src/app/components/Agent*.svelte` | ~5 agent-specific components |
| New: `src/app/components/Task*.svelte` | ~7 task-specific components |
| New: `src/app/components/RoomItem*.svelte` | ~4 inline event components |
| New: `src/routes/spaces/[relay]/tasks/` | Task view routes |
| New: `src/routes/spaces/[relay]/agent/` | Agent config routes |
