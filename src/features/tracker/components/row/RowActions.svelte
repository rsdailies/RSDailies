<script lang="ts">
import { AppRowActions } from '@shared/ui';

let { pinned, hidden, onPin, onHide, onDelete = undefined } = $props();
</script>

<AppRowActions {pinned} {hidden} {onPin} {onHide} showDelete={Boolean(onDelete)} {onDelete} />
