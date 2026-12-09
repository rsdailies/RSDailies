<script lang="ts">
let { id = '', title, titleId = '', isOpen, onClose, children } = $props();
let closeButton = $state<HTMLButtonElement | null>(null);
let dialogCard = $state<HTMLDivElement | null>(null);
let restoreTarget: HTMLElement | null = null;

function handleBackdropClick(e: MouseEvent) {
	if (e.target === e.currentTarget) onClose();
}

$effect(() => {
	if (typeof document === 'undefined' || !isOpen) return;
	restoreTarget = document.activeElement instanceof HTMLElement ? document.activeElement : null;
	const focusFrame = requestAnimationFrame(() => closeButton?.focus());
	const handleKeydown = (e: KeyboardEvent) => {
		if (e.key === 'Escape') onClose();
		if (e.key !== 'Tab' || !dialogCard) return;
		const focusable = Array.from(
			dialogCard.querySelectorAll<HTMLElement>(
				'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
			),
		);
		if (focusable.length === 0) return;
		const first = focusable[0];
		const last = focusable[focusable.length - 1];
		if (e.shiftKey && document.activeElement === first) {
			e.preventDefault();
			last.focus();
		} else if (!e.shiftKey && document.activeElement === last) {
			e.preventDefault();
			first.focus();
		}
	};
	document.addEventListener('keydown', handleKeydown);
	return () => {
		cancelAnimationFrame(focusFrame);
		document.removeEventListener('keydown', handleKeydown);
		if (restoreTarget?.isConnected) restoreTarget.focus();
		restoreTarget = null;
	};
});
</script>

{#if isOpen}
	<div class="ds-modal-shell" id={id || undefined} tabindex="-1" role="presentation" onclick={handleBackdropClick}>
		<div class="ds-modal-frame ds-modal-frame-centered ds-modal-frame-wide">
		<div bind:this={dialogCard} class="ds-modal-card" role="dialog" aria-modal="true" aria-labelledby={titleId || undefined}>
				<div class="ds-modal-header">
					<h2 class="ds-modal-title" id={titleId || undefined}>{title}</h2>
					<button bind:this={closeButton} type="button" class="ds-modal-close" aria-label="Close" onclick={onClose}></button>
				</div>
				<div class="ds-modal-body">
					{@render children()}
				</div>
			</div>
		</div>
	</div>
{/if}
