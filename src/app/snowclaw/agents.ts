import {writable, derived} from "svelte/store"
import {repository} from "@welshman/app"
import {AGENT_STATE} from "@app/core/state"

// Set of known agent pubkeys, discovered from kind 31121 events
export const agentPubkeys = writable<Set<string>>(new Set())

// Scan repository for kind 31121 events and populate agent pubkeys
let initialized = false

export function initAgentDetection() {
  if (initialized) return
  initialized = true

  const update = () => {
    const events = repository.query([{kinds: [AGENT_STATE]}])
    const pubkeys = new Set(events.map(e => e.pubkey))
    agentPubkeys.set(pubkeys)
  }

  // Update on repository changes
  repository.on("update", update)
  update()
}

export function isAgentPubkey(pubkey: string): boolean {
  let result = false
  agentPubkeys.subscribe(set => {
    result = set.has(pubkey)
  })()
  return result
}

// Derived store for reactive checks
export const agentPubkeySet = derived(agentPubkeys, $set => $set)
