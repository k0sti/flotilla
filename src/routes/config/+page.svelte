<script lang="ts">
  import {fly} from "@lib/transition"
  import {pubkey} from "@welshman/app"
  import Tuning from "@assets/icons/tuning-2.svg?dataurl"
  import Icon from "@lib/components/Icon.svelte"
  import PageBar from "@lib/components/PageBar.svelte"
  import PageContent from "@lib/components/PageContent.svelte"
  import Profile from "@app/components/Profile.svelte"
  import AgentConfigPanel from "@app/components/snowclaw/AgentConfigPanel.svelte"
  import AccessControl from "@app/components/snowclaw/AccessControl.svelte"
  import EmergencyControls from "@app/components/snowclaw/EmergencyControls.svelte"
  import {agentInfos, guardianPubkey, initConfigStore, isGuardian} from "@app/snowclaw/config"

  initConfigStore()

  const isUserGuardian = $derived(isGuardian($pubkey ?? null, $guardianPubkey))
  const readOnly = $derived(!isUserGuardian)
</script>

<PageBar>
  {#snippet icon()}
    <div class="center">
      <Icon icon={Tuning} />
    </div>
  {/snippet}
  {#snippet title()}
    <strong>Agent Config</strong>
  {/snippet}
  {#snippet action()}
    {#if readOnly}
      <span class="badge badge-sm badge-warning">Read Only</span>
    {:else}
      <span class="badge badge-sm badge-success">Guardian</span>
    {/if}
  {/snippet}
</PageBar>

<PageContent class="flex flex-col gap-4 p-4 pt-4">
  <!-- Guardian info -->
  {#if $guardianPubkey}
    <div class="rounded-lg border border-base-300 bg-base-100 p-4" in:fly>
      <h3 class="mb-3 text-sm font-semibold opacity-70">Guardian</h3>
      <Profile pubkey={$guardianPubkey} showPubkey />
    </div>
  {/if}

  <!-- Agent info panels (now includes room membership + respond modes) -->
  {#each $agentInfos as agent (agent.pubkey)}
    <div in:fly>
      <AgentConfigPanel {agent} />
    </div>
  {/each}

  {#if $agentInfos.length === 0}
    <div class="rounded-lg border border-base-300 bg-base-200 p-6 text-center text-sm opacity-50">
      No agents detected. Agent state events (kind 31121) will appear here when an agent publishes
      its status.
    </div>
  {/if}

  <!-- Access control -->
  <AccessControl {readOnly} />

  <!-- Emergency controls -->
  {#if !readOnly && $agentInfos.length > 0}
    <EmergencyControls agentPubkey={$agentInfos[0].pubkey} groups={$agentInfos[0].groups} />
  {/if}
</PageContent>
