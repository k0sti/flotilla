<script lang="ts">
  import {displayProfileByPubkey} from "@welshman/app"
  import {guardianPubkey} from "@app/snowclaw/config"
  import * as nip19 from "nostr-tools/nip19"

  type Props = {
    readOnly: boolean
  }

  const {readOnly}: Props = $props()

  const guardianDisplay = $derived.by(() => {
    if (!$guardianPubkey) return "Not configured"
    try {
      const npub = nip19.npubEncode($guardianPubkey)
      return `${displayProfileByPubkey($guardianPubkey)} (${npub.slice(0, 16)}…)`
    } catch {
      return $guardianPubkey.slice(0, 16) + "…"
    }
  })
</script>

<div class="rounded-lg border border-base-300 bg-base-100 p-4">
  <h3 class="mb-3 font-bold">Access Control</h3>

  <div class="space-y-3 text-sm">
    <div class="flex items-center gap-2">
      <span class="opacity-50">Guardian:</span>
      <span class="font-mono">{guardianDisplay}</span>
    </div>

    {#if readOnly}
      <div class="rounded-lg bg-warning/10 p-3 text-sm text-warning">
        🔒 You are not the guardian. Config changes require guardian authentication via NIP-07
        extension (nos2x, Alby, etc).
      </div>
    {:else}
      <div class="rounded-lg bg-success/10 p-3 text-sm text-success">
        ✅ Guardian authenticated. You can modify agent configuration.
      </div>
    {/if}
  </div>
</div>
