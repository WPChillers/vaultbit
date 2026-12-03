/**
 * VaultBit File Browser Page
 *
 * Allows the user to select a Google Drive folder for the file browser
 * using the folder browser component.
 */
import { useState, useEffect } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import FolderBrowser from '../components/FolderBrowser';

const FileBrowser = () => {
	const [selectedFolder, setSelectedFolder] = useState({ id: '', name: '' });
	const [savedFolder, setSavedFolder] = useState({ id: '', name: '' });
	const [isLoading, setIsLoading] = useState(true);
	const [isSaving, setIsSaving] = useState(false);
	const [copied, setCopied] = useState(false);
	const [error, setError] = useState('');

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

			if (!response.ok) {
				throw new Error(__('Unable to load file browser settings.', 'vaultbit-for-google-drive'));
			}

			const data = await response.json();

			if (data.folder_id) {
				setSelectedFolder({ id: data.folder_id, name: data.folder_name || '' });
				setSavedFolder({ id: data.folder_id, name: data.folder_name || '' });
			}
		} catch (error) {
			console.error('VaultBit: Failed to load browser settings', error);
			setError(error.message || __('Unable to load file browser settings.', 'vaultbit-for-google-drive'));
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
		setError('');

		try {
			const response = await fetch(vaultbitAdminData.restUrl + 'browser/settings', {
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

			const data = await response.json();
			if (!response.ok || !data.saved) {
				throw new Error(data.message || __('Unable to save file browser settings.', 'vaultbit-for-google-drive'));
			}

			setSavedFolder(selectedFolder);
		} catch (error) {
			console.error('VaultBit: Failed to save browser settings', error);
			setError(error.message || __('Unable to save file browser settings.', 'vaultbit-for-google-drive'));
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
			<div className="vb-flex vb-items-center vb-justify-center vb-py-20">
				<div className="vb-text-gray-400 vb-text-sm">{__('Loading...', 'vaultbit-for-google-drive')}</div>
			</div>
		);
	}

	return (
		<div className="vb-max-w-4xl vb-mx-auto vb-px-6">

			{ /* Folder Browser */}
			<div className="vb-bg-white vb-rounded-lg vb-border vb-border-gray-200 vb-p-8 vb-mb-6">
				<h2 className="vb-text-lg vb-font-semibold vb-text-gray-800 vb-mt-0 vb-mb-2">
					{__('File Browser Settings', 'vaultbit-for-google-drive')}
				</h2>
				<p className="vb-text-gray-500 vb-text-sm vb-mb-4">
					{__('Browse and select a Google Drive folder to display as a file browser.', 'vaultbit-for-google-drive')}
				</p>
				{error && <div className="vb-text-red-600 vb-text-sm vb-mb-4" role="alert">{error}</div>}

				{selectedFolder.id && (
					<div className="vb-flex vb-items-center vb-gap-2 vb-mb-4 vb-px-3 vb-py-2 vb-bg-blue-50 vb-rounded vb-border vb-border-blue-200">
						<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24">
							<path d="M10 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2h-8l-2-2z" fill="#2563eb" />
							<rect x="2" y="8" width="20" height="12" rx="2" fill="#60a5fa" />
						</svg>
						<span className="vb-text-sm vb-text-blue-700 vb-font-medium">
							{selectedFolder.name || selectedFolder.id}
						</span>
					</div>
				)}

				<FolderBrowser
					onSelect={setSelectedFolder}
					selected={selectedFolder.id}
					showFiles={true}
				/>

				<div className="vb-flex vb-items-center vb-gap-3 vb-mt-4">
					<button
						onClick={handleSave}
						disabled={!selectedFolder.id || isSaving}
						className="vb-bg-blue-600 vb-text-white vb-border-0 vb-rounded vb-px-6 vb-py-2 vb-text-sm vb-cursor-pointer hover:vb-bg-blue-700 disabled:vb-opacity-50 disabled:vb-cursor-not-allowed"
					>
						{isSaving ? __('Saving...', 'vaultbit-for-google-drive') : __('Save Settings', 'vaultbit-for-google-drive')}
					</button>
				</div>
			</div>

			{ /* Shortcode */}
			{savedFolder.id && (
				<div className="vb-bg-white vb-rounded-lg vb-border vb-border-gray-200 vb-p-8">
					<h2 className="vb-text-lg vb-font-semibold vb-text-gray-800 vb-mt-0 vb-mb-2">
						{__('Use File Browser', 'vaultbit-for-google-drive')}
					</h2>
					<p className="vb-text-gray-500 vb-text-sm vb-mb-4">
						{__('Copy this shortcode and paste it into any page or post.', 'vaultbit-for-google-drive')}
					</p>

					<div className="vb-flex vb-items-center vb-gap-3">
						<code className="vb-bg-gray-100 vb-text-gray-800 vb-rounded vb-px-4 vb-py-2 vb-text-sm vb-flex-1">
							{`[vaultbit_browser folder_id="${savedFolder.id}"]`}
						</code>

						<button
							onClick={handleCopy}
							className="vb-bg-gray-800 vb-text-white vb-border-0 vb-rounded vb-px-4 vb-py-2 vb-text-sm vb-cursor-pointer hover:vb-bg-gray-900 vb-whitespace-nowrap"
						>
							{copied ? __('✓ Copied!', 'vaultbit-for-google-drive') : __('Copy', 'vaultbit-for-google-drive')}
						</button>
					</div>
				</div>
			)}
		</div>
	);
};

export default FileBrowser;
