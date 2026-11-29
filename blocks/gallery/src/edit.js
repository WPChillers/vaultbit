/**
 * VaultBit Gallery Block — Edit
 *
 * Handles the block editor UI:
 * - If no folder selected: shows FolderBrowser to pick a folder
 * - If folder selected: loads and displays a live image preview
 */

import { useState, useEffect } from '@wordpress/element';
import { useBlockProps } from '@wordpress/block-editor';
import { Spinner, Button } from '@wordpress/components';
import apiFetch from '@wordpress/api-fetch';
import { __ } from '@wordpress/i18n';

import FolderBrowser from './components/FolderBrowser';

export default function Edit({ attributes, setAttributes }) {
	const { folderId, folderName } = attributes;
	const blockProps = useBlockProps();

	const [images, setImages] = useState([]);
	const [loading, setLoading] = useState(false);
	const [browsing, setBrowsing] = useState(false);
	const [previewError, setPreviewError] = useState(false);

	/**
	 * Fetch images when folderId is set or changed.
	 */
	useEffect(() => {
		if (!folderId) return;

		setLoading(true);
		setPreviewError(false);

		apiFetch({
			path: `/vaultbit/v1/drive/images?folder_id=${folderId}`,
		})
			.then((res) => {
				setImages(res.images || []);
			})
			.catch((error) => {
				console.error('VaultBit: Failed to load gallery preview', error);
				setPreviewError(true);
				setImages([]);
			})
			.finally(() => {
				setLoading(false);
			});
	}, [folderId]);

	/**
	 * Called when user navigates/selects a folder in FolderBrowser.
	 * Only updates local state — does not save to block attributes yet.
	 *
	 * @param {Object} folder - Selected folder object { id, name }
	 */
	function handleFolderSelect(folder) {
		setAttributes({
			folderId: folder.id,
			folderName: folder.name,
		});
	}



	// ─── No folder selected or browsing mode ─────────────────────────────────
	if (!folderId || browsing) {
		return (
			<div {...blockProps}>
				<div className="vaultbit-block-header">
					{__('📷 VaultBit Gallery', 'vaultbit-for-google-drive')}
				</div>
				<div className="vaultbit-block-browser-wrap">
					<FolderBrowser
						onSelect={handleFolderSelect}
						selected={folderId}
						onCancel={folderId ? () => setBrowsing(false) : null}
					/>
				</div>
			</div>
		);
	}

	// ─── Folder selected — show live preview ─────────────────────────────────
	return (
		<div {...blockProps}>
			<div className="vaultbit-block-preview">
				{ /* Header */}
				<div className="vaultbit-block-preview__header">
					<span className="vaultbit-block-preview__folder-name">
						{__('📷 VaultBit Gallery', 'vaultbit-for-google-drive')} &nbsp;/&nbsp; 📁 {folderName}
					</span>
					<Button
						variant="tertiary"
						onClick={() => {
							setBrowsing(true);
						}}
					>
						{__('Change Folder', 'vaultbit-for-google-drive')}
					</Button>
				</div>

				{ /* Loading state */}
				{loading && (
					<div className="vaultbit-block-preview__loading">
						<Spinner />
					</div>
				)}

				{!loading && previewError && (
					<div className="vaultbit-block-preview__empty" role="alert">
						{__('Unable to load this gallery preview. Please try again.', 'vaultbit-for-google-drive')}
					</div>
				)}

				{ /* Image grid */}
				{!loading && images.length > 0 && (
					<div className="vaultbit-block-preview__grid">
						{images.map((image) => (
							<div
								key={image.id}
								className="vaultbit-block-preview__item"
							>
								<img
									src={`${wpApiSettings.root}vaultbit/v1/drive/image?id=${image.id}&size=100&_wpnonce=${encodeURIComponent(wpApiSettings.nonce)}`}
									alt={image.name}
									loading="lazy"
								/>
							</div>
						))}
					</div>
				)}

				{ /* Empty state */}
				{!loading && !previewError && images.length === 0 && (
					<div className="vaultbit-block-preview__empty">
						{__('No images found in this folder.', 'vaultbit-for-google-drive')}
					</div>
				)}
			</div>
		</div>
	);
}
