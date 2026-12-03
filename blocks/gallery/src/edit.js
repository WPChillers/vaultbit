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

export default function Edit({ setAttributes }) {
	const blockProps = useBlockProps();

	const [galleryFolder, setGalleryFolder] = useState({ id: '', name: '' });
	const [settingsLoading, setSettingsLoading] = useState(true);
	const [images, setImages] = useState([]);
	const [loading, setLoading] = useState(false);
	const [browsing, setBrowsing] = useState(false);
	const [previewError, setPreviewError] = useState(false);
	const [folderSaveError, setFolderSaveError] = useState('');
	const [savingFolder, setSavingFolder] = useState(false);

	useEffect(() => {
		apiFetch({ path: '/vaultbit/v1/gallery/settings' })
			.then((settings) => {
				setGalleryFolder({
					id: settings.folder_id || '',
					name: settings.folder_name || '',
				});
			})
			.catch((error) => {
				console.error('VaultBit: Failed to load the configured gallery folder', error);
				setFolderSaveError(error.message || __('Unable to load the configured Gallery folder.', 'vaultbit-for-google-drive'));
			})
			.finally(() => {
				setSettingsLoading(false);
			});
	}, []);

	/**
	 * Fetch images when the configured Gallery folder changes.
	 */
	useEffect(() => {
		if (!galleryFolder.id) {
			setImages([]);
			return undefined;
		}

		let isCurrent = true;
		setLoading(true);
		setPreviewError(false);
		setImages([]);

		apiFetch({
			path: `/vaultbit/v1/drive/images?folder_id=${encodeURIComponent(galleryFolder.id)}`,
		})
			.then((res) => {
				if (!isCurrent) return;
				setImages(res.images || []);
			})
			.catch((error) => {
				if (!isCurrent) return;
				console.error('VaultBit: Failed to load gallery preview', error);
				setPreviewError(true);
				setImages([]);
			})
			.finally(() => {
				if (isCurrent) {
					setLoading(false);
				}
			});

		return () => {
			isCurrent = false;
		};
	}, [galleryFolder.id]);

	/**
	 * Save the selected folder as the site's Gallery folder setting.
	 *
	 * @param {Object} folder - Selected folder object { id, name }
	 */
	async function handleFolderSelect(folder) {
		setSavingFolder(true);
		setFolderSaveError('');

		try {
			await apiFetch({
				path: '/vaultbit/v1/gallery/settings',
				method: 'POST',
				data: {
					folder_id: folder.id,
					folder_name: folder.name,
				},
			});
			setGalleryFolder(folder);
			setAttributes({
				folderId: folder.id,
				folderName: folder.name,
			});
			setBrowsing(false);
		} catch (error) {
			console.error('VaultBit: Failed to save the gallery folder', error);
			setFolderSaveError(error.message || __('Unable to save the Gallery folder. Please try again.', 'vaultbit-for-google-drive'));
		} finally {
			setSavingFolder(false);
		}
	}

	// ─── No folder selected or browsing mode ─────────────────────────────────
	if (settingsLoading) {
		return (
			<div {...blockProps}>
				<div className="vaultbit-block-preview__loading">
					<Spinner />
				</div>
			</div>
		);
	}

	if (!galleryFolder.id || browsing) {
		return (
			<div {...blockProps}>
				<div className="vaultbit-block-header">
					{__('📷 VaultBit Gallery', 'vaultbit-for-google-drive')}
				</div>
				<div className="vaultbit-block-browser-wrap">
					{folderSaveError && (
						<div className="vaultbit-block-preview__empty" role="alert">
							{folderSaveError}
						</div>
					)}
					{savingFolder && (
						<div className="vaultbit-block-preview__loading">
							<Spinner />
						</div>
					)}
					<FolderBrowser
						onSelect={handleFolderSelect}
						selected={galleryFolder.id}
						onCancel={galleryFolder.id ? () => setBrowsing(false) : null}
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
						{__('📷 VaultBit Gallery', 'vaultbit-for-google-drive')} &nbsp;/&nbsp; 📁 {galleryFolder.name}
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
									src={`${wpApiSettings.root}vaultbit/v1/drive/image?id=${encodeURIComponent(image.id)}&size=100&folder_id=${encodeURIComponent(galleryFolder.id)}&_wpnonce=${encodeURIComponent(wpApiSettings.nonce)}`}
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
