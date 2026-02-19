<script lang="ts">
  import {goto} from "$app/navigation"

  type Props = {
    name?: string
  }

  const {name = "Agent"}: Props = $props()

  const navigate = (e: MouseEvent) => {
    e.stopPropagation()
    e.preventDefault()
    goto("/config")
  }
</script>

<span
  role="link"
  tabindex="0"
  class="inline-flex cursor-pointer items-center gap-1 rounded-full bg-primary/10 px-1.5 py-0.5 text-xs text-primary transition-colors hover:bg-primary/20"
  onclick={navigate}
  onkeydown={e => e.key === "Enter" && navigate(e as unknown as MouseEvent)}>
  <span>🤖</span>
  <span>{name}</span>
</span>
