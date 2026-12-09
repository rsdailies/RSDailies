<script lang="ts">
import { AppRowActions } from '@shared/ui';

let { pinned, hidden, taskName = '', onPin, onHide, onDelete = undefined } = $props();
</script>

<AppRowActions {pinned} {hidden} {taskName} {onPin} {onHide} showDelete={Boolean(onDelete)} {onDelete} />
