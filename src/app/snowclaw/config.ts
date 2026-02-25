import {writable} from "svelte/store"
import {parseJson} from "@welshman/lib"
import type {TrustedEvent} from "@welshman/util"
import {repository} from "@welshman/app"
import {AGENT_STATE, AGENT_CONFIG, OWNER_CLAIMS} from "@app/core/state"

export type AgentInfo = {
  pubkey: string
  name: string
  status: string
  model: string
  version: string
  groups: string[]
  ownerPubkey: string | null // from agent's kind 0 ["p", ...] tag or kind 31121
  event: TrustedEvent
}

export type GroupConfig = {
  groupId: string
  respondMode: string
  contextHistory: string
}

// Known agent pubkeys with their state
export const agentInfos = writable<AgentInfo[]>([])
export const groupConfigs = writable<GroupConfig[]>([])
export const ownerPubkey = writable<string>("")

// Bidirectional verification: owner's kind 14199 lists agent pubkeys
export const ownerVerified = writable<boolean>(false)

let configInitialized = false

export function initConfigStore() {
  if (configInitialized) return
  configInitialized = true

  const update = () => {
    // Fetch agent state events (kind 31121)
    const stateEvents = repository.query([{kinds: [AGENT_STATE]}])
    const agents: AgentInfo[] = []

    // Group by pubkey, keep latest
    const byPubkey = new Map<string, TrustedEvent>()
    for (const e of stateEvents) {
      const existing = byPubkey.get(e.pubkey)
      if (!existing || e.created_at > existing.created_at) {
        byPubkey.set(e.pubkey, e)
      }
    }

    for (const [pk, event] of byPubkey) {
      const content = parseJson(event.content) ?? {}
      // Owner from agent's p tag (NIP-AE: agent → owner claim)
      const ownerTag = event.tags.find(
        (t: string[]) => t[0] === "p" && (t[3] === "owner" || t[3] === "parent"),
      )
      agents.push({
        pubkey: pk,
        name: event.tags.find(t => t[0] === "name")?.[1] ?? "Agent",
        status: event.tags.find(t => t[0] === "status")?.[1] ?? "unknown",
        model: event.tags.find(t => t[0] === "model")?.[1] ?? "",
        version: event.tags.find(t => t[0] === "version")?.[1] ?? "",
        groups: content.groups ?? [],
        ownerPubkey: ownerTag?.[1] ?? null,
        event,
      })
    }

    agentInfos.set(agents)

    // Discover owner: check kind 30078 global config first, then agent p tags
    let discoveredOwner = ""

    // Method 1: kind 30078 snowclaw:config:global with owner tag
    const configEvents = repository.query([{kinds: [AGENT_CONFIG]}])
    const globalConfig = configEvents.find(e =>
      e.tags.some(t => t[0] === "d" && t[1] === "snowclaw:config:global"),
    )
    if (globalConfig) {
      const op =
        globalConfig.tags.find(t => t[0] === "owner")?.[1] ??
        globalConfig.tags.find(t => t[0] === "guardian")?.[1] // backwards compat
      if (op) discoveredOwner = op
    }

    // Method 2: from agent's kind 0/31121 p tag (NIP-AE)
    if (!discoveredOwner && agents.length > 0) {
      const firstOwner = agents.find(a => a.ownerPubkey)?.ownerPubkey
      if (firstOwner) discoveredOwner = firstOwner
    }

    ownerPubkey.set(discoveredOwner)

    // Bidirectional verification: check kind 14199 from discovered owner
    if (discoveredOwner) {
      const ownerClaimEvents = repository.query([
        {kinds: [OWNER_CLAIMS], authors: [discoveredOwner]},
      ])
      const agentPubkeys = new Set(agents.map(a => a.pubkey))
      const verified = ownerClaimEvents.some(e =>
        e.tags.some((t: string[]) => t[0] === "p" && agentPubkeys.has(t[1])),
      )
      ownerVerified.set(verified)
    } else {
      ownerVerified.set(false)
    }

    // Parse group configs
    const configs: GroupConfig[] = []
    const configByD = new Map<string, TrustedEvent>()

    for (const e of configEvents) {
      const d = e.tags.find(t => t[0] === "d")?.[1] ?? ""
      if (!d.startsWith("snowclaw:config:group:")) continue
      const existing = configByD.get(d)
      if (!existing || e.created_at > existing.created_at) {
        configByD.set(d, e)
      }
    }

    for (const [d, event] of configByD) {
      const groupId = d.replace("snowclaw:config:group:", "")
      configs.push({
        groupId,
        respondMode: event.tags.find(t => t[0] === "respond_mode")?.[1] ?? "mention",
        contextHistory: event.tags.find(t => t[0] === "context_history")?.[1] ?? "20",
      })
    }

    groupConfigs.set(configs)
  }

  repository.on("update", update)
  update()
}

// Check if current user is owner
export function isOwner(currentPubkey: string | null, owner: string): boolean {
  if (!currentPubkey || !owner) return false
  return currentPubkey === owner
}

// Agent sidebar toggle (persisted in localStorage)
const SIDEBAR_KEY = "snowclaw:agent-sidebar"
const savedSidebar = typeof localStorage !== "undefined" ? localStorage.getItem(SIDEBAR_KEY) : null
export const showAgentSidebar = writable<boolean>(savedSidebar === "true")
showAgentSidebar.subscribe(v => {
  if (typeof localStorage !== "undefined") localStorage.setItem(SIDEBAR_KEY, String(v))
})
export function toggleAgentSidebar() {
  showAgentSidebar.update(v => !v)
}

// Backwards compat alias
export const guardianPubkey = ownerPubkey
export const isGuardian = isOwner
