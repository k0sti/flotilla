<script lang="ts">
  import {displayProfileByPubkey} from "@welshman/app"
  import {PRIORITY_DISPLAY} from "@app/snowclaw/tasks"
  import type {TaskData} from "@app/snowclaw/tasks"

  type Props = {
    task: TaskData
    onselect: () => void
  }

  const {task, onselect}: Props = $props()

  const prio = $derived(PRIORITY_DISPLAY[task.priority] ?? {label: task.priority, color: ""})
  const assigneeName = $derived(task.assignee ? displayProfileByPubkey(task.assignee) : "—")
</script>

<td class="cursor-pointer" onclick={onselect}>
  <span class="font-bold {prio.color}">{prio.label}</span>
</td>
<td class="cursor-pointer font-mono text-xs" onclick={onselect}>{task.id}</td>
<td class="cursor-pointer font-medium" onclick={onselect}>{task.title}</td>
<td class="cursor-pointer" onclick={onselect}>
  <span class="badge badge-sm {task.statusColor}">{task.statusLabel}</span>
</td>
<td class="cursor-pointer text-sm" onclick={onselect}>{assigneeName}</td>
<td class="cursor-pointer text-sm" onclick={onselect}>{task.due || "—"}</td>
