/**
 * VaultBit File Browser Block — Edit
 *
 * Handles the block editor UI:
 * - If no folder selected: shows FolderBrowser to pick a folder
 * - If folder selected: loads and displays a live file/folder preview
 */

import { useState, useEffect } from '@wordpress/element';
import { useBlockProps } from '@wordpress/block-editor';
import { Spinner, Button } from '@wordpress/components';
import apiFetch from '@wordpress/api-fetch';
import { __ } from '@wordpress/i18n';

import FolderBrowser from './components/FolderBrowser';
import DriveFileIcon from '../../../admin/app/src/components/DriveFileIcon';

/**
 * Get an icon (color + path) for a file based on its mime type.
 * Used as a fallback when no thumbnailLink is available.
 *
 * @param {string} mime
 * @return {{ color: string, icon: JSX.Element }}
 */
function getFileIconInfo(mime) {
	if (mime && mime.indexOf('video/') === 0) {
		return {
			color: '#8b5cf6',
			icon: <><polygon points="23 7 16 12 23 17 23 7" /><rect x="1" y="5" width="15" height="14" rx="2" /></>,
		};
	}
	if (mime === 'application/pdf') {
		return {
			color: '#ef4444',
			icon: <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /></>,
		};
	}
	if (mime && mime.indexOf('spreadsheet') !== -1) {
		return {
			color: '#22c55e',
			icon: <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /><line x1="8" y1="13" x2="16" y2="13" /><line x1="8" y1="17" x2="16" y2="17" /></>,
		};
	}
	if (mime && mime.indexOf('document') !== -1) {
		return {
			color: '#3b82f6',
			icon: <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /><line x1="8" y1="13" x2="16" y2="13" /><line x1="8" y1="17" x2="16" y2="17" /></>,
		};
	}
	return {
		color: '#6b7280',
		icon: <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /></>,
	};
}

/**
 * Render an icon for a preview item — real thumbnail when Drive has one,
 * a two-tone folder icon for folders, or a mime-type-specific icon otherwise.
 *
 * @param {Object} props
 * @param {Object} props.item
 * @param {number} props.size
 */
function FileIcon({ item, size = 24 }) {
	if (item.type === 'folder') {
		return (
			<svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24">
				<path d="M10 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2h-8l-2-2z" fill="#d97706" />
				<rect x="2" y="8" width="20" height="12" rx="2" fill="#fbbf24" />
			</svg>
		);
	}

	if (item.thumbnailLink && item.mimeType && item.mimeType.indexOf('image/') === 0) {
		return (
			<img
				src={`${wpApiSettings.root}vaultbit/v1/drive/image?id=${item.id}&size=100&_wpnonce=${encodeURIComponent(wpApiSettings.nonce)}`}
				alt=""
				loading="lazy"
				style={size >= 56
					? { width: '100%', height: '100%', objectFit: 'cover', borderRadius: '4px' }
					: { width: size, height: size, objectFit: 'cover', borderRadius: '4px' }}
			/>
		);
	}

	return <DriveFileIcon mimeType={item.mimeType} name={item.name} size={size} />;
}

