<script lang="ts">
  import type {TrustedEvent} from "@welshman/util"
  import {displayProfileByPubkey} from "@welshman/app"

  type Props = {
    event: TrustedEvent
  }

  const {event}: Props = $props()

  const action = event.tags.find(t => t[0] === "action")?.[1] ?? "unknown"
  const params = event.tags.filter(t => t[0] === "param").map(t => `${t[1]} = ${t[2] ?? ""}`)
  const status = event.tags.find(t => t[0] === "status")?.[1]
  const isError = status === "error" || status === "denied"
  const isOk = status === "ok" || status === "applied"

  const borderColor = isError ? "border-error" : isOk ? "border-success" : "border-info"
  const icon = isError ? "⛔" : isOk ? "✅" : "→"
  const sender = displayProfileByPubkey(event.pubkey)
</script>

<div class="my-1 rounded-lg border-l-4 {borderColor} bg-base-200 px-3 py-2 text-sm">
  <div class="flex items-center gap-2 font-mono text-xs">
    <span>{icon}</span>
    <span class="opacity-75">{sender}:</span>
    <span class="font-semibold">{action}</span>
  </div>
  {#if params.length > 0}
    <div class="mt-1 pl-5 font-mono text-xs opacity-75">
      {#each params as param}
        <div>{param}</div>
      {/each}
    </div>
  {/if}
  {#if event.content}
    <div class="mt-1 pl-5 text-xs opacity-75">{event.content}</div>
  {/if}
</div>
