<script lang="ts">
  import Login from "@assets/icons/login-3.svg?dataurl"
  import UserPlus from "@assets/icons/user-plus.svg?dataurl"
  import Icon from "@lib/components/Icon.svelte"
  import Button from "@lib/components/Button.svelte"
  import Link from "@lib/components/Link.svelte"
  import Modal from "@lib/components/Modal.svelte"
  import ModalBody from "@lib/components/ModalBody.svelte"
  import CardButton from "@lib/components/CardButton.svelte"
  import LogIn from "@app/components/LogIn.svelte"
  import {PLATFORM_TERMS, PLATFORM_PRIVACY, PLATFORM_NAME} from "@app/core/state"
  import {pushModal} from "@app/util/modal"

  const logIn = () => pushModal(LogIn)
</script>

<Modal>
  <ModalBody>
    <div class="py-2">
      <h1 class="heading">Welcome to {PLATFORM_NAME}!</h1>
      <p class="text-center">The chat app built for self-hosted communities.</p>
    </div>
    <Button onclick={logIn}>
      <CardButton class="btn-primary">
        {#snippet icon()}
          <div><Icon icon={Login} size={7} /></div>
        {/snippet}
        {#snippet title()}
          <div>Log in</div>
        {/snippet}
        {#snippet info()}
          <div>If you've been here before, you know the drill.</div>
        {/snippet}
      </CardButton>
    </Button>
    <Button onclick={() => window.location.href = '/register'} class="btn-neutral">
      <CardButton>
        {#snippet icon()}
          <div><Icon icon={UserPlus} size={7} /></div>
        {/snippet}
        {#snippet title()}
          <div>Register</div>
        {/snippet}
        {#snippet info()}
          <div>Submit your details to request access to the Nomen test server.</div>
        {/snippet}
      </CardButton>
    </Button>
    <p class="text-center text-xs opacity-75">
      By using {PLATFORM_NAME}, you consent to our
      <Link external class="link" href={PLATFORM_TERMS}>Terms of Service</Link> and
      <Link external class="link" href={PLATFORM_PRIVACY}>Privacy Policy</Link>.
    </p>
  </ModalBody>
</Modal>
