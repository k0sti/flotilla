<script lang="ts">
  type Props = {
    name?: string
  }

  const {name = "Agent"}: Props = $props()
</script>

<span
  class="inline-flex items-center gap-1 rounded-full bg-primary/10 px-1.5 py-0.5 text-xs text-primary">
  <span>🤖</span>
  <span>{name}</span>
</span>
