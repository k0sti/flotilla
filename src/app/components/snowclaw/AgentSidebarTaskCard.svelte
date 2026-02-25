<script lang="ts">
  import type {TaskData} from "@app/snowclaw/tasks"
  import {PRIORITY_DISPLAY} from "@app/snowclaw/tasks"

  type Props = {
    task: TaskData
    onclick?: () => void
  }

  const {task, onclick}: Props = $props()

  // Progress from run state (kind 31923)
  const progress = $derived(
    task.runState
      ? parseFloat(task.runState.tags.find(t => t[0] === "progress")?.[1] ?? "0")
      : null,
  )
  const stepName = $derived(task.runState?.tags.find(t => t[0] === "step_name")?.[1] ?? null)
  const step = $derived(task.runState?.tags.find(t => t[0] === "step")?.[1] ?? null)

  const priorityInfo = $derived(PRIORITY_DISPLAY[task.priority] ?? {label: "", color: ""})

  const statusDot = $derived(
    task.statusKind === 1634
      ? "bg-info animate-pulse"
      : task.statusKind === 1636
        ? "bg-secondary"
        : task.statusKind === 1635
          ? "bg-warning"
          : "bg-base-content/30",
  )
</script>

<button
  class="w-full rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-base-200/50"
  {onclick}>
  <div class="flex items-center gap-2">
    <div class="h-2 w-2 flex-shrink-0 rounded-full {statusDot}"></div>
    <span class="text-xs font-mono opacity-60">{task.id}</span>
    {#if priorityInfo.label}
      <span class="text-xs font-bold {priorityInfo.color}">{priorityInfo.label}</span>
    {/if}
  </div>
  <div class="mt-0.5 truncate pl-4 text-sm">{task.title}</div>

  {#if progress !== null && task.statusKind === 1634}
    <div class="mt-1 pl-4">
      <div class="h-1.5 w-full overflow-hidden rounded-full bg-base-300">
        <div
          class="h-full rounded-full bg-info transition-all duration-500"
          style="width: {Math.round(progress * 100)}%">
        </div>
      </div>
      {#if step || stepName}
        <div class="mt-0.5 truncate text-xs opacity-50">
          {#if step}{step}{/if}
          {#if step && stepName}:
          {/if}
          {#if stepName}{stepName}{/if}
        </div>
      {/if}
    </div>
  {:else}
    <div class="mt-0.5 pl-4 text-xs opacity-50">{task.statusLabel}</div>
  {/if}
</button>
