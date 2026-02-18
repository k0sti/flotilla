<script lang="ts">
  import {fly} from "svelte/transition"
  import {parseJson} from "@welshman/lib"
  import {displayProfileByPubkey} from "@welshman/app"
  import {STATUS_MAP, PRIORITY_DISPLAY} from "@app/snowclaw/tasks"
  import type {TaskData} from "@app/snowclaw/tasks"

  type Props = {
    task: TaskData
    onclose: () => void
  }

  const {task, onclose}: Props = $props()

  const prio = $derived(PRIORITY_DISPLAY[task.priority] ?? {label: task.priority, color: ""})

  function formatTime(ts: number): string {
    return new Date(ts * 1000).toLocaleString()
  }

  // Parse run state
  const runContent = $derived(task.runState ? (parseJson(task.runState.content) ?? {}) : null)
  const runProgress = $derived(
    task.runState?.tags.find(t => t[0] === "progress")?.[1] ?? runContent?.progress ?? null,
  )
  const runMessage = $derived(
    task.runState?.tags.find(t => t[0] === "message")?.[1] ?? runContent?.message ?? null,
  )
</script>

<!-- svelte-ignore a11y_click_events_have_key_events -->
<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
  class="fixed inset-0 z-modal flex justify-end bg-black/50"
  onclick={onclose}
  transition:fly={{duration: 150}}>
  <!-- svelte-ignore a11y_click_events_have_key_events -->
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div
    class="h-full w-full max-w-lg overflow-y-auto bg-base-100 shadow-xl"
    onclick={e => e.stopPropagation()}
    transition:fly={{x: 400, duration: 200}}>
    <div class="flex items-center justify-between border-b border-base-300 p-4">
      <div>
        <span class="font-mono text-sm opacity-50">{task.id}</span>
        <span class="badge badge-sm {task.statusColor} ml-2">{task.statusLabel}</span>
      </div>
      <button class="btn btn-ghost btn-sm" onclick={onclose}>✕</button>
    </div>

    <div class="p-4">
      <h2 class="text-xl font-bold">{task.title}</h2>

      <div class="mt-4 flex flex-wrap gap-4 text-sm">
        <div>
          <span class="opacity-50">Priority:</span>
          <span class="font-bold {prio.color}">{prio.label}</span>
        </div>
        {#if task.assignee}
          <div>
            <span class="opacity-50">Assignee:</span>
            <span>{displayProfileByPubkey(task.assignee)}</span>
          </div>
        {/if}
        {#if task.due}
          <div>
            <span class="opacity-50">Due:</span>
            <span>{task.due}</span>
          </div>
        {/if}
        {#if task.project}
          <div>
            <span class="opacity-50">Project:</span>
            <span>{task.project}</span>
          </div>
        {/if}
      </div>

      {#if task.labels.length > 0}
        <div class="mt-3 flex flex-wrap gap-1">
          {#each task.labels as label}
            <span class="badge badge-sm badge-ghost">{label}</span>
          {/each}
        </div>
      {/if}

      {#if task.description}
        <div class="mt-4">
          <h3 class="mb-2 text-sm font-bold opacity-50">Description</h3>
          <div class="whitespace-pre-wrap text-sm">{task.description}</div>
        </div>
      {/if}

      <!-- Live run state -->
      {#if task.runState}
        <div class="mt-4 rounded-lg border border-info/30 bg-info/10 p-3">
          <h3 class="mb-1 text-sm font-bold text-info">⏳ Live Execution</h3>
          {#if runProgress}
            <div class="mt-1">
              <div class="h-2 w-full overflow-hidden rounded-full bg-base-300">
                <div
                  class="h-full rounded-full bg-info transition-all"
                  style="width: {runProgress}%">
                </div>
              </div>
              <span class="text-xs opacity-50">{runProgress}%</span>
            </div>
          {/if}
          {#if runMessage}
            <p class="mt-1 text-sm">{runMessage}</p>
          {/if}
        </div>
      {/if}

      <!-- Status history -->
      {#if task.statusHistory.length > 0}
        <div class="mt-4">
          <h3 class="mb-2 text-sm font-bold opacity-50">Status History</h3>
          <div class="space-y-2">
            {#each task.statusHistory as se (se.id)}
              {@const info = STATUS_MAP[se.kind] ?? {label: "Unknown", color: ""}}
              <div class="flex items-center gap-2 text-sm">
                <span class="text-xs opacity-40">{formatTime(se.created_at)}</span>
                <span class="badge badge-xs {info.color}">{info.label}</span>
                <span class="text-xs opacity-50">by {displayProfileByPubkey(se.pubkey)}</span>
                {#if se.content}
                  <span class="text-xs opacity-40">— {se.content.slice(0, 60)}</span>
                {/if}
              </div>
            {/each}
          </div>
        </div>
      {/if}
    </div>
  </div>
</div>
