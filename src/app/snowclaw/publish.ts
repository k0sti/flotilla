import {makeEvent} from "@welshman/util"
import {publishThunk} from "@welshman/app"
import {AGENT_ACTION} from "@app/core/state"

// Default relay for snowclaw events
const SNOWCLAW_RELAY = "wss://zooid.atlantislabs.space"

/**
 * Publish a kind 1121 action event targeting an agent.
 * Uses NIP-07 (window.nostr) for signing via welshman's signer.
 */
export async function publishAction(
  agentPubkey: string,
  action: string,
  extraTags: string[][] = [],
  content = "",
) {
  const tags: string[][] = [["p", agentPubkey], ["action", action], ...extraTags]

  const event = makeEvent(AGENT_ACTION, {content, tags})
  return publishThunk({event, relays: [SNOWCLAW_RELAY]})
}

/**
 * Publish a kind 30078 config event directly (fire-and-forget).
 */
export async function publishConfig(dTag: string, configTags: string[][], content = "") {
  const tags: string[][] = [["d", dTag], ...configTags]
  const event = makeEvent(30078, {content, tags})
  return publishThunk({event, relays: [SNOWCLAW_RELAY]})
}
