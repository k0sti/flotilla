import {writable} from "svelte/store"
import {sortBy} from "@welshman/lib"
import type {TrustedEvent} from "@welshman/util"
import {repository} from "@welshman/app"
import {TASK_DEFINITION, TASK_STATUS_KINDS, TASK_RUN_STATE} from "@app/core/state"

// Status kind to label/color mapping
export const STATUS_MAP: Record<number, {label: string; color: string; group: string}> = {
  1630: {label: "Open", color: "badge-ghost", group: "open"},
  1631: {label: "Done", color: "badge-success", group: "done"},
  1632: {label: "Cancelled", color: "badge-error", group: "done"},
  1633: {label: "Draft", color: "badge-ghost opacity-50", group: "open"},
  1634: {label: "Executing", color: "badge-info", group: "progress"},
  1635: {label: "Blocked", color: "badge-warning", group: "progress"},
  1636: {label: "Review", color: "badge-secondary", group: "review"},
  1637: {label: "Failed", color: "badge-error", group: "done"},
}

export const BOARD_COLUMNS = [
  {key: "open", label: "Open", kinds: [1630, 1633]},
  {key: "progress", label: "In Progress", kinds: [1634, 1635]},
  {key: "review", label: "Review", kinds: [1636]},
  {key: "done", label: "Done", kinds: [1631, 1632, 1637]},
]

export type TaskData = {
  event: TrustedEvent
  id: string
  title: string
  description: string
  priority: string
  project: string
  number: string
  assignee: string
  due: string
  labels: string[]
  statusKind: number
  statusLabel: string
  statusColor: string
  statusGroup: string
  statusHistory: TrustedEvent[]
  runState: TrustedEvent | null
}

function getTag(event: TrustedEvent, name: string): string {
  return event.tags.find(t => t[0] === name)?.[1] ?? ""
}

function getTags(event: TrustedEvent, name: string): string[] {
  return event.tags.filter(t => t[0] === name).map(t => t[1])
}

// Reactive task store
export const tasks = writable<TaskData[]>([])

let tasksInitialized = false

export function initTaskStore() {
  if (tasksInitialized) return
  tasksInitialized = true

  const update = () => {
    const taskEvents = repository.query([{kinds: [TASK_DEFINITION]}])
    const statusEvents = repository.query([{kinds: TASK_STATUS_KINDS}])
    const runStateEvents = repository.query([{kinds: [TASK_RUN_STATE]}])

    // Index status events by task event ID (from e tag)
    const statusByTask = new Map<string, TrustedEvent[]>()
    for (const se of statusEvents) {
      const taskId = se.tags.find(t => t[0] === "e")?.[1]
      if (taskId) {
        if (!statusByTask.has(taskId)) statusByTask.set(taskId, [])
        statusByTask.get(taskId)!.push(se)
      }
    }

    // Index run state by task event ID
    const runByTask = new Map<string, TrustedEvent>()
    for (const re of runStateEvents) {
      const taskId = re.tags.find(t => t[0] === "e")?.[1]
      if (taskId) {
        const existing = runByTask.get(taskId)
        if (!existing || re.created_at > existing.created_at) {
          runByTask.set(taskId, re)
        }
      }
    }

    const result: TaskData[] = taskEvents.map(event => {
      const history = sortBy(e => e.created_at, statusByTask.get(event.id) ?? [])
      const latestStatus = history.length > 0 ? history[history.length - 1] : null
      const statusKind = latestStatus?.kind ?? 1630
      const statusInfo = STATUS_MAP[statusKind] ?? STATUS_MAP[1630]

      return {
        event,
        id: `${getTag(event, "project") || "TASK"}-${getTag(event, "number") || event.id.slice(0, 6)}`,
        title:
          getTag(event, "subject") ||
          getTag(event, "title") ||
          event.content?.slice(0, 60) ||
          "Untitled",
        description: event.content || getTag(event, "description") || "",
        priority: getTag(event, "priority") || "medium",
        project: getTag(event, "project") || "",
        number: getTag(event, "number") || "",
        assignee: getTag(event, "assignee") || event.tags.find(t => t[0] === "p")?.[1] || "",
        due: getTag(event, "due") || "",
        labels: getTags(event, "t"),
        statusKind,
        statusLabel: statusInfo.label,
        statusColor: statusInfo.color,
        statusGroup: statusInfo.group,
        statusHistory: history,
        runState: runByTask.get(event.id) ?? null,
      }
    })

    tasks.set(
      sortBy(t => {
        const p = {highest: 0, high: 1, p1: 0, p2: 1, medium: 2, p3: 2, low: 3, p4: 3, lowest: 4}
        return (p as any)[t.priority] ?? 2
      }, result),
    )
  }

  repository.on("update", update)
  update()
}

// Priority display helpers
export const PRIORITY_DISPLAY: Record<string, {label: string; color: string}> = {
  p1: {label: "P1", color: "text-error"},
  highest: {label: "P1", color: "text-error"},
  p2: {label: "P2", color: "text-warning"},
  high: {label: "P2", color: "text-warning"},
  p3: {label: "P3", color: "text-info"},
  medium: {label: "P3", color: "text-info"},
  p4: {label: "P4", color: "text-base-content/50"},
  low: {label: "P4", color: "text-base-content/50"},
  lowest: {label: "P5", color: "text-base-content/30"},
}
