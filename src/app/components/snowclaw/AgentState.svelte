<script lang="ts">
  import type {TrustedEvent} from "@welshman/util"
  import {displayProfileByPubkey} from "@welshman/app"

  type Props = {
    event: TrustedEvent
  }

  const {event}: Props = $props()

  const sender = displayProfileByPubkey(event.pubkey)
  const status = event.tags.find(t => t[0] === "status")?.[1] ?? "unknown"
  const model = event.tags.find(t => t[0] === "model")?.[1]
  const isOnline = status === "online"
</script>

<div class="py-1 text-center text-xs opacity-75">
  <span>{isOnline ? "🟢" : "🔴"}</span>
  <span>🤖 {sender} is {status}</span>
  {#if model}
    <span class="opacity-50">(model: {model})</span>
  {/if}
</div>
