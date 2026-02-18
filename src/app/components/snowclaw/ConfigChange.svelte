<script lang="ts">
  import type {TrustedEvent} from "@welshman/util"
  import {displayProfileByPubkey} from "@welshman/app"
  import {parseJson} from "@welshman/lib"

  type Props = {
    event: TrustedEvent
  }

  const {event}: Props = $props()

  const sender = displayProfileByPubkey(event.pubkey)
  const group = event.tags.find(t => t[0] === "h")?.[1]
  const content = parseJson(event.content)
  const summary = content
    ? Object.entries(content)
        .map(([k, v]) => `${k}=${v}`)
        .join(", ")
    : (event.content?.slice(0, 100) ?? "")
</script>

<div class="py-1 text-center text-xs opacity-75">
  <span>⚙️</span>
  <span>{sender}</span>
  {#if group}
    <span>set #{group}</span>
  {/if}
  {#if summary}
    <span class="font-mono">{summary}</span>
  {/if}
</div>
