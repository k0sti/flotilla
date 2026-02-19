<script lang="ts">
  type Props = {
    name?: string
    pubkey?: string
  }

  const {name = "Agent", pubkey}: Props = $props()
</script>

{#if pubkey}
  <a
    href="/agents/{pubkey}"
    class="inline-flex items-center gap-1 rounded-full bg-primary/10 px-1.5 py-0.5 text-xs text-primary hover:bg-primary/20"
    onclick={e => e.stopPropagation()}>
    <span>🤖</span>
    <span>{name}</span>
  </a>
{:else}
  <span
    class="inline-flex items-center gap-1 rounded-full bg-primary/10 px-1.5 py-0.5 text-xs text-primary">
    <span>🤖</span>
    <span>{name}</span>
  </span>
{/if}
