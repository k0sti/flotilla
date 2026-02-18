<script lang="ts">
  import type {TrustedEvent} from "@welshman/util"
  import {displayProfileByPubkey} from "@welshman/app"

  type Props = {
    event: TrustedEvent
  }

  const {event}: Props = $props()

  const statusMap: Record<number, [string, string]> = {
    1630: ["Queued", "opacity-50"],
    1631: ["Done", "text-success"],
    1632: ["Cancelled", "text-error line-through"],
    1633: ["Draft", "opacity-40"],
    1634: ["Executing", "text-info"],
    1635: ["Blocked", "text-warning"],
    1636: ["Review", "text-secondary"],
    1637: ["Failed", "text-error"],
  }

  const [statusLabel, statusClass] = statusMap[event.kind] ?? ["Unknown", ""]
  const sender = displayProfileByPubkey(event.pubkey)
  const taskRef = event.tags.find(t => t[0] === "e")?.[1]?.slice(0, 8) ?? ""
</script>

<div class="py-1 text-center text-xs opacity-75">
  <span>📋</span>
  {#if taskRef}
    <span class="font-mono">{taskRef}…</span>
  {/if}
  <span class={statusClass}>{statusLabel}</span>
  <span>by {sender}</span>
  {#if event.content}
    <span class="opacity-50"
      >— {event.content.slice(0, 80)}{event.content.length > 80 ? "…" : ""}</span>
  {/if}
</div>
