import {uniq} from "@welshman/lib"
import {get} from "svelte/store"
import {sendWrapped as welshmanSendWrapped, publishThunk, MergedThunk} from "@welshman/app"
import type {SendWrappedOptions} from "@welshman/app"
import {platformDmRelayOnly, PLATFORM_RELAYS} from "@app/core/state"

export const sendWrapped = async ({event, recipients, ...options}: SendWrappedOptions) => {
  if (!get(platformDmRelayOnly) || PLATFORM_RELAYS.length === 0) {
    return welshmanSendWrapped({event, recipients, ...options})
  }

  return new MergedThunk(
    await Promise.all(
      uniq(recipients).map(async (recipient: string) => {
        return publishThunk({event, relays: PLATFORM_RELAYS, recipient, ...options})
      }),
    ),
  )
}
