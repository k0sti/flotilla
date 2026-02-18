import {writable} from "svelte/store"
import {parseJson} from "@welshman/lib"
import type {TrustedEvent} from "@welshman/util"
import {repository} from "@welshman/app"
import {AGENT_STATE, AGENT_CONFIG} from "@app/core/state"

export type AgentInfo = {
  pubkey: string
  name: string
  status: string
  model: string
  version: string
  groups: string[]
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
export const guardianPubkey = writable<string>("")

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
      agents.push({
        pubkey: pk,
        name: event.tags.find(t => t[0] === "name")?.[1] ?? "Agent",
        status: event.tags.find(t => t[0] === "status")?.[1] ?? "unknown",
        model: event.tags.find(t => t[0] === "model")?.[1] ?? "",
        version: event.tags.find(t => t[0] === "version")?.[1] ?? "",
        groups: content.groups ?? [],
        event,
      })
    }

    agentInfos.set(agents)

    // Fetch config events (kind 30078 with snowclaw:config: prefix)
    const configEvents = repository.query([{kinds: [AGENT_CONFIG]}])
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

    // Try to find guardian from config events
    const globalConfig = configEvents.find(e =>
      e.tags.some(t => t[0] === "d" && t[1] === "snowclaw:config:global"),
    )
    if (globalConfig) {
      const gp = globalConfig.tags.find(t => t[0] === "guardian")?.[1]
      if (gp) guardianPubkey.set(gp)
    }
  }

  repository.on("update", update)
  update()
}

// Check if current user is guardian
export function isGuardian(currentPubkey: string | null, guardian: string): boolean {
  if (!currentPubkey || !guardian) return false
  return currentPubkey === guardian
}
