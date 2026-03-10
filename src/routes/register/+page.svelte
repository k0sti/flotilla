<script lang="ts">
  import * as nip19 from "nostr-tools/nip19"
  import {goto} from "$app/navigation"
  import {pubkey, publishThunk} from "@welshman/app"
  import {makeEvent} from "@welshman/util"
  import Button from "@lib/components/Button.svelte"
  import Page from "@lib/components/Page.svelte"
  import PageHeader from "@lib/components/PageHeader.svelte"
  import Field from "@lib/components/Field.svelte"
  import Spinner from "@lib/components/Spinner.svelte"
  import {pushToast} from "@app/util/toast"

  const REGISTRATION_RELAY = "wss://strfry.atlantislabs.space"
  const REGISTRATION_KIND = 30078
  const REGISTRATION_D = "nomen/registration"

  const decodeNpub = (value: string) => {
    const trimmed = value.trim()

    if (!trimmed) return ""
    if (/^[0-9a-f]{64}$/i.test(trimmed)) return trimmed.toLowerCase()

    const decoded = nip19.decode(trimmed)
    if (decoded.type !== "npub") {
      throw new Error("Invalid npub")
    }

    return decoded.data
  }

  const submit = async () => {
    if (!currentPubkey) {
      return pushToast({
        theme: "error",
        message: "Log in with the same Nostr identity before submitting.",
      })
    }

    loading = true

    try {
      const requestedPubkey = decodeNpub(npub)

      if (!requestedPubkey) {
        throw new Error("npub is required")
      }

      if (!name.trim()) {
        throw new Error("name is required")
      }

      if (requestedPubkey !== currentPubkey) {
        throw new Error("For now, the submitted npub must match your logged-in Nostr identity")
      }

      const event = makeEvent(REGISTRATION_KIND, {
        content: JSON.stringify({
          npub: requestedPubkey,
          type,
          name: name.trim(),
        }),
        tags: [
          ["d", REGISTRATION_D],
          ["p", requestedPubkey],
          ["type", type],
          ["name", name.trim()],
        ],
      })

      await publishThunk({event, relays: [REGISTRATION_RELAY]}).complete
      pushToast({message: "Registration submitted"})
      goto("/")
    } catch (e) {
      pushToast({theme: "error", message: e instanceof Error ? e.message : "Registration failed"})
    } finally {
      loading = false
    }
  }

  const currentPubkey = $derived($pubkey || "")
  let npub = $state("")
  let type = $state<"human" | "agent">("human")
  let name = $state("")
  let loading = $state(false)
</script>

<Page class="cw-full max-w-xl px-4 py-8">
  <div class="mx-auto flex w-full flex-col gap-6">
    <PageHeader>
      {#snippet title()}
        Register
      {/snippet}
      {#snippet info()}
        Minimal registration for the Nomen test server.
      {/snippet}
    </PageHeader>

    <div class="card2 bg-alt text-sm opacity-80">
      Submit with the same Nostr identity you want approved in Zooid.
    </div>

    <Field>
      {#snippet label()}<p>npub</p>{/snippet}
      {#snippet input()}
        <input class="input input-bordered w-full" bind:value={npub} placeholder="npub1..." />
      {/snippet}
    </Field>

    <Field>
      {#snippet label()}<p>Type</p>{/snippet}
      {#snippet input()}
        <select class="select select-bordered w-full" bind:value={type}>
          <option value="human">Human</option>
          <option value="agent">Agent</option>
        </select>
      {/snippet}
    </Field>

    <Field>
      {#snippet label()}<p>Name</p>{/snippet}
      {#snippet input()}
        <input class="input input-bordered w-full" bind:value={name} placeholder="Display name" />
      {/snippet}
    </Field>

    <div class="flex gap-3">
      <Button class="btn btn-link" onclick={() => goto("/")}>Back</Button>
      <Button class="btn btn-primary" onclick={submit} disabled={loading}>
        <Spinner {loading}>Submit registration</Spinner>
      </Button>
    </div>
  </div>
</Page>
