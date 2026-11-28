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

const FolderBrowser = ({ onSelect, selected, showFiles = false, showImages = false }) => {
	const [folders, setFolders] = useState([]);
	const [files, setFiles] = useState([]);
	const [isLoading, setIsLoading] = useState(true);
	const [error, setError] = useState('');
	const [history, setHistory] = useState([{ id: 'root', name: 'My Drive' }]);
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
				setFolders(data.folders || []);
				setFiles(data.files || []);
			} else if (showImages) {
				// Fetch folders and images in parallel
				const [foldersRes, imagesRes] = await Promise.all([
					fetch(
						vaultbitAdminData.restUrl + 'drive/folders?parent_id=' + encodeURIComponent(parentId),
						{ headers: { 'X-WP-Nonce': vaultbitAdminData.nonce } }
					).then(r => r.json()),
					fetch(
						vaultbitAdminData.restUrl + 'drive/images?folder_id=' + encodeURIComponent(parentId),
						{ headers: { 'X-WP-Nonce': vaultbitAdminData.nonce } }
					).then(r => r.json()),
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
				setFolders(data.folders || []);
				setFiles([]);
			}
		} catch (err) {
			setError('Failed to load folders. Please try again.');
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
		<div className="drv-border drv-border-gray-200 drv-rounded-lg drv-overflow-hidden">

			{ /* Breadcrumb + View Toggle */}
			<div className="drv-flex drv-items-center drv-gap-1 drv-px-4 drv-py-2 drv-bg-gray-50 drv-border-b drv-border-gray-200 drv-flex-wrap">
				{history.map((crumb, index) => (
					<span key={index} className="drv-flex drv-items-center drv-gap-1">
						{index > 0 && (
							<span className="drv-text-gray-400 drv-text-sm">›</span>
						)}
						{index === history.length - 1 ? (
							<span className="drv-text-sm drv-font-medium drv-text-gray-700">
								{crumb.name}
							</span>
						) : (
							<button
								onClick={() => navigateToCrumb(index)}
								className="drv-text-sm drv-text-blue-600 hover:drv-underline drv-bg-transparent drv-border-0 drv-cursor-pointer drv-p-0"
							>
								{crumb.name}
							</button>
						)}
					</span>
				))}

				{ /* View toggle */}
				<div className="drv-ml-auto drv-flex drv-gap-1">
					<button
						onClick={() => saveViewPreference('grid')}
						className={`drv-w-7 drv-h-7 drv-flex drv-items-center drv-justify-center drv-rounded drv-border-0 drv-cursor-pointer ${view === 'grid' ? 'drv-bg-blue-600 drv-text-white' : 'drv-bg-white drv-text-gray-400 drv-border drv-border-gray-200'}`}
						title="Grid view"
					>
						<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
							<rect x="3" y="3" width="7" height="7" /><rect x="14" y="3" width="7" height="7" />
							<rect x="3" y="14" width="7" height="7" /><rect x="14" y="14" width="7" height="7" />
						</svg>
					</button>
					<button
						onClick={() => saveViewPreference('list')}
						className={`drv-w-7 drv-h-7 drv-flex drv-items-center drv-justify-center drv-rounded drv-border-0 drv-cursor-pointer ${view === 'list' ? 'drv-bg-blue-600 drv-text-white' : 'drv-bg-white drv-text-gray-400 drv-border drv-border-gray-200'}`}
						title="List view"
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
			<div className="drv-min-h-48 drv-max-h-72 drv-overflow-y-auto drv-p-3">

				{isLoading && (
					<div className="drv-flex drv-items-center drv-justify-center drv-py-10">
						<span className="drv-text-gray-400 drv-text-sm">Loading...</span>
					</div>
				)}

				{error && (
					<div className="drv-text-red-500 drv-text-sm drv-py-4 drv-text-center">{error}</div>
				)}

				{isEmpty && (
					<div className="drv-flex drv-flex-col drv-items-center drv-justify-center drv-py-10 drv-gap-2">
						<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24">
							<path d="M10 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2h-8l-2-2z" fill="#9ca3af" />
							<rect x="2" y="8" width="20" height="12" rx="2" fill="#e5e7eb" />
						</svg>
						<span className="drv-text-gray-400 drv-text-sm">This folder has no sub-folders.</span>
						<span className="drv-text-gray-400 drv-text-xs">You can select this folder using the button above.</span>
					</div>
				)}

				{!isLoading && !error && (folders.length > 0 || files.length > 0) && (
					<>
						{view === 'grid' ? (
							<div className="drv-grid drv-gap-2" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(100px, 1fr))' }}>
								{folders.map((folder) => (
									<div
										key={folder.id}
										className={`drv-flex drv-flex-col drv-items-center drv-gap-1 drv-p-2 drv-rounded-lg drv-cursor-pointer drv-border drv-transition-all ${selected === folder.id ? 'drv-border-blue-500 drv-bg-blue-50' : 'drv-border-transparent hover:drv-border-gray-200 hover:drv-bg-gray-50'}`}
										onClick={() => onSelect({ id: folder.id, name: folder.name })}
										onDoubleClick={() => navigateTo(folder)}
									>
										<div className="drv-relative">
											<svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" viewBox="0 0 24 24">
												<path d="M10 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2h-8l-2-2z" fill="#d97706" />
												<rect x="2" y="8" width="20" height="12" rx="2" fill="#fbbf24" />
											</svg>
											{selected === folder.id && (
												<span className="drv-absolute drv-top-0 drv-right-0 drv-w-4 drv-h-4 drv-bg-blue-600 drv-text-white drv-rounded-full drv-flex drv-items-center drv-justify-center drv-text-xs drv-leading-none">✓</span>
											)}
										</div>
										<span className="drv-text-xs drv-text-gray-600 drv-text-center drv-break-words drv-leading-tight drv-line-clamp-2 drv-w-full drv-min-w-0">
											{folder.name}
										</span>
									</div>
								))}
								{files.map((file) => {
									const iconInfo = getFileIconInfo(file.mimeType);
									return (
										<div
											key={file.id}
											className="drv-flex drv-flex-col drv-items-center drv-gap-1 drv-p-2 drv-rounded-lg drv-border drv-border-transparent drv-opacity-70"
										>
											{file.thumbnailLink ? (
												<img
													src={file.thumbnailLink}
													alt={file.name}
													style={{ width: '36px', height: '36px', objectFit: 'cover', borderRadius: '4px' }}
													referrerPolicy="no-referrer"
												/>
											) : (
												<svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" viewBox="0 0 24 24" fill="none" stroke={iconInfo.color} strokeWidth="2">
													{iconInfo.icon}
												</svg>
											)}
											<span className="drv-text-xs drv-text-gray-600 drv-text-center drv-break-words drv-leading-tight drv-line-clamp-2 drv-w-full drv-min-w-0">
												{file.name}
											</span>
										</div>
									);
								})}
							</div>
						) : (
							<div className="drv-flex drv-flex-col drv-gap-0.5">
								{folders.map((folder) => (
									<div
										key={folder.id}
										className={`drv-flex drv-items-center drv-justify-between drv-px-3 drv-py-2 drv-rounded drv-cursor-pointer drv-transition-all ${selected === folder.id ? 'drv-bg-blue-50' : 'hover:drv-bg-gray-50'}`}
										onClick={() => onSelect({ id: folder.id, name: folder.name })}
										onDoubleClick={() => navigateTo(folder)}
									>
										<div className="drv-flex drv-items-center drv-gap-2 drv-flex-1 drv-min-w-0">
											<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24">
												<path d="M10 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2h-8l-2-2z" fill="#d97706" />
												<rect x="2" y="8" width="20" height="12" rx="2" fill="#fbbf24" />
											</svg>
											<span className="drv-text-sm drv-text-gray-700 drv-truncate">{folder.name}</span>
										</div>
										{selected === folder.id && (
											<span className="drv-text-xs drv-text-blue-600 drv-ml-2 drv-shrink-0">✓ Selected</span>
										)}
									</div>
								))}
								{files.map((file) => {
									const iconInfo = getFileIconInfo(file.mimeType);
									return (
										<div
											key={file.id}
											className="drv-flex drv-items-center drv-px-3 drv-py-2 drv-rounded drv-opacity-70"
										>
											<div className="drv-flex drv-items-center drv-gap-2 drv-flex-1 drv-min-w-0">
												{file.thumbnailLink ? (
													<img
														src={file.thumbnailLink}
														alt={file.name}
														style={{ width: '18px', height: '18px', objectFit: 'cover', borderRadius: '2px' }}
														referrerPolicy="no-referrer"
													/>
												) : (
													<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={iconInfo.color} strokeWidth="2">
														{iconInfo.icon}
													</svg>
												)}
												<span className="drv-text-sm drv-text-gray-500 drv-truncate">{file.name}</span>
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
			<div className="drv-px-4 drv-py-2 drv-bg-gray-50 drv-border-t drv-border-gray-200">
				<span className="drv-text-xs drv-text-gray-400">
					Single click to select • Double click to open
				</span>
			</div>
		</div>
	);
};

export default FolderBrowser;
