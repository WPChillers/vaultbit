/**
 * VaultBit Connect Page
 *
 * Step 1: User enters Client ID + Secret — shows Redirect URI to copy
 * Step 2: Credentials saved — Connect button appears
 * Step 3: Connected — user info + disconnect modal
 */
import { useState, useEffect } from '@wordpress/element';

// Disconnect confirmation modal
const DisconnectModal = ({ onDisconnectOnly, onFullReset, onCancel, isLoading }) => (
	<div className="drv-fixed drv-inset-0 drv-z-50 drv-flex drv-items-center drv-justify-center drv-p-4">

		{/* Backdrop */}
		<div
			className="drv-fixed drv-inset-0 drv-bg-black/50"
			onClick={onCancel}
		/>

		{/* Modal */}
		<div className="drv-relative drv-bg-white drv-rounded-xl drv-shadow-2xl drv-w-full drv-max-w-md drv-p-6 drv-z-10">

			{/* Header */}
			<div className="drv-flex drv-items-center drv-gap-3 drv-mb-2">
				<span className="drv-text-2xl">⚠️</span>
				<h3 className="drv-text-lg drv-font-semibold drv-text-gray-800 drv-m-0">
					Disconnect Google Drive?
				</h3>
			</div>
			<p className="drv-text-sm drv-text-gray-500 drv-mb-5">
				Choose how you want to disconnect:
			</p>

			{/* Option 1 — Disconnect Only */}
			<button
				onClick={onDisconnectOnly}
				disabled={isLoading}
				className="drv-w-full drv-text-left drv-p-4 drv-rounded-lg drv-border-2 drv-border-gray-200 hover:drv-border-gray-300 hover:drv-bg-gray-50 drv-cursor-pointer drv-bg-transparent drv-mb-3 drv-transition-all drv-block"
			>
				<div className="drv-flex drv-items-center drv-gap-2 drv-mb-1">
					<span className="drv-text-lg">🔌</span>
					<span className="drv-font-medium drv-text-gray-800 drv-text-sm">
						Disconnect Only
					</span>
				</div>
				<p className="drv-text-xs drv-text-gray-500 drv-m-0 drv-pl-7">
					Removes the connection but keeps your Client ID &amp; Secret saved.
					You can reconnect anytime with one click.
				</p>
			</button>

			{/* Option 2 — Full Reset */}
			<button
				onClick={onFullReset}
				disabled={isLoading}
				className="drv-w-full drv-text-left drv-p-4 drv-rounded-lg drv-border-2 drv-border-red-100 hover:drv-border-red-300 hover:drv-bg-red-50 drv-cursor-pointer drv-bg-transparent drv-mb-5 drv-transition-all drv-block"
			>
				<div className="drv-flex drv-items-center drv-gap-2 drv-mb-1">
					<span className="drv-text-lg">🗑️</span>
					<span className="drv-font-medium drv-text-red-600 drv-text-sm">
						Full Reset
					</span>
				</div>
				<p className="drv-text-xs drv-text-gray-500 drv-m-0 drv-pl-7">
					Removes everything — connection and your Google Cloud credentials.
					You'll need to enter your Client ID &amp; Secret again to reconnect.
				</p>
			</button>

			{/* Cancel */}
			<div className="drv-text-center">
				<button
					onClick={onCancel}
					disabled={isLoading}
					className="drv-text-sm drv-text-gray-400 hover:drv-text-gray-600 drv-bg-transparent drv-border-0 drv-cursor-pointer drv-transition-colors"
				>
					Cancel
				</button>
			</div>

		</div>
	</div>
);

