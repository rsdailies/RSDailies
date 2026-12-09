<script lang="ts">
import ModalFrame from './modal/ModalFrame.svelte';

let {
	isOpen,
	title,
	message,
	confirmLabel = 'Confirm',
	onClose,
	onConfirm,
} = $props<{
	isOpen: boolean;
	title: string;
	message: string;
	confirmLabel?: string;
	onClose: () => void;
	onConfirm: () => void;
}>();

function handleConfirm() {
	onConfirm();
	onClose();
}
</script>

<ModalFrame title={title} titleId="confirm-dialog-title" {isOpen} {onClose}>
	<p class="ds-modal-copy">{message}</p>
	<div class="ds-modal-footer">
		<button type="button" class="ds-button ds-button-secondary" onclick={onClose}>Cancel</button>
		<button type="button" class="ds-button ds-button-danger" onclick={handleConfirm}>{confirmLabel}</button>
	</div>
</ModalFrame>
