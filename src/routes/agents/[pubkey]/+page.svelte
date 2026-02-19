<script lang="ts">
  import {page} from "$app/stores"
  import * as nip19 from "nostr-tools/nip19"
  import {pubkey as currentPubkey} from "@welshman/app"
  import Link from "@lib/components/Link.svelte"
  import ProfileCircle from "@app/components/ProfileCircle.svelte"
  import Profile from "@app/components/Profile.svelte"
  import GroupRespondConfig from "@app/components/snowclaw/GroupRespondConfig.svelte"
  import {agentInfos, groupConfigs, ownerPubkey, ownerVerified, isOwner} from "@app/snowclaw/config"

  const agentPubkey = $derived($page.params.pubkey ?? "")

  const agent = $derived($agentInfos.find(a => a.pubkey === agentPubkey))

  const isOnline = $derived(agent?.status === "online")

  const canEdit = $derived(isOwner($currentPubkey ?? null, $ownerPubkey))

  const npubDisplay = $derived.by(() => {
    if (!agentPubkey) return ""
    try {
      const npub = nip19.npubEncode(agentPubkey)
      return npub.slice(0, 20) + "…" + npub.slice(-8)
    } catch {
      return agentPubkey.slice(0, 20) + "…"
    }
  })

  const roomConfigs = $derived.by(() => {
    if (!agent) return []
    return agent.groups.map(groupId => {
      const config = $groupConfigs.find(c => c.groupId === groupId)
      return config ?? {groupId, respondMode: "mention", contextHistory: "20"}
    })
  })
</script>

<svelte:head>
  <title>{agent?.name ?? "Agent"} — Snowclaw</title>
</svelte:head>

<div class="mx-auto max-w-2xl p-4">
  {#if !agent}
    <div class="flex flex-col items-center gap-4 py-12">
      <span class="text-4xl">🤖</span>
      <p class="opacity-50">Agent not found or not yet detected.</p>
      <Link href="/agents" class="btn btn-sm btn-ghost">← Back to Agents</Link>
    </div>
  {:else}
    <div class="flex flex-col gap-6">
      <!-- Header -->
      <div class="flex items-center gap-4">
        <ProfileCircle pubkey={agentPubkey} size={16} />
        <div class="flex flex-col gap-1">
          <div class="flex items-center gap-2">
            <h1 class="text-2xl font-bold">{agent.name}</h1>
            <span
              class="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-xs text-primary"
              >🤖 Agent</span>
          </div>
          <p class="font-mono text-xs opacity-50">{npubDisplay}</p>
          <div class="flex items-center gap-2">
            <span class={isOnline ? "text-success" : "text-error"}>{isOnline ? "🟢" : "🔴"}</span>
            <span class="text-sm">{agent.status}</span>
          </div>
        </div>
      </div>

      <!-- Details -->
      <div class="flex flex-wrap gap-4 text-sm">
        {#if agent.model}
          <div class="rounded-lg bg-base-200 px-3 py-2">
            <span class="opacity-50">Model:</span>
            <span class="font-mono">{agent.model}</span>
          </div>
        {/if}
        {#if agent.version}
          <div class="rounded-lg bg-base-200 px-3 py-2">
            <span class="opacity-50">Version:</span>
            <span class="font-mono">{agent.version}</span>
          </div>
        {/if}
      </div>

      <!-- Owner -->
      {#if $ownerPubkey}
        <div class="rounded-lg border border-base-300 bg-base-100 p-4">
          <div class="flex items-center gap-2">
            <h2 class="text-sm font-bold opacity-70">Owner</h2>
            {#if $ownerVerified}
              <span class="badge badge-success badge-xs">verified</span>
            {:else}
              <span class="badge badge-warning badge-xs">unverified</span>
            {/if}
          </div>
          <div class="mt-2">
            <Profile pubkey={$ownerPubkey} />
          </div>
        </div>
      {/if}

      <!-- Room Membership & Config -->
      {#if roomConfigs.length > 0}
        <div class="rounded-lg border border-base-300 bg-base-100 p-4">
          <h2 class="mb-3 text-sm font-bold opacity-70">Rooms</h2>
          {#each roomConfigs as config (config.groupId)}
            <GroupRespondConfig {config} readOnly={!canEdit} {agentPubkey} />
          {/each}
        </div>
      {:else}
        <div class="rounded-lg border border-base-300 bg-base-100 p-4 text-sm opacity-50">
          No room memberships detected.
        </div>
      {/if}
    </div>
  {/if}
</div>
