<script lang="ts">
  import Link from "@lib/components/Link.svelte"
  import ProfileCircle from "@app/components/ProfileCircle.svelte"
  import {agentInfos} from "@app/snowclaw/config"
</script>

<svelte:head>
  <title>Agents — Snowclaw</title>
</svelte:head>

<div class="mx-auto max-w-2xl p-4">
  <h1 class="mb-4 text-xl font-bold">🤖 Agents</h1>

  {#if $agentInfos.length === 0}
    <p class="opacity-50">No agents detected yet.</p>
  {:else}
    <div class="flex flex-col gap-2">
      {#each $agentInfos as agent (agent.pubkey)}
        <Link
          href="/agents/{agent.pubkey}"
          class="flex items-center gap-3 rounded-lg border border-base-300 bg-base-100 p-3 transition-colors hover:bg-base-200">
          <ProfileCircle pubkey={agent.pubkey} size={10} />
          <div class="flex flex-col gap-0.5">
            <div class="flex items-center gap-2">
              <span class="font-bold">{agent.name}</span>
              <span class={agent.status === "online" ? "text-success" : "text-error"}>
                {agent.status === "online" ? "🟢" : "🔴"}
              </span>
            </div>
            {#if agent.model}
              <span class="font-mono text-xs opacity-50">{agent.model}</span>
            {/if}
            {#if agent.groups.length > 0}
              <div class="flex flex-wrap gap-1">
                {#each agent.groups as g}
                  <span class="badge badge-xs badge-ghost">#{g}</span>
                {/each}
              </div>
            {/if}
          </div>
        </Link>
      {/each}
    </div>
  {/if}
</div>
