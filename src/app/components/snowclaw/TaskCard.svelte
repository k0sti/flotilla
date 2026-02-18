<script lang="ts">
  import type {TrustedEvent} from "@welshman/util"

  type Props = {
    event: TrustedEvent
  }

  const {event}: Props = $props()

  const subject = event.tags.find(t => t[0] === "subject")?.[1] ?? "Untitled Task"
  const priority = event.tags.find(t => t[0] === "priority")?.[1]
  const labels = event.tags.filter(t => t[0] === "t").map(t => t[1])

  const priorityColor: Record<string, string> = {
    highest: "text-error",
    high: "text-warning",
    medium: "text-info",
    low: "text-base-content/50",
    lowest: "text-base-content/30",
  }
</script>

<div class="my-1 rounded-lg border border-base-300 bg-base-200 px-3 py-2 text-sm">
  <div class="flex items-center gap-2">
    <span>📋</span>
    <span class="font-semibold">{subject}</span>
    {#if priority}
      <span class="text-xs {priorityColor[priority] ?? ''}">{priority}</span>
    {/if}
  </div>
  {#if labels.length > 0}
    <div class="mt-1 flex gap-1">
      {#each labels as label}
        <span class="rounded-full bg-base-300 px-2 py-0.5 text-xs">{label}</span>
      {/each}
    </div>
  {/if}
</div>
