/**
 * VaultBit Gallery Block — Folder Browser Component
 *
 * Click to navigate into folder and select it.
 * Uses @wordpress/api-fetch instead of vaultbitAdminData for REST API calls.
 *
 * @param {Function}      onSelect  Called with { id, name } when a folder is selected.
 * @param {Function|null} onCancel  Called when user cancels.
 * @param {string}        selected  Currently selected folder ID.
 */

import { useState, useEffect } from '@wordpress/element';
import apiFetch from '@wordpress/api-fetch';
import { __ } from '@wordpress/i18n';

const FolderBrowser = ({ onSelect, onCancel, selected }) => {
	const [folders, setFolders] = useState([]);
	const [images, setImages] = useState([]);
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
			if (data.gallery_block_view) {
				setView(data.gallery_block_view);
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
				data: { gallery_block_view: newView },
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
		setImages([]);

		try {
			const foldersData = await apiFetch({
				path: `/vaultbit/v1/drive/folders?parent_id=${encodeURIComponent(parentId)}`,
			});
			if (!isCurrent()) return;
			setFolders(foldersData.folders || []);

			try {
				const imagesData = await apiFetch({
					path: `/vaultbit/v1/drive/images?folder_id=${encodeURIComponent(parentId)}`,
				});
				if (!isCurrent()) return;
				setImages(imagesData.images || []);
			} catch (err) {
				if (!isCurrent()) return;
				console.error('VaultBit: Failed to load folder images', err);
				setError(__('Failed to load folder images. Please try again.', 'vaultbit-for-google-drive'));
				setImages([]);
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

	/**
	 * Navigate into folder and notify parent of selection.
	 */
	const navigateTo = (folder) => {
		setHistory([...history, { id: folder.id, name: folder.name }]);
	};

	const navigateToCrumb = (index) => {
		setHistory(history.slice(0, index + 1));
	};

	const isEmpty = !isLoading && !error && folders.length === 0 && images.length === 0;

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

				{!isLoading && !error && (folders.length > 0 || images.length > 0) && (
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
								{images.map((image) => (
									<div key={image.id} className="vaultbit-folder-browser__grid-item is-file">
										{image.thumbnailLink ? (
											<img src={`${wpApiSettings.root}vaultbit/v1/drive/image?id=${encodeURIComponent(image.id)}&size=100&folder_id=${encodeURIComponent(currentFolder().id)}&_wpnonce=${encodeURIComponent(wpApiSettings.nonce)}`} alt={image.name} style={{ width: '36px', height: '36px', objectFit: 'cover', borderRadius: '4px' }} />
										) : (
											<svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#6b7280" strokeWidth="2">
												<rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="8.5" cy="8.5" r="1.5" /><polyline points="21 15 16 10 5 21" />
											</svg>
										)}
										<span className="vaultbit-folder-browser__item-name">{image.name}</span>
									</div>
								))}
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
								{images.map((image) => (
									<div key={image.id} className="vaultbit-folder-browser__list-item is-file">
										{image.thumbnailLink ? (
											<img src={`${wpApiSettings.root}vaultbit/v1/drive/image?id=${encodeURIComponent(image.id)}&size=100&folder_id=${encodeURIComponent(currentFolder().id)}&_wpnonce=${encodeURIComponent(wpApiSettings.nonce)}`} alt={image.name} style={{ width: '18px', height: '18px', objectFit: 'cover', borderRadius: '2px' }} />
										) : (
											<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#6b7280" strokeWidth="2">
												<rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="8.5" cy="8.5" r="1.5" /><polyline points="21 15 16 10 5 21" />
											</svg>
										)}
										<span className="vaultbit-folder-browser__item-name">{image.name}</span>
									</div>
								))}
							</div>
						)}
					</>
				)}
			</div>

			<div className="vaultbit-folder-browser__footer">
				<span>{__('Select a folder to use it across Gallery blocks and shortcodes.', 'vaultbit-for-google-drive')}</span>
				<button
					type="button"
					className="vaultbit-folder-browser__select-btn"
					onClick={() => onSelect(currentFolder())}
				>
					{__('Use this folder', 'vaultbit-for-google-drive')}
				</button>
			</div>
		</div>
	);
};

export default FolderBrowser;
