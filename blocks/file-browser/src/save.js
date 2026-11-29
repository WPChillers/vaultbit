/**
 * VaultBit File Browser Block — Save
 *
 * Stores fallback markup; PHP suppresses this block when Shortcode mode is active.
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
