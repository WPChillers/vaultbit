/**
 * VaultBit File Browser Page
 *
 * Allows the user to select a Google Drive folder for the file browser
 * using the folder browser component.
 */
import { useState, useEffect } from '@wordpress/element';
import FolderBrowser from '../components/FolderBrowser';

const FileBrowser = () => {
	const [selectedFolder, setSelectedFolder] = useState({ id: '', name: '' });
	const [savedFolder, setSavedFolder] = useState({ id: '', name: '' });
	const [isLoading, setIsLoading] = useState(true);
	const [isSaving, setIsSaving] = useState(false);
	const [copied, setCopied] = useState(false);

	useEffect(() => {
		loadSavedSettings();
	}, []);

	/**
	 * Load saved file browser settings.
	 */
	const loadSavedSettings = async () => {
		try {
			const response = await fetch(vaultbitAdminData.restUrl + 'browser/settings', {
				headers: { 'X-WP-Nonce': vaultbitAdminData.nonce },
			});

			const data = await response.json();

			if (data.folder_id) {
				setSelectedFolder({ id: data.folder_id, name: data.folder_name || '' });
				setSavedFolder({ id: data.folder_id, name: data.folder_name || '' });
			}
		} catch (error) {
			console.error('VaultBit: Failed to load browser settings', error);
		} finally {
			setIsLoading(false);
		}
	};

	/**
	 * Save file browser settings.
	 */
	const handleSave = async () => {
		if (!selectedFolder.id) {
			return;
		}

		setIsSaving(true);

		try {
			await fetch(vaultbitAdminData.restUrl + 'browser/settings', {
				method: 'POST',
				headers: {
					'X-WP-Nonce': vaultbitAdminData.nonce,
					'Content-Type': 'application/json',
				},
				body: JSON.stringify({
					folder_id: selectedFolder.id,
					folder_name: selectedFolder.name,
				}),
			});

			setSavedFolder(selectedFolder);
		} catch (error) {
			console.error('VaultBit: Failed to save browser settings', error);
		} finally {
			setIsSaving(false);
		}
	};

	/**
	 * Copy shortcode to clipboard.
	 */
	const handleCopy = () => {
		const shortcode = `[vaultbit_browser folder_id="${savedFolder.id}"]`;
		navigator.clipboard.writeText(shortcode);
		setCopied(true);
		setTimeout(() => setCopied(false), 2000);
	};

	if (isLoading) {
		return (
			<div className="drv-flex drv-items-center drv-justify-center drv-py-20">
				<div className="drv-text-gray-400 drv-text-sm">Loading...</div>
			</div>
		);
	}

	return (
		<div className="drv-max-w-4xl drv-mx-auto drv-px-6">

			{ /* Folder Browser */}
			<div className="drv-bg-white drv-rounded-lg drv-border drv-border-gray-200 drv-p-8 drv-mb-6">
				<h2 className="drv-text-lg drv-font-semibold drv-text-gray-800 drv-mt-0 drv-mb-2">
					File Browser Settings
				</h2>
				<p className="drv-text-gray-500 drv-text-sm drv-mb-4">
					Browse and select a Google Drive folder to display as a file browser.
				</p>

				{selectedFolder.id && (
					<div className="drv-flex drv-items-center drv-gap-2 drv-mb-4 drv-px-3 drv-py-2 drv-bg-blue-50 drv-rounded drv-border drv-border-blue-200">
						<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24">
							<path d="M10 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2h-8l-2-2z" fill="#2563eb" />
							<rect x="2" y="8" width="20" height="12" rx="2" fill="#60a5fa" />
						</svg>
						<span className="drv-text-sm drv-text-blue-700 drv-font-medium">
							{selectedFolder.name || selectedFolder.id}
						</span>
					</div>
				)}

				<FolderBrowser
					onSelect={setSelectedFolder}
					selected={selectedFolder.id}
					showFiles={true}
				/>

				<div className="drv-flex drv-items-center drv-gap-3 drv-mt-4">
					<button
						onClick={handleSave}
						disabled={!selectedFolder.id || isSaving}
						className="drv-bg-blue-600 drv-text-white drv-border-0 drv-rounded drv-px-6 drv-py-2 drv-text-sm drv-cursor-pointer hover:drv-bg-blue-700 disabled:drv-opacity-50 disabled:drv-cursor-not-allowed"
					>
						{isSaving ? 'Saving...' : 'Save Settings'}
					</button>
				</div>
			</div>

			{ /* Shortcode */}
			{savedFolder.id && (
				<div className="drv-bg-white drv-rounded-lg drv-border drv-border-gray-200 drv-p-8">
					<h2 className="drv-text-lg drv-font-semibold drv-text-gray-800 drv-mt-0 drv-mb-2">
						Use File Browser
					</h2>
					<p className="drv-text-gray-500 drv-text-sm drv-mb-4">
						Copy this shortcode and paste it into any page or post.
					</p>

					<div className="drv-flex drv-items-center drv-gap-3">
						<code className="drv-bg-gray-100 drv-text-gray-800 drv-rounded drv-px-4 drv-py-2 drv-text-sm drv-flex-1">
							{`[vaultbit_browser folder_id="${savedFolder.id}"]`}
						</code>

						<button
							onClick={handleCopy}
							className="drv-bg-gray-800 drv-text-white drv-border-0 drv-rounded drv-px-4 drv-py-2 drv-text-sm drv-cursor-pointer hover:drv-bg-gray-900 drv-whitespace-nowrap"
						>
							{copied ? '✓ Copied!' : 'Copy'}
						</button>
					</div>
				</div>
			)}
		</div>
	);
};

export default FileBrowser;
