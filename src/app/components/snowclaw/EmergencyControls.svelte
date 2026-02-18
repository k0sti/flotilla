<script lang="ts">
  import {publishAction} from "@app/snowclaw/publish"

  type Props = {
    agentPubkey: string
    groups: string[]
  }

  const {agentPubkey, groups}: Props = $props()

  let halting = $state(false)
  let resuming = $state(false)
  let stoppingGroup = $state<string | null>(null)

  async function haltAll() {
    if (!confirm("HALT all agent activity? This stops the agent immediately.")) return
    halting = true
    try {
      await publishAction(agentPubkey, "control.stop")
    } finally {
      halting = false
    }
  }

  async function stopGroup(groupId: string) {
    stoppingGroup = groupId
    try {
      await publishAction(agentPubkey, "control.stop", [["h", groupId]])
    } finally {
      stoppingGroup = null
    }
  }

  async function resumeAll() {
    resuming = true
    try {
      await publishAction(agentPubkey, "control.resume", [["param", "mode", "mention"]])
    } finally {
      resuming = false
    }
  }
</script>

<div class="rounded-lg border border-error/30 bg-error/5 p-4">
  <h3 class="mb-3 font-bold text-error">⚠️ Emergency Controls</h3>

  <div class="flex flex-wrap gap-2">
    <button class="btn btn-error btn-sm" onclick={haltAll} disabled={halting}>
      {#if halting}
        <span class="loading loading-spinner loading-xs"></span>
      {/if}
      HALT All
    </button>

    {#each groups as groupId}
      <button
        class="btn btn-warning btn-sm"
        onclick={() => stopGroup(groupId)}
        disabled={stoppingGroup === groupId}>
        {#if stoppingGroup === groupId}
          <span class="loading loading-spinner loading-xs"></span>
        {/if}
        Stop #{groupId}
      </button>
    {/each}

    <button class="btn btn-success btn-sm" onclick={resumeAll} disabled={resuming}>
      {#if resuming}
        <span class="loading loading-spinner loading-xs"></span>
      {/if}
      Resume All
    </button>
  </div>

  <p class="mt-2 text-xs opacity-50">
    These actions publish kind 1121 control events signed with your NIP-07 extension.
  </p>
</div>
