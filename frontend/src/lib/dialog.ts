/**
 * Closes a <dialog> after its close animation has played.
 *
 * Chrome can animate a dialog out after `close()` (`transition-behavior: allow-discrete` on `display` and
 * `overlay`), but Safari, iOS included, hides it at once. So this sets `data-closing`, which the dialog's CSS
 * styles as its closed look, waits for the transitions that starts, and only then calls `close()`.
 * A dialog without such transitions closes straight away.
 */
export async function closeDialog(dialog: HTMLDialogElement) {
  if (!dialog.open || dialog.hasAttribute('data-closing')) return
  dialog.setAttribute('data-closing', '')
  // getAnimations() includes the backdrop's and settles style first, so the new transitions are already listed.
  const animations = dialog.getAnimations({subtree: true}).filter((a) => a instanceof CSSTransition)
  await Promise.allSettled(animations.map((a) => a.finished))
  // Reopened while animating out: leave it open.
  if (!dialog.hasAttribute('data-closing')) return
  dialog.close()
  dialog.removeAttribute('data-closing')
}

/** Opens a dialog as a modal, cancelling a close animation that is still running. */
export function openDialog(dialog: HTMLDialogElement) {
  dialog.removeAttribute('data-closing')
  if (!dialog.open) dialog.showModal()
}

/**
 * Animates the close requests the browser handles itself (Escape, and a tap outside with `closedby="any"`).
 * Where the browser lets the `cancel` event be cancelled, the dialog animates out; otherwise it closes at once.
 */
export function animateCloseRequests(dialog: HTMLDialogElement) {
  dialog.addEventListener('cancel', (event) => {
    event.preventDefault()
    void closeDialog(dialog)
  })
}
