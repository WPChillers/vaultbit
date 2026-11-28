/**
 * VaultBit File Browser Block — Save
 *
 * Returns null because the block is rendered server-side via shortcode.
 * The actual output is handled by PHP using the saved attributes.
 */

import { useBlockProps } from '@wordpress/block-editor';

export default function save({ attributes }) {
	const { folderId } = attributes;

	return (
		<div {...useBlockProps.save()}>
			{folderId && `[vaultbit_browser folder_id="${folderId}"]`}
		</div>
	);
}
