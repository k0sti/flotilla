<script lang="ts">
  import {fly} from "@lib/transition"
  import {displayProfileByPubkey} from "@welshman/app"
  import {BOARD_COLUMNS, PRIORITY_DISPLAY} from "@app/snowclaw/tasks"
  import type {TaskData} from "@app/snowclaw/tasks"

  type Props = {
    tasks: TaskData[]
    onselect: (task: TaskData) => void
  }

  const {tasks, onselect}: Props = $props()

  const columnTasks = $derived(
    BOARD_COLUMNS.map(col => ({
      ...col,
      tasks: tasks.filter(t => col.kinds.includes(t.statusKind)),
    })),
  )
</script>

<div class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
  {#each columnTasks as column (column.key)}
    <div class="flex flex-col gap-2">
      <div class="flex items-center gap-2 rounded-lg bg-base-300 px-3 py-2 text-sm font-bold">
        <span>{column.label}</span>
        <span class="badge badge-xs badge-ghost">{column.tasks.length}</span>
      </div>
      <div class="flex flex-col gap-1">
        {#each column.tasks as task (task.event.id)}
          <button
            class="w-full cursor-pointer rounded-lg border border-base-300 bg-base-100 p-3 text-left transition-colors hover:bg-base-200"
            in:fly
            onclick={() => onselect(task)}>
            <div class="flex items-center gap-2 text-xs">
              <span class="font-mono opacity-50">{task.id}</span>
              {#if task.priority}
                {@const prio = PRIORITY_DISPLAY[task.priority]}
                {#if prio}
                  <span class="font-bold {prio.color}">{prio.label}</span>
                {/if}
              {/if}
            </div>
            <div class="mt-1 text-sm font-medium">{task.title}</div>
            {#if task.assignee}
              <div class="mt-1 text-xs opacity-50">{displayProfileByPubkey(task.assignee)}</div>
            {/if}
            {#if task.due}
              <div class="mt-1 text-xs opacity-40">Due: {task.due}</div>
            {/if}
          </button>
        {/each}
        {#if column.tasks.length === 0}
          <div
            class="rounded-lg border border-dashed border-base-300 p-4 text-center text-xs opacity-30">
            No tasks
          </div>
        {/if}
      </div>
    </div>
  {/each}
</div>
