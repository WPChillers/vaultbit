/**
 * VaultBit File Browser Block — Folder Browser Component
 *
 * Adapted from the admin app FolderBrowser for use inside the block editor.
 * Uses @wordpress/api-fetch instead of vaultbitAdminData for REST API calls.
 * Shows folders and files side by side.
 * Click to navigate into folder and select it.
 *
 * @param {Function}      onSelect  Called with { id, name } when a folder is selected.
 * @param {Function|null} onCancel  Called when user cancels.
 * @param {string}        selected  Currently selected folder ID.
 */

import { useState, useEffect } from '@wordpress/element';
import apiFetch from '@wordpress/api-fetch';
import { __ } from '@wordpress/i18n';
import DriveFileIcon from '../../../../admin/app/src/components/DriveFileIcon';

const FolderBrowser = ({ onSelect, onCancel, selected }) => {
	const [folders, setFolders] = useState([]);
	const [files, setFiles] = useState([]);
	const [isLoading, setIsLoading] = useState(true);
	const [error, setError] = useState('');
	const [history, setHistory] = useState([{ id: 'root', name: __('My Drive', 'vaultbit-for-google-drive') }]);
	const [view, setView] = useState('grid');

	useEffect(() => {
		loadUserPreferences();
	}, []);

	useEffect(() => {
		let isCurrent = true;
		fetchContents(currentFolder().id, () => isCurrent);

		return () => {
			isCurrent = false;
		};
	}, [history]);

	const loadUserPreferences = async () => {
		try {
			const data = await apiFetch({ path: '/vaultbit/v1/user/preferences' });
			if (data.file_browser_block_view) {
				setView(data.file_browser_block_view);
			}
		} catch (err) {
			console.error('VaultBit: Failed to load block editor preferences', err);
		}
	};

	const saveViewPreference = async (newView) => {
		setView(newView);
		try {
			await apiFetch({
				path: '/vaultbit/v1/user/preferences',
				method: 'POST',
				data: { file_browser_block_view: newView },
			});
		} catch (err) {
			console.error('VaultBit: Failed to save block editor preferences', err);
		}
	};

	const currentFolder = () => history[history.length - 1];

	const fetchContents = async (parentId, isCurrent) => {
		setIsLoading(true);
		setError('');
		setFolders([]);
		setFiles([]);

		try {
			const foldersData = await apiFetch({
				path: `/vaultbit/v1/drive/folders?parent_id=${encodeURIComponent(parentId)}`,
			});
			if (!isCurrent()) return;
			setFolders(foldersData.folders || []);

			try {
				const contentsData = await apiFetch({
					path: `/vaultbit/v1/drive/contents?folder_id=${encodeURIComponent(parentId)}`,
				});
				if (!isCurrent()) return;
				const filesOnly = (contentsData.files || []).filter(
					item => item.mimeType !== 'application/vnd.google-apps.folder'
				);
				setFiles(filesOnly);
			} catch (err) {
				if (!isCurrent()) return;
				console.error('VaultBit: Failed to load folder contents', err);
				setError(__('Failed to load folder contents. Please try again.', 'vaultbit-for-google-drive'));
				setFiles([]);
			}
		} catch (err) {
			if (!isCurrent()) return;
			setError(__('Failed to load folders. Please try again.', 'vaultbit-for-google-drive'));
		} finally {
			if (isCurrent()) {
				setIsLoading(false);
			}
		}
	};

	const navigateTo = (folder) => {
		setHistory([...history, { id: folder.id, name: folder.name }]);
	};

	const navigateToCrumb = (index) => {
		setHistory(history.slice(0, index + 1));
	};

	/**
	 * Get an icon (color + path) for a file based on its mime type.
	 * Used as a fallback when no thumbnailLink is available.
	 *
	 * @param {string} mime
	 * @return {{ color: string, icon: JSX.Element }}
	 */
	const getFileIconInfo = (mime) => {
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
	};

	const isEmpty = !isLoading && !error && folders.length === 0 && files.length === 0;

	return (
		<div className="vaultbit-folder-browser">
			<div className="vaultbit-folder-browser__header">
				<div className="vaultbit-folder-browser__breadcrumb">
					{history.map((crumb, index) => (
						<span key={index} className="vaultbit-folder-browser__crumb">
							{index > 0 && <span className="vaultbit-folder-browser__crumb-sep">›</span>}
							{index === history.length - 1 ? (
								<span className="vaultbit-folder-browser__crumb-current">{crumb.name}</span>
							) : (
								<button onClick={() => navigateToCrumb(index)} className="vaultbit-folder-browser__crumb-btn">
									{crumb.name}
								</button>
							)}
						</span>
					))}
				</div>

				<div className="vaultbit-folder-browser__actions">
					<div className="vaultbit-folder-browser__view-toggle">
						<button onClick={() => saveViewPreference('grid')} className={`vaultbit-folder-browser__view-btn ${view === 'grid' ? 'is-active' : ''}`} title={__('Grid view', 'vaultbit-for-google-drive')}>
							<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
								<rect x="3" y="3" width="7" height="7" /><rect x="14" y="3" width="7" height="7" />
								<rect x="3" y="14" width="7" height="7" /><rect x="14" y="14" width="7" height="7" />
							</svg>
						</button>
						<button onClick={() => saveViewPreference('list')} className={`vaultbit-folder-browser__view-btn ${view === 'list' ? 'is-active' : ''}`} title={__('List view', 'vaultbit-for-google-drive')}>
							<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
								<line x1="8" y1="6" x2="21" y2="6" /><line x1="8" y1="12" x2="21" y2="12" />
								<line x1="8" y1="18" x2="21" y2="18" /><line x1="3" y1="6" x2="3.01" y2="6" />
								<line x1="3" y1="12" x2="3.01" y2="12" /><line x1="3" y1="18" x2="3.01" y2="18" />
							</svg>
						</button>
					</div>
					{onCancel && (
						<button onClick={onCancel} className="vaultbit-folder-browser__cancel-btn">{__('Cancel', 'vaultbit-for-google-drive')}</button>
					)}
				</div>
			</div>

			<div className="vaultbit-folder-browser__content">
				{isLoading && <div className="vaultbit-folder-browser__state"><span>{__('Loading...', 'vaultbit-for-google-drive')}</span></div>}
				{error && <div className="vaultbit-folder-browser__state is-error">{error}</div>}
				{isEmpty && (
					<div className="vaultbit-folder-browser__state">
						<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24">
							<path d="M10 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2h-8l-2-2z" fill="#9ca3af" />
							<rect x="2" y="8" width="20" height="12" rx="2" fill="#e5e7eb" />
						</svg>
						<span>{__('This folder is empty.', 'vaultbit-for-google-drive')}</span>
					</div>
				)}

				{!isLoading && !error && (folders.length > 0 || files.length > 0) && (
					<>
						{view === 'grid' ? (
							<div className="vaultbit-folder-browser__grid">
								{folders.map((folder) => (
									<div
										key={folder.id}
										className={`vaultbit-folder-browser__grid-item ${selected === folder.id ? 'is-selected' : ''}`}
										onClick={() => navigateTo(folder)}
									>
										<div className="vaultbit-folder-browser__icon-wrap">
											<svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" viewBox="0 0 24 24">
												<path d="M10 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2h-8l-2-2z" fill="#d97706" />
												<rect x="2" y="8" width="20" height="12" rx="2" fill="#fbbf24" />
											</svg>
											{selected === folder.id && <span className="vaultbit-folder-browser__check-badge">✓</span>}
										</div>
										<span className="vaultbit-folder-browser__item-name">{folder.name}</span>
									</div>
								))}
								{files.map((file) => {
									return (
										<div key={file.id} className="vaultbit-folder-browser__grid-item is-file">
											{file.mimeType && file.mimeType.indexOf('image/') === 0 && file.thumbnailLink ? (
												<img src={`${wpApiSettings.root}vaultbit/v1/drive/image?id=${encodeURIComponent(file.id)}&size=100&_wpnonce=${encodeURIComponent(wpApiSettings.nonce)}`} alt={file.name} style={{ width: '36px', height: '36px', objectFit: 'cover', borderRadius: '4px' }} />
											) : (
												<DriveFileIcon mimeType={file.mimeType} name={file.name} size={36} />
											)}
											<span className="vaultbit-folder-browser__item-name">{file.name}</span>
										</div>
									);
								})}
							</div>
						) : (
							<div className="vaultbit-folder-browser__list">
								{folders.map((folder) => (
									<div
										key={folder.id}
										className={`vaultbit-folder-browser__list-item ${selected === folder.id ? 'is-selected' : ''}`}
										onClick={() => navigateTo(folder)}
									>
										<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24">
											<path d="M10 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2h-8l-2-2z" fill="#d97706" />
											<rect x="2" y="8" width="20" height="12" rx="2" fill="#fbbf24" />
										</svg>
										<span className="vaultbit-folder-browser__item-name">{folder.name}</span>
										{selected === folder.id && <span className="vaultbit-folder-browser__item-check">{__('✓ Selected', 'vaultbit-for-google-drive')}</span>}
									</div>
								))}
								{files.map((file) => {
									return (
										<div key={file.id} className="vaultbit-folder-browser__list-item is-file">
											{file.mimeType && file.mimeType.indexOf('image/') === 0 && file.thumbnailLink ? (
												<img src={`${wpApiSettings.root}vaultbit/v1/drive/image?id=${encodeURIComponent(file.id)}&size=100&_wpnonce=${encodeURIComponent(wpApiSettings.nonce)}`} alt={file.name} style={{ width: '18px', height: '18px', objectFit: 'cover', borderRadius: '2px' }} />
											) : (
												<DriveFileIcon mimeType={file.mimeType} name={file.name} size={18} />
											)}
											<span className="vaultbit-folder-browser__item-name">{file.name}</span>
										</div>
									);
								})}
							</div>
						)}
					</>
				)}
			</div>

			<div className="vaultbit-folder-browser__footer">
				<span>{__('Choose this folder as the File Browser root.', 'vaultbit-for-google-drive')}</span>
				<button
					type="button"
					className="vaultbit-folder-browser__select-btn"
					disabled={currentFolder().id === 'root'}
					onClick={() => onSelect(currentFolder())}
				>
					{__('Use this folder', 'vaultbit-for-google-drive')}
				</button>
			</div>
		</div>
	);
};

export default FolderBrowser;
