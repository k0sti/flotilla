<script lang="ts">
  import type {TrustedEvent} from "@welshman/util"
  import {displayProfileByPubkey} from "@welshman/app"
  import AgentBadge from "./AgentBadge.svelte"

  type Props = {
    event: TrustedEvent
    groupId?: string
  }

  const {event, groupId}: Props = $props()

  const name = displayProfileByPubkey(event.pubkey)
  const status = event.tags.find(t => t[0] === "status")?.[1] ?? "unknown"
  const model = event.tags.find(t => t[0] === "model")?.[1]
  const statusDot = $derived(
    status === "online"
      ? "bg-success"
      : status === "halted"
        ? "bg-error"
        : status === "maintenance"
          ? "bg-warning"
          : "bg-base-content/30",
  )

  // Parse content JSON for uptime, groups, respond mode
  let contentData: Record<string, any> = {}
  try {
    contentData = JSON.parse(event.content || "{}")
  } catch {
    // ignore invalid JSON
  }

  const uptime = contentData.uptime
  const groups: string[] = contentData.groups ?? []
  const inGroup = !groupId || groups.includes(groupId)

  // Format uptime
  function formatUptime(seconds: number): string {
    if (seconds < 60) return `${seconds}s`
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m`
    const h = Math.floor(seconds / 3600)
    const m = Math.floor((seconds % 3600) / 60)
    return m > 0 ? `${h}h${m}m` : `${h}h`
  }

  // Truncate model name
  function shortModel(m: string): string {
    return m
      .replace("anthropic/", "")
      .replace("openai/", "")
      .replace(/-\d{8}$/, "")
  }
</script>

<div
  class="flex items-start gap-2 rounded-lg px-2 py-1.5 transition-colors hover:bg-base-200/50"
  class:opacity-40={!inGroup}>
  <div class="relative mt-1 flex-shrink-0">
    <div class="h-2 w-2 rounded-full {statusDot}"></div>
  </div>
  <div class="min-w-0 flex-1">
    <div class="flex items-center gap-1">
      <span class="truncate text-sm font-medium">{name}</span>
      <AgentBadge size="xs" />
    </div>
    <div class="flex flex-wrap gap-x-2 text-xs opacity-60">
      {#if model}
        <span>{shortModel(model)}</span>
      {/if}
      {#if status === "online" && uptime}
        <span>↳ {formatUptime(uptime)}</span>
      {:else if status !== "online"}
        <span>{status}</span>
      {/if}
    </div>
  </div>
</div>
