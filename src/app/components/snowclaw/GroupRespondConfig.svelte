<script lang="ts">
  import type {GroupConfig} from "@app/snowclaw/config"
  import {publishAction} from "@app/snowclaw/publish"

  type Props = {
    config: GroupConfig
    readOnly: boolean
    agentPubkey: string
  }

  const {config, readOnly, agentPubkey}: Props = $props()

  let respondMode = $state(config.respondMode)
  let contextHistory = $state(config.contextHistory)
  let saving = $state(false)

  async function saveRespondMode() {
    if (readOnly || !agentPubkey) return
    saving = true
    try {
      await publishAction(agentPubkey, "config.set", [
        ["param", "respond_mode", respondMode],
        ["h", config.groupId],
      ])
    } finally {
      saving = false
    }
  }

  async function saveContextHistory() {
    if (readOnly || !agentPubkey) return
    saving = true
    try {
      await publishAction(agentPubkey, "config.set", [
        ["param", "context_history", contextHistory],
        ["h", config.groupId],
      ])
    } finally {
      saving = false
    }
  }
</script>

<div class="flex items-center gap-4 border-b border-base-200 py-3 last:border-0">
  <span class="font-mono text-sm font-bold">#{config.groupId}</span>

  <div class="flex items-center gap-2">
    <span class="text-xs opacity-50">Respond:</span>
    <select
      class="select select-xs select-bordered"
      bind:value={respondMode}
      onchange={saveRespondMode}
      disabled={readOnly || saving}>
      <option value="mention">Mention</option>
      <option value="all">All</option>
      <option value="guardian">Guardian Only</option>
      <option value="off">Off</option>
    </select>
  </div>

  <div class="flex items-center gap-2">
    <span class="text-xs opacity-50">Context:</span>
    <select
      class="select select-xs select-bordered"
      bind:value={contextHistory}
      onchange={saveContextHistory}
      disabled={readOnly || saving}>
      <option value="5">5</option>
      <option value="10">10</option>
      <option value="20">20</option>
      <option value="50">50</option>
      <option value="100">100</option>
    </select>
  </div>

  {#if saving}
    <span class="loading loading-spinner loading-xs"></span>
  {/if}
</div>
