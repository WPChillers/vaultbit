/**
 * VaultBit Folder Browser Component
 *
 * A reusable folder browser component for the admin UI.
 * Allows users to browse Google Drive folders and files visually.
 * Folders are selectable — single click to select, double click to navigate.
 * Files are shown as non-selectable items.
 * View preference saved to WordPress user meta.
 *
 * @param {Function} onSelect     Called with { id, name } when a folder is selected.
 * @param {string}   selected     Currently selected folder ID.
 * @param {boolean}  showFiles    Whether to show files alongside folders. Default false.
 * @param {boolean}  showImages   Whether to show images alongside folders. Default false.
 */
import { useState, useEffect } from '@wordpress/element';
import { __ } from '@wordpress/i18n';

const FolderBrowser = ({ onSelect, selected, showFiles = false, showImages = false }) => {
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
		fetchContents(currentFolder().id);
	}, [history]);

	/**
	 * Load user preferences from WordPress user meta.
	 */
	const loadUserPreferences = async () => {
		try {
			const response = await fetch(vaultbitAdminData.restUrl + 'user/preferences', {
				headers: { 'X-WP-Nonce': vaultbitAdminData.nonce },
			});
			const data = await response.json();
			const key = showImages ? 'gallery_view' : showFiles ? 'file_browser_view' : 'folder_browser_view';
			if (data[key]) {
				setView(data[key]);
			}
		} catch (err) {
			console.error('VaultBit: Failed to load user preferences', err);
		}
	};

	/**
	 * Save view preference to WordPress user meta.
	 *
	 * @param {string} newView
	 */
	const saveViewPreference = async (newView) => {
		setView(newView);
		const key = showImages ? 'gallery_view' : showFiles ? 'file_browser_view' : 'folder_browser_view';
		try {
			await fetch(vaultbitAdminData.restUrl + 'user/preferences', {
				method: 'POST',
				headers: {
					'X-WP-Nonce': vaultbitAdminData.nonce,
					'Content-Type': 'application/json',
				},
				body: JSON.stringify({ [key]: newView }),
			});
		} catch (err) {
			console.error('VaultBit: Failed to save user preferences', err);
		}
	};
	/**
	 * Get the current folder from history.
	 *
	 * @return {{ id: string, name: string }}
	 */
	const currentFolder = () => history[history.length - 1];

	/**
	 * Fetch folders and optionally files/images from Google Drive.
	 *
	 * @param {string} parentId
	 */
	const fetchContents = async (parentId) => {
		setIsLoading(true);
		setError('');

		try {
			if (showFiles) {
				// Fetch both folders and files
				const response = await fetch(
					vaultbitAdminData.restUrl + 'drive/contents?folder_id=' + encodeURIComponent(parentId),
					{ headers: { 'X-WP-Nonce': vaultbitAdminData.nonce } }
				);
				const data = await response.json();
				if (!response.ok) {
					throw new Error(data.message || __('Failed to load folders. Please try again.', 'vaultbit-for-google-drive'));
				}
				setFolders(data.folders || []);
				setFiles(data.files || []);
			} else if (showImages) {
				// Fetch folders and images in parallel
				const [foldersRes, imagesRes] = await Promise.all([
					fetch(
						vaultbitAdminData.restUrl + 'drive/folders?parent_id=' + encodeURIComponent(parentId),
						{ headers: { 'X-WP-Nonce': vaultbitAdminData.nonce } }
					).then(async (response) => {
						const data = await response.json();
						if (!response.ok) {
							throw new Error(data.message || __('Failed to load folders. Please try again.', 'vaultbit-for-google-drive'));
						}
						return data;
					}),
					fetch(
						vaultbitAdminData.restUrl + 'drive/images?folder_id=' + encodeURIComponent(parentId),
						{ headers: { 'X-WP-Nonce': vaultbitAdminData.nonce } }
					).then(async (response) => {
						const data = await response.json();
						if (!response.ok) {
							throw new Error(data.message || __('Failed to load folder images. Please try again.', 'vaultbit-for-google-drive'));
						}
						return data;
					}),
				]);
				setFolders(foldersRes.folders || []);
				setFiles(imagesRes.images || []);
			} else {
				// Fetch folders only
				const response = await fetch(
					vaultbitAdminData.restUrl + 'drive/folders?parent_id=' + encodeURIComponent(parentId),
					{ headers: { 'X-WP-Nonce': vaultbitAdminData.nonce } }
				);
				const data = await response.json();
				if (!response.ok) {
					throw new Error(data.message || __('Failed to load folders. Please try again.', 'vaultbit-for-google-drive'));
				}
				setFolders(data.folders || []);
				setFiles([]);
			}
		} catch (err) {
			setError(__('Failed to load folders. Please try again.', 'vaultbit-for-google-drive'));
		} finally {
			setIsLoading(false);
		}
	};

	/**
	 * Navigate into a folder.
	 *
	 * @param {{ id: string, name: string }} folder
	 */
	const navigateTo = (folder) => {
		setHistory([...history, { id: folder.id, name: folder.name }]);
	};

	/**
	 * Navigate to a specific breadcrumb level.
	 *
	 * @param {number} index
	 */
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
		<div className="vb-border vb-border-gray-200 vb-rounded-lg vb-overflow-hidden">

			{ /* Breadcrumb + View Toggle */}
			<div className="vb-flex vb-items-center vb-gap-1 vb-px-4 vb-py-2 vb-bg-gray-50 vb-border-b vb-border-gray-200 vb-flex-wrap">
				{history.map((crumb, index) => (
					<span key={index} className="vb-flex vb-items-center vb-gap-1">
						{index > 0 && (
							<span className="vb-text-gray-400 vb-text-sm">›</span>
						)}
						{index === history.length - 1 ? (
							<span className="vb-text-sm vb-font-medium vb-text-gray-700">
								{crumb.name}
							</span>
						) : (
							<button
								onClick={() => navigateToCrumb(index)}
								className="vb-text-sm vb-text-blue-600 hover:vb-underline vb-bg-transparent vb-border-0 vb-cursor-pointer vb-p-0"
							>
								{crumb.name}
							</button>
						)}
					</span>
				))}

				{ /* View toggle */}
				<div className="vb-ml-auto vb-flex vb-gap-1">
					<button
						onClick={() => saveViewPreference('grid')}
						className={`vb-w-7 vb-h-7 vb-flex vb-items-center vb-justify-center vb-rounded vb-border-0 vb-cursor-pointer ${view === 'grid' ? 'vb-bg-blue-600 vb-text-white' : 'vb-bg-white vb-text-gray-400 vb-border vb-border-gray-200'}`}
						title={__('Grid view', 'vaultbit-for-google-drive')}
					>
						<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
							<rect x="3" y="3" width="7" height="7" /><rect x="14" y="3" width="7" height="7" />
							<rect x="3" y="14" width="7" height="7" /><rect x="14" y="14" width="7" height="7" />
						</svg>
					</button>
					<button
						onClick={() => saveViewPreference('list')}
						className={`vb-w-7 vb-h-7 vb-flex vb-items-center vb-justify-center vb-rounded vb-border-0 vb-cursor-pointer ${view === 'list' ? 'vb-bg-blue-600 vb-text-white' : 'vb-bg-white vb-text-gray-400 vb-border vb-border-gray-200'}`}
						title={__('List view', 'vaultbit-for-google-drive')}
					>
						<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
							<line x1="8" y1="6" x2="21" y2="6" /><line x1="8" y1="12" x2="21" y2="12" />
							<line x1="8" y1="18" x2="21" y2="18" /><line x1="3" y1="6" x2="3.01" y2="6" />
							<line x1="3" y1="12" x2="3.01" y2="12" /><line x1="3" y1="18" x2="3.01" y2="18" />
						</svg>
					</button>
				</div>
			</div>

			{ /* Content */}
			<div className="vb-min-h-48 vb-max-h-72 vb-overflow-y-auto vb-p-3">

				{isLoading && (
					<div className="vb-flex vb-items-center vb-justify-center vb-py-10">
						<span className="vb-text-gray-400 vb-text-sm">{__('Loading...', 'vaultbit-for-google-drive')}</span>
					</div>
				)}

				{error && (
					<div className="vb-text-red-500 vb-text-sm vb-py-4 vb-text-center">{error}</div>
				)}

				{isEmpty && (
					<div className="vb-flex vb-flex-col vb-items-center vb-justify-center vb-py-10 vb-gap-2">
						<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24">
							<path d="M10 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2h-8l-2-2z" fill="#9ca3af" />
							<rect x="2" y="8" width="20" height="12" rx="2" fill="#e5e7eb" />
						</svg>
						<span className="vb-text-gray-400 vb-text-sm">{__('This folder has no sub-folders.', 'vaultbit-for-google-drive')}</span>
						<span className="vb-text-gray-400 vb-text-xs">{__('You can select this folder using the button above.', 'vaultbit-for-google-drive')}</span>
					</div>
				)}

				{!isLoading && !error && (folders.length > 0 || files.length > 0) && (
					<>
						{view === 'grid' ? (
							<div className="vb-grid vb-gap-2" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(100px, 1fr))' }}>
								{folders.map((folder) => (
									<div
										key={folder.id}
										className={`vb-flex vb-flex-col vb-items-center vb-gap-1 vb-p-2 vb-rounded-lg vb-cursor-pointer vb-border vb-transition-all ${selected === folder.id ? 'vb-border-blue-500 vb-bg-blue-50' : 'vb-border-transparent hover:vb-border-gray-200 hover:vb-bg-gray-50'}`}
										onClick={() => onSelect({ id: folder.id, name: folder.name })}
										onDoubleClick={() => navigateTo(folder)}
									>
										<div className="vb-relative">
											<svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" viewBox="0 0 24 24">
												<path d="M10 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2h-8l-2-2z" fill="#d97706" />
												<rect x="2" y="8" width="20" height="12" rx="2" fill="#fbbf24" />
											</svg>
											{selected === folder.id && (
												<span className="vb-absolute vb-top-0 vb-right-0 vb-w-4 vb-h-4 vb-bg-blue-600 vb-text-white vb-rounded-full vb-flex vb-items-center vb-justify-center vb-text-xs vb-leading-none">✓</span>
											)}
										</div>
										<span className="vb-text-xs vb-text-gray-600 vb-text-center vb-break-words vb-leading-tight vb-line-clamp-2 vb-w-full vb-min-w-0">
											{folder.name}
										</span>
									</div>
								))}
								{files.map((file) => {
									const iconInfo = getFileIconInfo(file.mimeType);
									return (
										<div
											key={file.id}
											className="vb-flex vb-flex-col vb-items-center vb-gap-1 vb-p-2 vb-rounded-lg vb-border vb-border-transparent vb-opacity-70"
										>
											{file.thumbnailLink ? (
												<img
													src={`${vaultbitAdminData.restUrl}drive/image?id=${encodeURIComponent(file.id)}&size=100&_wpnonce=${encodeURIComponent(vaultbitAdminData.nonce)}`}
													alt={file.name}
													style={{ width: '36px', height: '36px', objectFit: 'cover', borderRadius: '4px' }}
													referrerPolicy="no-referrer"
												/>
											) : (
												<svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" viewBox="0 0 24 24" fill="none" stroke={iconInfo.color} strokeWidth="2">
													{iconInfo.icon}
												</svg>
											)}
											<span className="vb-text-xs vb-text-gray-600 vb-text-center vb-break-words vb-leading-tight vb-line-clamp-2 vb-w-full vb-min-w-0">
												{file.name}
											</span>
										</div>
									);
								})}
							</div>
						) : (
							<div className="vb-flex vb-flex-col vb-gap-0.5">
								{folders.map((folder) => (
									<div
										key={folder.id}
										className={`vb-flex vb-items-center vb-justify-between vb-px-3 vb-py-2 vb-rounded vb-cursor-pointer vb-transition-all ${selected === folder.id ? 'vb-bg-blue-50' : 'hover:vb-bg-gray-50'}`}
										onClick={() => onSelect({ id: folder.id, name: folder.name })}
										onDoubleClick={() => navigateTo(folder)}
									>
										<div className="vb-flex vb-items-center vb-gap-2 vb-flex-1 vb-min-w-0">
											<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24">
												<path d="M10 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2h-8l-2-2z" fill="#d97706" />
												<rect x="2" y="8" width="20" height="12" rx="2" fill="#fbbf24" />
											</svg>
											<span className="vb-text-sm vb-text-gray-700 vb-truncate">{folder.name}</span>
										</div>
										{selected === folder.id && (
											<span className="vb-text-xs vb-text-blue-600 vb-ml-2 vb-shrink-0">{__('✓ Selected', 'vaultbit-for-google-drive')}</span>
										)}
									</div>
								))}
								{files.map((file) => {
									const iconInfo = getFileIconInfo(file.mimeType);
									return (
										<div
											key={file.id}
											className="vb-flex vb-items-center vb-px-3 vb-py-2 vb-rounded vb-opacity-70"
										>
											<div className="vb-flex vb-items-center vb-gap-2 vb-flex-1 vb-min-w-0">
												{file.thumbnailLink ? (
													<img
														src={`${vaultbitAdminData.restUrl}drive/image?id=${encodeURIComponent(file.id)}&size=100&_wpnonce=${encodeURIComponent(vaultbitAdminData.nonce)}`}
														alt={file.name}
														style={{ width: '18px', height: '18px', objectFit: 'cover', borderRadius: '2px' }}
														referrerPolicy="no-referrer"
													/>
												) : (
													<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={iconInfo.color} strokeWidth="2">
														{iconInfo.icon}
													</svg>
												)}
												<span className="vb-text-sm vb-text-gray-500 vb-truncate">{file.name}</span>
											</div>
										</div>
									);
								})}
							</div>
						)}
					</>
				)}
			</div>

			{ /* Helper text */}
			<div className="vb-px-4 vb-py-2 vb-bg-gray-50 vb-border-t vb-border-gray-200">
				<span className="vb-text-xs vb-text-gray-400">
					{__('Single click to select • Double click to open', 'vaultbit-for-google-drive')}
				</span>
			</div>
		</div>
	);
};

export default FolderBrowser;
