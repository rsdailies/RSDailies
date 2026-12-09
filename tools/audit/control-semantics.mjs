import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = fileURLToPath(new URL('../../', import.meta.url));
const sourceRoots = ['src/app', 'src/features', 'src/shared', 'src/entities', 'src/pages'];
const sourceExtensions = /\.(astro|svelte)$/;
const violations = [];
const totals = { buttons: 0, links: 0, formControls: 0, externalLinks: 0 };

function lineNumber(text, offset) {
	return text.slice(0, offset).split('\n').length;
}

function attribute(tag, name) {
	const match = tag.match(new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|\\{([^}]*)\\})`, 'i'));
	return match ? (match[1] ?? match[2] ?? match[3] ?? '').trim() : null;
}

function hasAttribute(tag, name) {
	return new RegExp(`\\b${name}\\s*=`, 'i').test(tag);
}

function hasAttributeOrShorthand(tag, name) {
	return hasAttribute(tag, name) || new RegExp(`\\{${name}\\}`, 'i').test(tag);
}

async function walk(currentPath) {
	const entries = await readdir(currentPath, { withFileTypes: true });
	for (const entry of entries) {
		const fullPath = path.join(currentPath, entry.name);
		if (entry.isDirectory()) {
			await walk(fullPath);
			continue;
		}
		if (!sourceExtensions.test(entry.name)) continue;
		await inspectFile(fullPath);
	}
}

async function inspectFile(filePath) {
	const text = await readFile(filePath, 'utf8');
	const relativePath = path.relative(repoRoot, filePath);
	const openingTags = /<(button|a|input|select|textarea)\b[\s\S]*?>/gi;

	for (const match of text.matchAll(openingTags)) {
		const tag = match[0];
		const element = match[1].toLowerCase();
		const offset = match.index ?? 0;
		const location = `${relativePath}:${lineNumber(text, offset)}`;

		if (element === 'button') {
			totals.buttons += 1;
			if (!hasAttributeOrShorthand(tag, 'type'))
				violations.push(`${location}: native button is missing an explicit type`);
			continue;
		}

		if (element === 'a') {
			totals.links += 1;
			const href = attribute(tag, 'href');
			if (!hasAttributeOrShorthand(tag, 'href')) violations.push(`${location}: anchor has no usable href`);
			if (href === '' || href === '#') violations.push(`${location}: anchor has an empty or hash-only href`);
			if (href?.startsWith('http://') || href?.startsWith('https://') || attribute(tag, 'target') === '_blank') {
				totals.externalLinks += 1;
				if (
					attribute(tag, 'target') === '_blank' &&
					!/\b(?:noopener|noreferrer)\b/i.test(attribute(tag, 'rel') || '')
				) {
					violations.push(`${location}: target=_blank link is missing noopener/noreferrer rel`);
				}
			}
			continue;
		}

		totals.formControls += 1;
		const hasExplicitName = hasAttribute(tag, 'aria-label') || hasAttribute(tag, 'aria-labelledby');
		const id = attribute(tag, 'id');
		const hasForLabel =
			id &&
			new RegExp(`<label\\b[^>]*\\bfor\\s*=\\s*["']${id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}["']`, 'i').test(text);
		const previousText = text.slice(0, offset);
		const isInsideLabel = previousText.lastIndexOf('<label') > previousText.lastIndexOf('</label>');
		const nearbyText = text.slice(Math.max(0, offset - 300), offset);
		const hasDynamicForLabel =
			id && (id.startsWith('{') || tag.includes('id={`')) && nearbyText.includes('<label for={`');
		if (!hasExplicitName && !hasForLabel && !isInsideLabel && !hasDynamicForLabel) {
			violations.push(`${location}: ${element} has no explicit or associated accessible label`);
		}
	}
}

for (const root of sourceRoots) await walk(path.join(repoRoot, root));

assert.equal(violations.length, 0, `Control semantics audit failed:\n${violations.join('\n')}`);
console.log(
	`Control semantics audit passed: ${totals.buttons} buttons, ${totals.links} links (${totals.externalLinks} external), and ${totals.formControls} labelled form controls.`,
);
