<script lang="ts">
  import {fly} from "@lib/transition"
  import ChecklistMinimalistic from "@assets/icons/checklist-minimalistic.svg?dataurl"
  import Icon from "@lib/components/Icon.svelte"
  import PageBar from "@lib/components/PageBar.svelte"
  import PageContent from "@lib/components/PageContent.svelte"
  import TaskListItem from "@app/components/snowclaw/TaskListItem.svelte"
  import TaskDetail from "@app/components/snowclaw/TaskDetail.svelte"
  import TaskBoard from "@app/components/snowclaw/TaskBoard.svelte"
  import TaskFilterBar from "@app/components/snowclaw/TaskFilterBar.svelte"
  import {tasks, initTaskStore} from "@app/snowclaw/tasks"
  import type {TaskData} from "@app/snowclaw/tasks"

  initTaskStore()

  let viewMode = $state<"list" | "board">("list")
  let selectedTask = $state<TaskData | null>(null)
  let filterStatus = $state("all")
  let filterPriority = $state("all")
  let filterAssignee = $state("all")
  let filterProject = $state("all")

  const filteredTasks = $derived.by(() => {
    let result = $tasks
    if (filterStatus !== "all") {
      result = result.filter(t => t.statusGroup === filterStatus)
    }
    if (filterPriority !== "all") {
      result = result.filter(t => t.priority === filterPriority)
    }
    if (filterAssignee !== "all") {
      result = result.filter(t => t.assignee === filterAssignee)
    }
    if (filterProject !== "all") {
      result = result.filter(t => t.project === filterProject)
    }
    return result
  })

  const projects = $derived([...new Set($tasks.map(t => t.project).filter(Boolean))])
  const assignees = $derived([...new Set($tasks.map(t => t.assignee).filter(Boolean))])

  function selectTask(task: TaskData) {
    selectedTask = task
  }

  function closeDetail() {
    selectedTask = null
  }
</script>

<PageBar>
  {#snippet icon()}
    <div class="center">
      <Icon icon={ChecklistMinimalistic} />
    </div>
  {/snippet}
  {#snippet title()}
    <strong>Tasks</strong>
  {/snippet}
  {#snippet action()}
    <div class="row-2">
      <div class="flex gap-1 rounded-lg bg-base-200 p-0.5">
        <button
          class="btn btn-xs {viewMode === 'list' ? 'btn-primary' : 'btn-ghost'}"
          onclick={() => (viewMode = "list")}>
          List
        </button>
        <button
          class="btn btn-xs {viewMode === 'board' ? 'btn-primary' : 'btn-ghost'}"
          onclick={() => (viewMode = "board")}>
          Board
        </button>
      </div>
    </div>
  {/snippet}
</PageBar>

<PageContent class="flex flex-col gap-2 p-2 pt-4">
  <TaskFilterBar
    bind:filterStatus
    bind:filterPriority
    bind:filterAssignee
    bind:filterProject
    {projects}
    {assignees} />

  {#if viewMode === "list"}
    <div class="overflow-x-auto">
      <table class="table table-sm w-full">
        <thead>
          <tr class="text-xs opacity-50">
            <th>Priority</th>
            <th>ID</th>
            <th>Title</th>
            <th>Status</th>
            <th>Assignee</th>
            <th>Due</th>
          </tr>
        </thead>
        <tbody>
          {#each filteredTasks as task (task.event.id)}
            <tr in:fly>
              <TaskListItem {task} onselect={() => selectTask(task)} />
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
    {#if filteredTasks.length === 0}
      <p class="flex h-40 items-center justify-center text-sm opacity-50">
        {$tasks.length === 0 ? "No tasks found." : "No tasks match filters."}
      </p>
    {/if}
  {:else}
    <TaskBoard tasks={filteredTasks} onselect={selectTask} />
  {/if}
</PageContent>

{#if selectedTask}
  <TaskDetail task={selectedTask} onclose={closeDetail} />
{/if}
