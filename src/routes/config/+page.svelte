<script lang="ts">
  import {fly} from "@lib/transition"
  import {pubkey} from "@welshman/app"
  import Tuning from "@assets/icons/tuning-2.svg?dataurl"
  import Icon from "@lib/components/Icon.svelte"
  import PageBar from "@lib/components/PageBar.svelte"
  import PageContent from "@lib/components/PageContent.svelte"
  import AgentConfigPanel from "@app/components/snowclaw/AgentConfigPanel.svelte"
  import GroupRespondConfig from "@app/components/snowclaw/GroupRespondConfig.svelte"
  import AccessControl from "@app/components/snowclaw/AccessControl.svelte"
  import EmergencyControls from "@app/components/snowclaw/EmergencyControls.svelte"
  import {
    agentInfos,
    groupConfigs,
    guardianPubkey,
    initConfigStore,
    isGuardian,
  } from "@app/snowclaw/config"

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
  <!-- Agent info panels -->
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

  <!-- Group respond mode config -->
  <div class="rounded-lg border border-base-300 bg-base-100 p-4">
    <h3 class="mb-3 font-bold">Group Respond Modes</h3>
    {#if $groupConfigs.length > 0}
      {#each $groupConfigs as config (config.groupId)}
        <GroupRespondConfig {config} {readOnly} agentPubkey={$agentInfos[0]?.pubkey ?? ""} />
      {/each}
    {:else}
      <p class="text-sm opacity-50">No group configurations found.</p>
    {/if}

    {#if !readOnly && $agentInfos.length > 0}
      <!-- Show groups from agent state that don't have configs yet -->
      {#each $agentInfos[0]?.groups ?? [] as groupId}
        {#if !$groupConfigs.find(c => c.groupId === groupId)}
          <GroupRespondConfig
            config={{groupId, respondMode: "mention", contextHistory: "20"}}
            {readOnly}
            agentPubkey={$agentInfos[0]?.pubkey ?? ""} />
        {/if}
      {/each}
    {/if}
  </div>

  <!-- Access control -->
  <AccessControl {readOnly} />

  <!-- Emergency controls -->
  {#if !readOnly && $agentInfos.length > 0}
    <EmergencyControls agentPubkey={$agentInfos[0].pubkey} groups={$agentInfos[0].groups} />
  {/if}
</PageContent>
