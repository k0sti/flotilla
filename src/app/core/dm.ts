import {uniq} from "@welshman/lib"
import {sendWrapped as welshmanSendWrapped, publishThunk, MergedThunk} from "@welshman/app"
import type {SendWrappedOptions} from "@welshman/app"
import {PLATFORM_DM_RELAY_ONLY, PLATFORM_RELAYS} from "@app/core/state"

export const sendWrapped = async ({event, recipients, ...options}: SendWrappedOptions) => {
  if (!PLATFORM_DM_RELAY_ONLY || PLATFORM_RELAYS.length === 0) {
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
