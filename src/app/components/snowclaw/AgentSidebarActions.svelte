<script lang="ts">
  import {now} from "@welshman/lib"
  import type {TrustedEvent} from "@welshman/util"
  import {displayProfileByPubkey} from "@welshman/app"

  type Props = {
    events: TrustedEvent[]
  }

  const {events}: Props = $props()

  function getAction(e: TrustedEvent): string {
    return e.tags.find(t => t[0] === "action")?.[1] ?? "unknown"
  }

  function getStatus(e: TrustedEvent): string {
    return e.tags.find(t => t[0] === "status")?.[1] ?? ""
  }

  function statusIcon(status: string): string {
    switch (status) {
      case "ok":
        return "✅"
      case "error":
        return "❌"
      case "denied":
        return "🚫"
      case "pending":
        return "⏳"
      default:
        return "→"
    }
  }

  function timeAgo(ts: number): string {
    const diff = now() - ts
    if (diff < 60) return "now"
    if (diff < 3600) return `${Math.floor(diff / 60)}m`
    if (diff < 86400) return `${Math.floor(diff / 3600)}h`
    return `${Math.floor(diff / 86400)}d`
  }

  // Pair requests with responses (responses have an e tag referencing the request)
  const actionPairs = $derived(() => {
    const responses = new Map<string, TrustedEvent>()
    const requests: TrustedEvent[] = []

    for (const e of events) {
      const replyTo = e.tags.find(t => t[0] === "e" && t[3] === "reply")?.[1]
      if (replyTo) {
        responses.set(replyTo, e)
      } else {
        requests.push(e)
      }
    }

    return requests.slice(0, 8).map(req => ({
      request: req,
      response: responses.get(req.id),
      action: getAction(req),
      status: responses.has(req.id) ? getStatus(responses.get(req.id)!) : "",
      sender: displayProfileByPubkey(req.pubkey),
      time: timeAgo(req.created_at),
    }))
  })

  let expanded = $state(false)
</script>

<button
  class="flex w-full items-center justify-between px-2 py-1 text-xs font-semibold uppercase tracking-wider opacity-50 hover:opacity-80"
  onclick={() => (expanded = !expanded)}>
  <span>Recent Actions</span>
  <span class="badge badge-ghost badge-xs">{events.length}</span>
</button>

{#if expanded}
  <div class="space-y-0.5">
    {#each actionPairs() as pair}
      <div class="flex items-center gap-2 px-2 py-0.5 text-xs">
        <span class="flex-shrink-0">{statusIcon(pair.status)}</span>
        <span class="min-w-0 flex-1 truncate font-mono">{pair.action}</span>
        <span class="flex-shrink-0 opacity-40">{pair.time}</span>
      </div>
    {/each}
    {#if events.length === 0}
      <div class="px-2 py-1 text-xs opacity-30">No recent actions</div>
    {/if}
  </div>
{/if}