const Connect = ({ displayMode, onDisplayModeChange }) => {
	const [isConnected, setIsConnected] = useState(false);
	const [hasCredentials, setHasCredentials] = useState(false);
	const [isLoading, setIsLoading] = useState(true);
	const [user, setUser] = useState(null);
	const [savingMode, setSavingMode] = useState(false);
	const [showModal, setShowModal] = useState(false);
	const [modalLoading, setModalLoading] = useState(false);

	// Credentials form state
	const [clientId, setClientId] = useState('');
	const [clientSecret, setClientSecret] = useState('');
	const [changingSecret, setChangingSecret] = useState(false);
	const [redirectUri, setRedirectUri] = useState('');
	const [savingCredentials, setSavingCredentials] = useState(false);
	const [credentialsSaved, setCredentialsSaved] = useState(false);
	const [copied, setCopied] = useState(false);
	const [authUrl, setAuthUrl] = useState('');

	useEffect(() => {
		initPage();
	}, []);

	/**
	 * Load connection status, credentials, and redirect URI on mount.
	 * Secret is never prefilled to prevent masked value from being saved back.
	 */
	const initPage = async () => {
		try {
			const [statusRes, uriRes] = await Promise.all([
				fetch(vaultbitAdminData.restUrl + 'auth/status', {
					headers: { 'X-WP-Nonce': vaultbitAdminData.nonce },
				}),
				fetch(vaultbitAdminData.restUrl + 'auth/redirect-uri', {
					headers: { 'X-WP-Nonce': vaultbitAdminData.nonce },
				}),
			]);

			const status = await statusRes.json();
			const uri = await uriRes.json();

			setIsConnected(status.connected);
			setHasCredentials(status.has_credentials);
			setUser(status.user || null);
			setRedirectUri(uri.redirect_uri || '');

			// Prefill client_id only — secret intentionally left empty
			if (status.has_credentials) {
				const credsRes = await fetch(vaultbitAdminData.restUrl + 'auth/credentials', {
					headers: { 'X-WP-Nonce': vaultbitAdminData.nonce },
				});
				const creds = await credsRes.json();
				setClientId(creds.client_id || '');
				setClientSecret(''); // Never prefill masked secret
			}
		} catch (error) {
			console.error('VaultBit: Failed to initialize connect page', error);
		} finally {
			setIsLoading(false);
		}
	};

	/**
	 * Copy redirect URI to clipboard.
	 */
	const handleCopyUri = () => {
		navigator.clipboard.writeText(redirectUri).then(() => {
			setCopied(true);
			setTimeout(() => setCopied(false), 2000);
		});
	};

	/**
	 * Prefetch auth URL on mouse enter so popup opens instantly on click.
	 */
	const handlePrefetchAuthUrl = async () => {
		if (authUrl) return;
		try {
			const response = await fetch(vaultbitAdminData.restUrl + 'auth/url?popup=1', {
				headers: { 'X-WP-Nonce': vaultbitAdminData.nonce },
			});
			const data = await response.json();
			if (data.url) setAuthUrl(data.url);
		} catch (error) {
			console.error('VaultBit: Failed to prefetch auth URL', error);
		}
	};

	/**
	 * Open Google OAuth in a popup window.
	 * URL is prefetched on hover so popup opens synchronously on click.
	 */
	const handleConnect = () => {
		if (!authUrl) return;

		const width = 500;
		const height = 620;
		const left = Math.round((window.screen.width / 2) - (width / 2));
		const top = Math.round((window.screen.height / 2) - (height / 2));

		const popup = window.open(
			authUrl,
			'vaultbit_oauth',
			`width=${width},height=${height},left=${left},top=${top},scrollbars=yes,resizable=yes`
		);

		if (!popup || popup.closed) {
			// Popup blocked — fallback to same tab
			window.location.href = authUrl;
			return;
		}

		setAuthUrl(''); // Reset so next connect gets fresh URL

		const messageHandler = (event) => {
			if (event.origin !== window.location.origin) return;

			if (event.data?.type === 'vaultbit_auth_success') {
				window.removeEventListener('message', messageHandler);
				clearInterval(popupCheckInterval);
				window.location.reload();
			}

			if (event.data?.type === 'vaultbit_auth_error') {
				window.removeEventListener('message', messageHandler);
				clearInterval(popupCheckInterval);
				console.error('VaultBit: Auth error', event.data.error);
			}
		};

		window.addEventListener('message', messageHandler);

		const popupCheckInterval = setInterval(() => {
			if (popup.closed) {
				clearInterval(popupCheckInterval);
				window.removeEventListener('message', messageHandler);
			}
		}, 500);
	};

	/**
	 * Save Client ID + Secret to DB.
	 * If secret is empty and credentials exist, only update client_id.
	 */
	const handleSaveCredentials = async () => {
		if (!clientId.trim()) return;

		const body = { client_id: clientId.trim() };

		if (clientSecret.trim()) {
			body.client_secret = clientSecret.trim();
		} else if (!hasCredentials) {
			return;
		}

		setSavingCredentials(true);

		try {
			const response = await fetch(vaultbitAdminData.restUrl + 'auth/credentials', {
				method: 'POST',
				headers: {
					'X-WP-Nonce': vaultbitAdminData.nonce,
					'Content-Type': 'application/json',
				},
				body: JSON.stringify(body),
			});

			const data = await response.json();

			if (data.saved) {
				setHasCredentials(true);
				setCredentialsSaved(true);
				setClientSecret('');
				setChangingSecret(false); // Exit change mode
				setTimeout(() => setCredentialsSaved(false), 3000);
			}
		} catch (error) {
			console.error('VaultBit: Failed to save credentials', error);
		} finally {
			setSavingCredentials(false);
		}
	};

	/**
	 * Disconnect only — keeps credentials, clears secret field.
	 */
	const handleDisconnectOnly = async () => {
		setModalLoading(true);

		try {
			await fetch(vaultbitAdminData.restUrl + 'auth/disconnect', {
				method: 'POST',
				headers: { 'X-WP-Nonce': vaultbitAdminData.nonce },
			});

			setIsConnected(false);
			setUser(null);
			setClientSecret('');
			setChangingSecret(false);
		} catch (error) {
			console.error('VaultBit: Failed to disconnect', error);
		} finally {
			setModalLoading(false);
			setShowModal(false);
		}
	};

	/**
	 * Full reset — removes tokens + credentials, clears all form state.
	 */
	const handleFullReset = async () => {
		setModalLoading(true);

		try {
			await fetch(vaultbitAdminData.restUrl + 'auth/reset', {
				method: 'POST',
				headers: { 'X-WP-Nonce': vaultbitAdminData.nonce },
			});

			setIsConnected(false);
			setHasCredentials(false);
			setUser(null);
			setClientId('');
			setClientSecret('');
			setChangingSecret(false);
		} catch (error) {
			console.error('VaultBit: Failed to reset', error);
		} finally {
			setModalLoading(false);
			setShowModal(false);
		}
	};

	/**
	 * Save display mode preference.
	 */
	const handleModeSelect = async (mode) => {
		setSavingMode(true);

		try {
			await fetch(vaultbitAdminData.restUrl + 'settings/display-mode', {
				method: 'POST',
				headers: {
					'X-WP-Nonce': vaultbitAdminData.nonce,
					'Content-Type': 'application/json',
				},
				body: JSON.stringify({ mode }),
			});

			onDisplayModeChange(mode);
		} catch (error) {
			console.error('VaultBit: Failed to save display mode', error);
		} finally {
			setSavingMode(false);
		}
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

			{/* Disconnect modal */}
			{showModal && (
				<DisconnectModal
					onDisconnectOnly={handleDisconnectOnly}
					onFullReset={handleFullReset}
					onCancel={() => setShowModal(false)}
					isLoading={modalLoading}
				/>
			)}

			{/* ── Connected state ── */}
			{isConnected ? (
				<div className="drv-bg-white drv-rounded-lg drv-border drv-border-gray-200 drv-p-8 drv-mb-6">

					{/* User info */}
					<div className="drv-flex drv-items-center drv-gap-4 drv-mb-6">
						<div className="drv-relative drv-w-12 drv-h-12 drv-shrink-0">
							<div className="drv-w-12 drv-h-12 drv-rounded-full drv-overflow-hidden drv-flex drv-items-center drv-justify-center drv-bg-gray-100">
								{user?.picture ? (
									<img
										src={user.picture}
										alt={user.name || user.email}
										className="drv-w-full drv-h-full drv-object-cover"
										referrerPolicy="no-referrer"
									/>
								) : (
									<span className="drv-text-2xl">✅</span>
								)}
							</div>
							<span
								className="drv-absolute drv-bottom-0 drv-right-0 drv-w-3.5 drv-h-3.5 drv-bg-green-500 drv-border-2 drv-border-white drv-rounded-full"
								title="Connected"
							></span>
						</div>
						<div>
							<h2 className="drv-text-lg drv-font-semibold drv-text-gray-800 drv-m-0">
								{user?.name || 'Google Drive'}
							</h2>
							<p className="drv-text-sm drv-text-green-600 drv-m-0">
								{user?.email || 'Connected'}
							</p>
						</div>
					</div>

					<p className="drv-text-gray-600 drv-text-sm drv-mb-6">
						Your Google Drive is connected. You can now display your files and folders on your WordPress site.
					</p>

					<button
						onClick={() => setShowModal(true)}
						className="drv-bg-red-50 drv-text-red-600 drv-border drv-border-red-200 drv-rounded drv-px-4 drv-py-2 drv-text-sm drv-cursor-pointer hover:drv-bg-red-100"
					>
						Disconnect Google Drive
					</button>
				</div>

			) : (
				/* ── Not connected state ── */
				<div className="drv-bg-white drv-rounded-lg drv-border drv-border-gray-200 drv-p-8 drv-mb-6">

					<div className="drv-flex drv-items-center drv-gap-3 drv-mb-2">
						<span className="drv-text-2xl">📁</span>
						<h2 className="drv-text-lg drv-font-semibold drv-text-gray-800 drv-m-0">
							Connect Google Drive
						</h2>
					</div>
					<p className="drv-text-sm drv-text-gray-500 drv-mb-8">
						Enter your Google Cloud credentials to get started.
					</p>

					{/* Step 1 — Redirect URI */}
					<div className="drv-mb-6">
						<div className="drv-flex drv-items-center drv-gap-2 drv-mb-1">
							<span className="drv-w-5 drv-h-5 drv-rounded-full drv-bg-blue-600 drv-text-white drv-text-xs drv-flex drv-items-center drv-justify-center drv-font-medium drv-shrink-0">1</span>
							<label className="drv-text-sm drv-font-medium drv-text-gray-700">
								Copy this Redirect URI
							</label>
						</div>
						<p className="drv-text-xs drv-text-gray-400 drv-mb-2 drv-pl-7">
							Add this URI in your Google Cloud Console under <strong>Authorized redirect URIs</strong>.
						</p>
						<div className="drv-flex drv-gap-2 drv-pl-7">
							<input
								type="text"
								readOnly
								value={redirectUri}
								className="drv-flex-1 drv-border drv-border-gray-200 drv-rounded drv-px-3 drv-py-2 drv-text-sm drv-text-gray-600 drv-bg-gray-50 drv-font-mono drv-cursor-default drv-outline-none"
							/>
							<button
								onClick={handleCopyUri}
								className="drv-bg-gray-100 drv-border drv-border-gray-200 drv-text-gray-600 drv-rounded drv-px-3 drv-py-2 drv-text-sm drv-cursor-pointer hover:drv-bg-gray-200 drv-shrink-0 drv-transition-colors"
							>
								{copied ? '✓ Copied' : 'Copy'}
							</button>
						</div>
					</div>

					{/* Step 2 — Credentials */}
					<div className="drv-mb-6">
						<div className="drv-flex drv-items-center drv-gap-2 drv-mb-1">
							<span className="drv-w-5 drv-h-5 drv-rounded-full drv-bg-blue-600 drv-text-white drv-text-xs drv-flex drv-items-center drv-justify-center drv-font-medium drv-shrink-0">2</span>
							<label className="drv-text-sm drv-font-medium drv-text-gray-700">
								Enter your Google Cloud credentials
							</label>
						</div>
						<p className="drv-text-xs drv-text-gray-400 drv-mb-3 drv-pl-7">
							Need your Client ID &amp; Secret? If you're familiar with Google Cloud,{' '}
							<a href="https://console.cloud.google.com/apis/credentials" target="_blank" rel="noopener noreferrer" className="drv-text-blue-500 hover:drv-underline">
								go directly to Credentials
							</a>
							. New to this?{' '}
							<a href="https://wpchillers.com/how-to-connect-google-drive-to-wordpress-with-vaultbit/" target="_blank" rel="noopener noreferrer" className="drv-text-blue-500 hover:drv-underline">
								follow our step-by-step setup guide
							</a>
							{' '}— it takes about 10 minutes.
						</p>

						<div className="drv-pl-7 drv-flex drv-flex-col drv-gap-3">

							{/* Client ID */}
							<div>
								<label className="drv-block drv-text-xs drv-text-gray-500 drv-mb-1">
									Client ID
								</label>
								<input
									type="text"
									value={clientId}
									onChange={(e) => setClientId(e.target.value)}
									placeholder="xxxxxxx.apps.googleusercontent.com"
									className="drv-w-full drv-border drv-border-gray-200 drv-rounded drv-px-3 drv-py-2 drv-text-sm drv-outline-none focus:drv-border-blue-400"
								/>
							</div>

							{/* Client Secret */}
							<div>
								<div className="drv-flex drv-items-center drv-justify-between drv-mb-1">
									<label className="drv-block drv-text-xs drv-text-gray-500">
										Client Secret
									</label>
									{hasCredentials && !changingSecret && (
										<button
											onClick={() => setChangingSecret(true)}
											className="drv-text-xs drv-text-blue-500 hover:drv-underline drv-bg-transparent drv-border-0 drv-cursor-pointer drv-p-0"
										>
											Change secret
										</button>
									)}
									{changingSecret && (
										<button
											onClick={() => { setChangingSecret(false); setClientSecret(''); }}
											className="drv-text-xs drv-text-gray-400 hover:drv-text-gray-600 drv-bg-transparent drv-border-0 drv-cursor-pointer drv-p-0"
										>
											Cancel
										</button>
									)}
								</div>

								{hasCredentials && !changingSecret ? (
									<p className="drv-text-xs drv-text-green-600 drv-mb-1">
										✓ Secret already saved
									</p>
								) : (
									<input
										type="password"
										value={clientSecret}
										onChange={(e) => setClientSecret(e.target.value)}
										placeholder="GOCSPX-xxxxxxxxxxxxxxxx"
										className="drv-w-full drv-border drv-border-gray-200 drv-rounded drv-px-3 drv-py-2 drv-text-sm drv-outline-none focus:drv-border-blue-400"
										autoFocus={changingSecret}
									/>
								)}
							</div>

							{/* Save + Reset buttons */}
							<div className="drv-flex drv-items-center drv-gap-3">
								<button
									onClick={handleSaveCredentials}
									disabled={
										savingCredentials ||
										!clientId.trim() ||
										(!hasCredentials && !clientSecret.trim()) ||
										(changingSecret && !clientSecret.trim())
									}
									className="drv-bg-gray-800 drv-text-white drv-border-0 drv-rounded drv-px-4 drv-py-2 drv-text-sm drv-cursor-pointer hover:drv-bg-gray-700 disabled:drv-opacity-50 disabled:drv-cursor-not-allowed drv-transition-colors"
								>
									{savingCredentials ? 'Saving...' : credentialsSaved ? '✓ Saved' : 'Save Credentials'}
								</button>

								{/* Reset everything — escape hatch if credentials are wrong */}
								{hasCredentials && (
									<button
										onClick={handleFullReset}
										className="drv-text-xs drv-text-red-500 hover:drv-text-red-700 drv-bg-transparent drv-border-0 drv-cursor-pointer drv-transition-colors"
									>
										Reset everything
									</button>
								)}
							</div>

						</div>
					</div>

					{/* Step 3 — Connect button */}
					{hasCredentials && (
						<div>
							<div className="drv-flex drv-items-center drv-gap-2 drv-mb-1">
								<span className="drv-w-5 drv-h-5 drv-rounded-full drv-bg-blue-600 drv-text-white drv-text-xs drv-flex drv-items-center drv-justify-center drv-font-medium drv-shrink-0">3</span>
								<label className="drv-text-sm drv-font-medium drv-text-gray-700">
									Connect your Google Drive
								</label>
							</div>
							<div className="drv-pl-7">
								<button
									onClick={handleConnect}
									onMouseEnter={handlePrefetchAuthUrl}
									className="drv-bg-blue-600 drv-text-white drv-border-0 drv-rounded drv-px-6 drv-py-2 drv-text-sm drv-cursor-pointer hover:drv-bg-blue-700 drv-transition-colors"
								>
									Connect Google Drive
								</button>
							</div>
						</div>
					)}

				</div>
			)}

			{/* Display mode selection — only when connected */}
			{isConnected && (
				<div className="drv-bg-white drv-rounded-lg drv-border drv-border-gray-200 drv-p-8">
					<h3 className="drv-text-base drv-font-semibold drv-text-gray-800 drv-m-0 drv-mb-2">
						How would you like to display content?
					</h3>
					<p className="drv-text-sm drv-text-gray-500 drv-mb-6">
						Choose how you want to add Google Drive content to your pages and posts.
					</p>

					<div className="drv-grid drv-grid-cols-2 drv-gap-4">

						{/* Block option */}
						<button
							onClick={() => handleModeSelect('block')}
							disabled={savingMode}
							className={`drv-flex drv-flex-col drv-text-left drv-p-5 drv-rounded-lg drv-border-2 drv-cursor-pointer drv-transition-all drv-bg-transparent ${displayMode === 'block' ? 'drv-border-blue-600 drv-bg-blue-50' : 'drv-border-gray-200 hover:drv-border-gray-300'}`}
						>
							<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" className="drv-mb-3">
								<rect x="1" y="1" width="22" height="22" rx="5" fill="#4f46e5" />
								<rect x="5" y="5" width="6" height="6" rx="1.5" fill="#fff" />
								<rect x="13" y="5" width="6" height="6" rx="1.5" fill="#fff" fillOpacity="0.6" />
								<rect x="5" y="13" width="6" height="6" rx="1.5" fill="#fff" fillOpacity="0.6" />
								<rect x="13" y="13" width="6" height="6" rx="1.5" fill="#fff" />
							</svg>
							<div className="drv-font-medium drv-text-gray-800 drv-text-sm drv-mb-1">
								Gutenberg Block
							</div>
							<div className="drv-text-xs drv-text-gray-500">
								Add content using the block editor. Search for "VaultBit" in the block inserter.
							</div>
							{displayMode === 'block' && (
								<div className="drv-mt-3 drv-text-xs drv-text-blue-600 drv-font-medium">
									✓ Currently selected
								</div>
							)}
						</button>

						{/* Shortcode option */}
						<button
							onClick={() => handleModeSelect('shortcode')}
							disabled={savingMode}
							className={`drv-flex drv-flex-col drv-text-left drv-p-5 drv-rounded-lg drv-border-2 drv-cursor-pointer drv-transition-all drv-bg-transparent ${displayMode === 'shortcode' ? 'drv-border-blue-600 drv-bg-blue-50' : 'drv-border-gray-200 hover:drv-border-gray-300'}`}
						>
							<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" className="drv-mb-3">
								<rect x="1" y="1" width="22" height="22" rx="5" fill="#475569" />
								<polyline points="15 8 19 12 15 16" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
								<polyline points="9 8 5 12 9 16" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
							</svg>
							<div className="drv-font-medium drv-text-gray-800 drv-text-sm drv-mb-1">
								Shortcode
							</div>
							<div className="drv-text-xs drv-text-gray-500">
								Use shortcodes to embed content anywhere. Configure from the Gallery and File Browser tabs.
							</div>
							{displayMode === 'shortcode' && (
								<div className="drv-mt-3 drv-text-xs drv-text-blue-600 drv-font-medium">
									✓ Currently selected
								</div>
							)}
						</button>

					</div>

					{/* Usage instructions */}
					{displayMode && (
						<div className="drv-mt-4 drv-p-4 drv-bg-blue-50 drv-rounded-lg drv-border-l-4 drv-border-blue-400 drv-flex drv-items-start drv-gap-3">
							<span className="drv-text-base drv-leading-none drv-shrink-0">💡</span>
							<p className="drv-text-xs drv-text-blue-700 drv-m-0">
								{displayMode === 'block' ? (
									<><strong>How to use:</strong> Open any page or post → Click <strong>+</strong> → Search <strong>"VaultBit Gallery"</strong> or <strong>"VaultBit File Browser"</strong> → Select a folder.</>
								) : (
									<><strong>How to use:</strong> Go to <strong>Gallery</strong> or <strong>File Browser</strong> tab → Select a folder → Copy the shortcode → Paste in any page or post.</>
								)}
							</p>
						</div>
					)}

				</div>
			)}

		</div>
	);
};

export default Connect;