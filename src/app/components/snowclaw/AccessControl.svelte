<script lang="ts">
  import {displayProfileByPubkey} from "@welshman/app"
  import {ownerPubkey, ownerVerified} from "@app/snowclaw/config"
  import * as nip19 from "nostr-tools/nip19"

  type Props = {
    readOnly: boolean
  }

  const {readOnly}: Props = $props()

  const ownerDisplay = $derived.by(() => {
    if (!$ownerPubkey) return "Not configured"
    try {
      const npub = nip19.npubEncode($ownerPubkey)
      return `${displayProfileByPubkey($ownerPubkey)} (${npub.slice(0, 16)}…)`
    } catch {
      return $ownerPubkey.slice(0, 16) + "…"
    }
  })
</script>

<div class="rounded-lg border border-base-300 bg-base-100 p-4">
  <h3 class="mb-3 font-bold">Access Control</h3>

  <div class="space-y-3 text-sm">
    <div class="flex items-center gap-2">
      <span class="opacity-50">Owner:</span>
      <span class="font-mono">{ownerDisplay}</span>
      {#if $ownerPubkey && $ownerVerified}
        <span class="badge badge-success badge-xs">verified</span>
      {:else if $ownerPubkey}
        <span class="badge badge-warning badge-xs">unverified</span>
      {/if}
    </div>

    {#if !$ownerVerified && $ownerPubkey}
      <p class="text-xs opacity-50">
        Publish a kind 14199 event listing your agent pubkeys for bidirectional verification
        (NIP-AE).
      </p>
    {/if}

    {#if readOnly}
      <div class="rounded-lg bg-warning/10 p-3 text-sm text-warning">
        🔒 You are not the owner. Config changes require owner authentication via NIP-07 extension
        (nos2x, Alby, etc).
      </div>
    {:else}
      <div class="rounded-lg bg-success/10 p-3 text-sm text-success">
        ✅ Owner authenticated. You can modify agent configuration.
      </div>
    {/if}
  </div>
</div>
