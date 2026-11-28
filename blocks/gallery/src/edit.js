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

import FolderBrowser from './components/FolderBrowser';

export default function Edit({ attributes, setAttributes }) {
	const { folderId, folderName } = attributes;
	const blockProps = useBlockProps();

	const [images, setImages] = useState([]);
	const [loading, setLoading] = useState(false);
	const [browsing, setBrowsing] = useState(false);

	/**
	 * Fetch images when folderId is set or changed.
	 */
	useEffect(() => {
		if (!folderId) return;

		setLoading(true);

		apiFetch({
			path: `/vaultbit/v1/drive/images?folder_id=${folderId}`,
		})
			.then((res) => {
				setImages(res.images || []);
			})
			.catch(() => {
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
					📷 VaultBit Gallery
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
						📷 VaultBit Gallery &nbsp;/&nbsp; 📁 {folderName}
					</span>
					<Button
						variant="tertiary"
						onClick={() => {
							setBrowsing(true);
						}}
					>
						Change Folder
					</Button>
				</div>

				{ /* Loading state */}
				{loading && (
					<div className="vaultbit-block-preview__loading">
						<Spinner />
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
									src={`${wpApiSettings.root}vaultbit/v1/drive/image?id=${image.id}&size=small`}
									alt={image.name}
									loading="lazy"
								/>
							</div>
						))}
					</div>
				)}

				{ /* Empty state */}
				{!loading && images.length === 0 && (
					<div className="vaultbit-block-preview__empty">
						No images found in this folder.
					</div>
				)}
			</div>
		</div>
	);
}
