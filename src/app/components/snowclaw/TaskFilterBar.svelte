<script lang="ts">
  import {displayProfileByPubkey} from "@welshman/app"

  type Props = {
    filterStatus: string
    filterPriority: string
    filterAssignee: string
    filterProject: string
    projects: string[]
    assignees: string[]
  }

  let {
    filterStatus = $bindable(),
    filterPriority = $bindable(),
    filterAssignee = $bindable(),
    filterProject = $bindable(),
    projects,
    assignees,
  }: Props = $props()
</script>

<div class="flex flex-wrap gap-2 rounded-lg bg-base-200 p-2 text-sm">
  <select class="select select-xs select-bordered" bind:value={filterStatus}>
    <option value="all">All Status</option>
    <option value="open">Open</option>
    <option value="progress">In Progress</option>
    <option value="review">Review</option>
    <option value="done">Done</option>
  </select>

  <select class="select select-xs select-bordered" bind:value={filterPriority}>
    <option value="all">All Priority</option>
    <option value="p1">P1</option>
    <option value="highest">Highest</option>
    <option value="p2">P2</option>
    <option value="high">High</option>
    <option value="p3">P3</option>
    <option value="medium">Medium</option>
    <option value="p4">P4</option>
    <option value="low">Low</option>
  </select>

  <select class="select select-xs select-bordered" bind:value={filterAssignee}>
    <option value="all">All Assignees</option>
    {#each assignees as a}
      <option value={a}>{displayProfileByPubkey(a)}</option>
    {/each}
  </select>

  {#if projects.length > 0}
    <select class="select select-xs select-bordered" bind:value={filterProject}>
      <option value="all">All Projects</option>
      {#each projects as p}
        <option value={p}>{p}</option>
      {/each}
    </select>
  {/if}
</div>
