<script lang="ts">
  import {onMount, onDestroy} from "svelte"
  import {writable} from "svelte/store"
  import {sortBy} from "@welshman/lib"
  import type {TrustedEvent} from "@welshman/util"
  import {repository} from "@welshman/app"
  import {slide} from "@lib/transition"
  import {AGENT_STATE, AGENT_ACTION} from "@app/core/state"
  import {tasks, type TaskData} from "@app/snowclaw/tasks"
  import AgentSidebarCard from "./AgentSidebarCard.svelte"
  import AgentSidebarTaskCard from "./AgentSidebarTaskCard.svelte"
  import AgentSidebarActions from "./AgentSidebarActions.svelte"
  import {pushModal} from "@app/util/modal"
  import TaskDetail from "./TaskDetail.svelte"
  import AgentConfigPanel from "./AgentConfigPanel.svelte"

  type Props = {
    groupId: string
  }

  const {groupId}: Props = $props()

  const agentEvents = writable<TrustedEvent[]>([])
  const actionEvents = writable<TrustedEvent[]>([])

  function updateStores() {
    // Agent state events — dedupe by pubkey, keep latest
    const stateEvents = repository.query([{kinds: [AGENT_STATE]}])
    const byPubkey = new Map<string, TrustedEvent>()
    for (const e of stateEvents) {
      const existing = byPubkey.get(e.pubkey)
      if (!existing || e.created_at > existing.created_at) {
        byPubkey.set(e.pubkey, e)
      }
    }
    agentEvents.set(
      sortBy(
        (e: TrustedEvent) => (e.tags.find(t => t[0] === "status")?.[1] === "online" ? 0 : 1),
        [...byPubkey.values()],
      ),
    )

    // Action events for this group
    const actions = repository.query([{kinds: [AGENT_ACTION], "#h": [groupId]}])
    actionEvents.set(sortBy((e: TrustedEvent) => -e.created_at, actions))
  }

  // Active tasks — non-terminal
  const activeTasks = $derived(
    ($tasks ?? []).filter(
      (t: TaskData) => !["done"].includes(t.statusGroup) || t.statusKind === 1637,
    ),
  )

  function openTask(task: TaskData) {
    pushModal(TaskDetail, {task})
  }

  function openAgentConfig(event: TrustedEvent) {
    pushModal(AgentConfigPanel, {pubkey: event.pubkey})
  }

  onMount(() => {
    updateStores()
    repository.on("update", updateStores)
  })

  onDestroy(() => {
    repository.off("update", updateStores)
  })
</script>

<div
  class="fixed right-0 top-0 z-feature h-full w-72 flex-col overflow-y-auto border-l border-base-200 bg-base-100 pt-[calc(var(--sait)+3rem)]"
  transition:slide={{axis: "x", duration: 200}}>
  <!-- Agents Section -->
  <div class="px-2 pt-3">
    <h3 class="px-2 pb-1 text-xs font-semibold uppercase tracking-wider opacity-50">Agents</h3>
    {#each $agentEvents as event (event.pubkey)}
      <button class="w-full" onclick={() => openAgentConfig(event)}>
        <AgentSidebarCard {event} {groupId} />
      </button>
    {:else}
      <div class="px-2 py-2 text-xs opacity-30">No agents detected</div>
    {/each}
  </div>

  <!-- Divider -->
  <div class="mx-4 my-2 border-t border-base-200"></div>

  <!-- Active Tasks Section -->
  <div class="flex-1 px-2">
    <h3 class="px-2 pb-1 text-xs font-semibold uppercase tracking-wider opacity-50">
      Active Tasks
      {#if activeTasks.length > 0}
        <span class="badge badge-ghost badge-xs ml-1">{activeTasks.length}</span>
      {/if}
    </h3>
    {#each activeTasks as task (task.event.id)}
      <AgentSidebarTaskCard {task} onclick={() => openTask(task)} />
    {:else}
      <div class="px-2 py-2 text-xs opacity-30">No active tasks</div>
    {/each}
  </div>

  <!-- Divider -->
  <div class="mx-4 my-2 border-t border-base-200"></div>

  <!-- Recent Actions Section -->
  <div class="px-2 pb-3">
    <AgentSidebarActions events={$actionEvents} />
  </div>
</div>