export default function Edit({ setAttributes }) {
	const blockProps = useBlockProps();

	const [browserFolder, setBrowserFolder] = useState({ id: '', name: '' });
	const [settingsLoading, setSettingsLoading] = useState(true);
	const [folderSaveError, setFolderSaveError] = useState('');
	const [contents, setContents] = useState([]);
	const [loading, setLoading] = useState(false);
	const [browsing, setBrowsing] = useState(false);
	const [view, setView] = useState('grid');
	const [previewError, setPreviewError] = useState(false);

	/**
	 * Load the shared File Browser folder used by shortcodes and frontend blocks.
	 */
	useEffect(() => {
		let isCurrent = true;

		apiFetch({ path: '/vaultbit/v1/browser/settings' })
			.then((settings) => {
				if (isCurrent) {
					setBrowserFolder({
						id: settings.folder_id || '',
						name: settings.folder_name || '',
					});
				}
			})
			.catch((error) => {
				console.error('VaultBit: Failed to load the configured browser folder', error);
				if (isCurrent) {
					setFolderSaveError(error.message || __('Unable to load the configured File Browser folder.', 'vaultbit-for-google-drive'));
				}
			})
			.finally(() => {
				if (isCurrent) {
					setSettingsLoading(false);
				}
			});

		return () => {
			isCurrent = false;
		};
	}, []);

	/**
	 * Load view preference from WordPress user meta.
	 */
	useEffect(() => {
		apiFetch({ path: '/vaultbit/v1/user/preferences' })
			.then((data) => {
				if (data.folder_browser_view) {
					setView(data.folder_browser_view);
				}
			})
			.catch((error) => {
				console.error('VaultBit: Failed to load block editor preferences', error);
			});
	}, []);

	/**
	 * Fetch folder contents when the configured browser folder changes.
	 */
	useEffect(() => {
		if (!browserFolder.id) {
			setContents([]);
			return undefined;
		}

		let isCurrent = true;
		setLoading(true);
		setPreviewError(false);
		setContents([]);

		apiFetch({
			path: `/vaultbit/v1/drive/contents?folder_id=${encodeURIComponent(browserFolder.id)}`,
		})
			.then((res) => {
				if (!isCurrent) return;
				const folders = (res.folders || []).map(item => ({ ...item, type: 'folder' }));
				const files = (res.files || []).map(item => ({ ...item, type: 'file' }));
				setContents([...folders, ...files]);
			})
			.catch((error) => {
				if (!isCurrent) return;
				console.error('VaultBit: Failed to load file browser preview', error);
				setPreviewError(true);
				setContents([]);
			})
			.finally(() => {
				if (isCurrent) {
					setLoading(false);
				}
			});

		return () => {
			isCurrent = false;
		};
	}, [browserFolder.id]);

	/**
	 * Save the selected folder as the shared File Browser root.
	 *
	 * @param {Object} folder - Selected folder object { id, name }
	 */
	async function handleFolderSelect(folder) {
		if (!folder.id || folder.id === 'root') {
			return;
		}

		setFolderSaveError('');
		try {
			await apiFetch({
				path: '/vaultbit/v1/browser/settings',
				method: 'POST',
				data: {
					folder_id: folder.id,
					folder_name: folder.name,
				},
			});
			setBrowserFolder(folder);
			setAttributes({
				folderId: folder.id,
				folderName: folder.name,
			});
			setBrowsing(false);
		} catch (error) {
			console.error('VaultBit: Failed to save the browser folder', error);
			setFolderSaveError(error.message || __('Unable to save the File Browser folder. Please try again.', 'vaultbit-for-google-drive'));
		}
	}

	if (settingsLoading) {
		return (
			<div {...blockProps}>
				<div className="vaultbit-block-preview__loading">
					<Spinner />
				</div>
			</div>
		);
	}

	// ─── No folder selected or browsing mode ─────────────────────────────────
	if (!browserFolder.id || browsing) {
		return (
			<div {...blockProps}>
				<div className="vaultbit-block-header">
					{__('📂 VaultBit File Browser', 'vaultbit-for-google-drive')}
				</div>
				<div className="vaultbit-block-browser-wrap">
					{folderSaveError && (
						<div className="vaultbit-block-preview__empty" role="alert">
							{folderSaveError}
						</div>
					)}
					<FolderBrowser
						onSelect={handleFolderSelect}
						selected={browserFolder.id}
						onCancel={browserFolder.id ? () => setBrowsing(false) : null}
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
						{__('📂 VaultBit File Browser', 'vaultbit-for-google-drive')} &nbsp;/&nbsp; 📁 {browserFolder.name}
					</span>
					<Button
						variant="tertiary"
						onClick={() => setBrowsing(true)}
					>
						{__('Change Folder', 'vaultbit-for-google-drive')}
					</Button>
				</div>

				{folderSaveError && (
					<div className="vaultbit-block-preview__empty" role="alert">
						{folderSaveError}
					</div>
				)}

				{ /* Loading state */}
				{loading && (
					<div className="vaultbit-block-preview__loading">
						<Spinner />
					</div>
				)}

				{!loading && previewError && (
					<div className="vaultbit-block-preview__empty" role="alert">
						{__('Unable to load this file browser preview. Please try again.', 'vaultbit-for-google-drive')}
					</div>
				)}

				{ /* File list — grid or list based on user preference */}
				{!loading && contents.length > 0 && (
					view === 'grid' ? (
						<div className="vaultbit-block-preview__grid">
							{contents.map((item) => (
								<div
									key={item.id}
									className="vaultbit-block-preview__grid-item"
								>
									<span className="vaultbit-block-preview__file-icon vaultbit-block-preview__file-icon--grid">
										<FileIcon item={item} size={56} />
									</span>
									<span className="vaultbit-block-preview__file-name">
										{item.name}
									</span>
								</div>
							))}
						</div>
					) : (
						<div className="vaultbit-block-preview__file-list">
							{contents.map((item) => (
								<div
									key={item.id}
									className="vaultbit-block-preview__file-item"
								>
									<span className="vaultbit-block-preview__file-icon">
										<FileIcon item={item} size={16} />
									</span>
									<span className="vaultbit-block-preview__file-name">
										{item.name}
									</span>
									{item.size && (
										<span className="vaultbit-block-preview__file-size">
											{formatFileSize(item.size)}
										</span>
									)}
								</div>
							))}
						</div>
					)
				)}

				{ /* Empty state */}
				{!loading && !previewError && contents.length === 0 && (
					<div className="vaultbit-block-preview__empty">
						{__('No files found in this folder.', 'vaultbit-for-google-drive')}
					</div>
				)}

			</div>
		</div>
	);
}

/**
 * Format file size in human readable format.
 *
 * @param {number} bytes
 * @return {string}
 */
function formatFileSize(bytes) {
	if (bytes < 1024) return bytes + ' B';
	if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
	return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
}
