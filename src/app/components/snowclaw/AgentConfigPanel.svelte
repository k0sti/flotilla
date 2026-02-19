<script lang="ts">
  import * as nip19 from "nostr-tools/nip19"
  import {pubkey} from "@welshman/app"
  import type {AgentInfo} from "@app/snowclaw/config"
  import {groupConfigs, guardianPubkey, isGuardian} from "@app/snowclaw/config"
  import GroupRespondConfig from "@app/components/snowclaw/GroupRespondConfig.svelte"

  type Props = {
    agent: AgentInfo
  }

  const {agent}: Props = $props()

  const npubDisplay = $derived.by(() => {
    try {
      const npub = nip19.npubEncode(agent.pubkey)
      return npub.slice(0, 16) + "…" + npub.slice(-6)
    } catch {
      return agent.pubkey.slice(0, 16) + "…"
    }
  })

  const isOnline = $derived(agent.status === "online")
  const readOnly = $derived(!isGuardian($pubkey ?? null, $guardianPubkey))

  // Build per-room config: merge agent.groups with existing groupConfigs
  const roomConfigs = $derived.by(() => {
    const configMap = new Map($groupConfigs.map(c => [c.groupId, c]))
    return agent.groups.map(
      groupId =>
        configMap.get(groupId) ?? {
          groupId,
          respondMode: "mention",
          contextHistory: "20",
        },
    )
  })
</script>

<div class="rounded-lg border border-base-300 bg-base-100 p-4">
  <div class="flex items-center gap-3">
    <span class="text-2xl">🤖</span>
    <div>
      <h3 class="font-bold">{agent.name}</h3>
      <p class="font-mono text-xs opacity-50">{npubDisplay}</p>
    </div>
    <div class="ml-auto flex items-center gap-2">
      <span class={isOnline ? "text-success" : "text-error"}>{isOnline ? "🟢" : "🔴"}</span>
      <span class="text-sm">{agent.status}</span>
    </div>
  </div>

  <div class="mt-3 flex flex-wrap gap-4 text-sm">
    {#if agent.model}
      <div>
        <span class="opacity-50">Model:</span>
        <span class="font-mono">{agent.model}</span>
      </div>
    {/if}
    {#if agent.version}
      <div>
        <span class="opacity-50">Version:</span>
        <span class="font-mono">{agent.version}</span>
      </div>
    {/if}
  </div>

  <!-- Room membership with respond mode config -->
  {#if agent.groups.length > 0}
    <div class="mt-4 border-t border-base-200 pt-3">
      <h4 class="mb-2 text-sm font-semibold opacity-70">Rooms</h4>
      {#each roomConfigs as config (config.groupId)}
        <GroupRespondConfig {config} {readOnly} agentPubkey={agent.pubkey} />
      {/each}
    </div>
  {/if}
</div>
