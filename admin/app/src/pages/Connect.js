/**
 * VaultBit Connect Page
 *
 * Step 1: User enters Client ID + Secret — shows Redirect URI to copy
 * Step 2: Credentials saved — Connect button appears
 * Step 3: Connected — user info + disconnect modal
 */
import { useState, useEffect } from '@wordpress/element';
import { __ } from '@wordpress/i18n';

// Disconnect confirmation modal
const DisconnectModal = ({ onDisconnectOnly, onFullReset, onCancel, isLoading }) => (
	<div className="vb-fixed vb-inset-0 vb-z-50 vb-flex vb-items-center vb-justify-center vb-p-4">

		{/* Backdrop */}
		<div
			className="vb-fixed vb-inset-0 vb-bg-black/50"
			onClick={onCancel}
		/>

		{/* Modal */}
		<div className="vb-relative vb-bg-white vb-rounded-xl vb-shadow-2xl vb-w-full vb-max-w-md vb-p-6 vb-z-10">

			{/* Header */}
			<div className="vb-flex vb-items-center vb-gap-3 vb-mb-2">
				<span className="vb-text-2xl">⚠️</span>
				<h3 className="vb-text-lg vb-font-semibold vb-text-gray-800 vb-m-0">
					{__('Disconnect Google Drive?', 'vaultbit-for-google-drive')}
				</h3>
			</div>
			<p className="vb-text-sm vb-text-gray-500 vb-mb-5">
				{__('Choose how you want to disconnect:', 'vaultbit-for-google-drive')}
			</p>

			{/* Option 1 — Disconnect Only */}
			<button
				onClick={onDisconnectOnly}
				disabled={isLoading}
				className="vb-w-full vb-text-left vb-p-4 vb-rounded-lg vb-border-2 vb-border-gray-200 hover:vb-border-gray-300 hover:vb-bg-gray-50 vb-cursor-pointer vb-bg-transparent vb-mb-3 vb-transition-all vb-block"
			>
				<div className="vb-flex vb-items-center vb-gap-2 vb-mb-1">
					<span className="vb-text-lg">🔌</span>
					<span className="vb-font-medium vb-text-gray-800 vb-text-sm">
						{__('Disconnect Only', 'vaultbit-for-google-drive')}
					</span>
				</div>
				<p className="vb-text-xs vb-text-gray-500 vb-m-0 vb-pl-7">
					{__('Removes the connection but keeps your Client ID and Secret saved. You can reconnect anytime with one click.', 'vaultbit-for-google-drive')}
				</p>
			</button>

			{/* Option 2 — Full Reset */}
			<button
				onClick={onFullReset}
				disabled={isLoading}
				className="vb-w-full vb-text-left vb-p-4 vb-rounded-lg vb-border-2 vb-border-red-100 hover:vb-border-red-300 hover:vb-bg-red-50 vb-cursor-pointer vb-bg-transparent vb-mb-5 vb-transition-all vb-block"
			>
				<div className="vb-flex vb-items-center vb-gap-2 vb-mb-1">
					<span className="vb-text-lg">🗑️</span>
					<span className="vb-font-medium vb-text-red-600 vb-text-sm">
						{__('Full Reset', 'vaultbit-for-google-drive')}
					</span>
				</div>
				<p className="vb-text-xs vb-text-gray-500 vb-m-0 vb-pl-7">
					{__('Removes everything — connection and your Google Cloud credentials. You will need to enter your Client ID and Secret again to reconnect.', 'vaultbit-for-google-drive')}
				</p>
			</button>

			{/* Cancel */}
			<div className="vb-text-center">
				<button
					onClick={onCancel}
					disabled={isLoading}
					className="vb-text-sm vb-text-gray-400 hover:vb-text-gray-600 vb-bg-transparent vb-border-0 vb-cursor-pointer vb-transition-colors"
				>
					{__('Cancel', 'vaultbit-for-google-drive')}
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
	const [errorMessage, setErrorMessage] = useState('');

	const authErrorMessages = {
		access_denied: __('Google access was denied. Allow access to connect your Drive.', 'vaultbit-for-google-drive'),
		redirect_uri_mismatch: __('The redirect URI does not match the one configured in Google Cloud.', 'vaultbit-for-google-drive'),
		invalid_state: __('The sign-in request expired or could not be verified. Please try again.', 'vaultbit-for-google-drive'),
		token_exchange_failed: __('Google could not complete the connection. Check your credentials and try again.', 'vaultbit-for-google-drive'),
	};

	const formatAuthError = (code) => authErrorMessages[code] || __('Google authorization failed. Please try again.', 'vaultbit-for-google-drive');

	useEffect(() => {
		initPage();
	}, []);

	/**
	 * Load connection status, credentials, and redirect URI on mount.
	 * Secret is never prefilled to prevent masked value from being saved back.
	 */
	const initPage = async () => {
		try {
			const callbackError = new URLSearchParams(window.location.search).get('vaultbit_error');
			if (callbackError) {
				setErrorMessage(formatAuthError(callbackError));
			}

			const [statusRes, uriRes] = await Promise.all([
				fetch(vaultbitAdminData.restUrl + 'auth/status', {
					headers: { 'X-WP-Nonce': vaultbitAdminData.nonce },
				}),
				fetch(vaultbitAdminData.restUrl + 'auth/redirect-uri', {
					headers: { 'X-WP-Nonce': vaultbitAdminData.nonce },
				}),
			]);

			if (!statusRes.ok || !uriRes.ok) {
				throw new Error(__('Unable to load VaultBit connection settings.', 'vaultbit-for-google-drive'));
			}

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
			setErrorMessage(error.message || __('Unable to load VaultBit connection settings.', 'vaultbit-for-google-drive'));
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
			else setErrorMessage(data.message || __('Unable to start Google authorization.', 'vaultbit-for-google-drive'));
		} catch (error) {
			console.error('VaultBit: Failed to prefetch auth URL', error);
			setErrorMessage(error.message || __('Unable to start Google authorization.', 'vaultbit-for-google-drive'));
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
				setErrorMessage('');
				window.location.reload();
			}

			if (event.data?.type === 'vaultbit_auth_error') {
				window.removeEventListener('message', messageHandler);
				clearInterval(popupCheckInterval);
				setErrorMessage(formatAuthError(event.data.error));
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

			if (!response.ok || !data.saved) {
				throw new Error(data.message || __('Unable to save Google Cloud credentials.', 'vaultbit-for-google-drive'));
			}

			if (data.saved) {
				setErrorMessage('');
				setHasCredentials(true);
				setCredentialsSaved(true);
				setClientSecret('');
				setChangingSecret(false); // Exit change mode
				setTimeout(() => setCredentialsSaved(false), 3000);
			}
		} catch (error) {
			console.error('VaultBit: Failed to save credentials', error);
			setErrorMessage(error.message || __('Unable to save Google Cloud credentials.', 'vaultbit-for-google-drive'));
		} finally {
			setSavingCredentials(false);
		}
	};

	/**
	 * Disconnect only — keeps credentials, clears secret field.
	 */
	const handleDisconnectOnly = async () => {
		let succeeded = false;
		setModalLoading(true);

		try {
			const response = await fetch(vaultbitAdminData.restUrl + 'auth/disconnect', {
				method: 'POST',
				headers: { 'X-WP-Nonce': vaultbitAdminData.nonce },
			});
			const data = await response.json();
			if (!response.ok || !data.disconnected) {
				throw new Error(data.message || __('Unable to disconnect Google Drive.', 'vaultbit-for-google-drive'));
			}

			setErrorMessage('');
			setIsConnected(false);
			setUser(null);
			setClientSecret('');
			setChangingSecret(false);
			succeeded = true;
		} catch (error) {
			console.error('VaultBit: Failed to disconnect', error);
			setErrorMessage(error.message || __('Unable to disconnect Google Drive.', 'vaultbit-for-google-drive'));
		} finally {
			setModalLoading(false);
			if (succeeded) setShowModal(false);
		}
	};

	/**
	 * Full reset — removes tokens + credentials, clears all form state.
	 */
	const handleFullReset = async () => {
		let succeeded = false;
		setModalLoading(true);

		try {
			const response = await fetch(vaultbitAdminData.restUrl + 'auth/reset', {
				method: 'POST',
				headers: { 'X-WP-Nonce': vaultbitAdminData.nonce },
			});
			const data = await response.json();
			if (!response.ok || !data.reset) {
				throw new Error(data.message || __('Unable to reset VaultBit settings.', 'vaultbit-for-google-drive'));
			}

			setErrorMessage('');
			setIsConnected(false);
			setHasCredentials(false);
			setUser(null);
			setClientId('');
			setClientSecret('');
			setChangingSecret(false);
			onDisplayModeChange('');
			succeeded = true;
		} catch (error) {
			console.error('VaultBit: Failed to reset', error);
			setErrorMessage(error.message || __('Unable to reset VaultBit settings.', 'vaultbit-for-google-drive'));
		} finally {
			setModalLoading(false);
			if (succeeded) setShowModal(false);
		}
	};

	/**
	 * Save display mode preference.
	 */
	const handleModeSelect = async (mode) => {
		setSavingMode(true);

		try {
			const response = await fetch(vaultbitAdminData.restUrl + 'settings/display-mode', {
				method: 'POST',
				headers: {
					'X-WP-Nonce': vaultbitAdminData.nonce,
					'Content-Type': 'application/json',
				},
				body: JSON.stringify({ mode }),
			});
			const data = await response.json();
			if (!response.ok || data.mode !== mode) {
				throw new Error(data.message || __('Unable to save the display mode.', 'vaultbit-for-google-drive'));
			}

			setErrorMessage('');
			onDisplayModeChange(mode);
		} catch (error) {
			console.error('VaultBit: Failed to save display mode', error);
			setErrorMessage(error.message || __('Unable to save the display mode.', 'vaultbit-for-google-drive'));
		} finally {
			setSavingMode(false);
		}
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
			{errorMessage && (
				<div className="vb-mb-4 vb-rounded vb-border vb-border-red-200 vb-bg-red-50 vb-p-4 vb-text-sm vb-text-red-700" role="alert">
					{errorMessage}
				</div>
			)}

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
				<div className="vb-bg-white vb-rounded-lg vb-border vb-border-gray-200 vb-p-8 vb-mb-6">

					{/* User info */}
					<div className="vb-flex vb-items-center vb-gap-4 vb-mb-6">
						<div className="vb-relative vb-w-12 vb-h-12 vb-shrink-0">
							<div className="vb-w-12 vb-h-12 vb-rounded-full vb-overflow-hidden vb-flex vb-items-center vb-justify-center vb-bg-gray-100">
								{user?.picture ? (
									<img
										src={user.picture}
										alt={user.name || user.email}
										className="vb-w-full vb-h-full vb-object-cover"
										referrerPolicy="no-referrer"
									/>
								) : (
									<span className="vb-text-2xl">✅</span>
								)}
							</div>
							<span
								className="vb-absolute vb-bottom-0 vb-right-0 vb-w-3.5 vb-h-3.5 vb-bg-green-500 vb-border-2 vb-border-white vb-rounded-full"
								title={__('Connected', 'vaultbit-for-google-drive')}
							></span>
						</div>
						<div>
							<h2 className="vb-text-lg vb-font-semibold vb-text-gray-800 vb-m-0">
								{user?.name || __('Google Drive', 'vaultbit-for-google-drive')}
							</h2>
							<p className="vb-text-sm vb-text-green-600 vb-m-0">
								{user?.email || __('Connected', 'vaultbit-for-google-drive')}
							</p>
						</div>
					</div>

					<p className="vb-text-gray-600 vb-text-sm vb-mb-6">
						{__('Your Google Drive is connected. You can now display your files and folders on your WordPress site.', 'vaultbit-for-google-drive')}
					</p>

					<button
						onClick={() => setShowModal(true)}
						className="vb-bg-red-50 vb-text-red-600 vb-border vb-border-red-200 vb-rounded vb-px-4 vb-py-2 vb-text-sm vb-cursor-pointer hover:vb-bg-red-100"
					>
						{__('Disconnect Google Drive', 'vaultbit-for-google-drive')}
					</button>
				</div>

			) : (
				/* ── Not connected state ── */
				<div className="vb-bg-white vb-rounded-lg vb-border vb-border-gray-200 vb-p-8 vb-mb-6">

					<div className="vb-flex vb-items-center vb-gap-3 vb-mb-2">
						<span className="vb-text-2xl">📁</span>
						<h2 className="vb-text-lg vb-font-semibold vb-text-gray-800 vb-m-0">
							{__('Connect Google Drive', 'vaultbit-for-google-drive')}
						</h2>
					</div>
					<p className="vb-text-sm vb-text-gray-500 vb-mb-8">
						{__('Enter your Google Cloud credentials to get started.', 'vaultbit-for-google-drive')}
					</p>

					{/* Step 1 — Redirect URI */}
					<div className="vb-mb-6">
						<div className="vb-flex vb-items-center vb-gap-2 vb-mb-1">
							<span className="vb-w-5 vb-h-5 vb-rounded-full vb-bg-blue-600 vb-text-white vb-text-xs vb-flex vb-items-center vb-justify-center vb-font-medium vb-shrink-0">1</span>
							<label className="vb-text-sm vb-font-medium vb-text-gray-700">
								{__('Copy this Redirect URI', 'vaultbit-for-google-drive')}
							</label>
						</div>
						<p className="vb-text-xs vb-text-gray-400 vb-mb-2 vb-pl-7">
							{__('Add this URI in your Google Cloud Console under Authorized redirect URIs.', 'vaultbit-for-google-drive')}
						</p>
						<div className="vb-flex vb-gap-2 vb-pl-7">
							<input
								type="text"
								readOnly
								value={redirectUri}
								className="vb-flex-1 vb-border vb-border-gray-200 vb-rounded vb-px-3 vb-py-2 vb-text-sm vb-text-gray-600 vb-bg-gray-50 vb-font-mono vb-cursor-default vb-outline-none"
							/>
							<button
								onClick={handleCopyUri}
								className="vb-bg-gray-100 vb-border vb-border-gray-200 vb-text-gray-600 vb-rounded vb-px-3 vb-py-2 vb-text-sm vb-cursor-pointer hover:vb-bg-gray-200 vb-shrink-0 vb-transition-colors"
							>
								{copied ? __('✓ Copied', 'vaultbit-for-google-drive') : __('Copy', 'vaultbit-for-google-drive')}
							</button>
						</div>
					</div>

					{/* Step 2 — Credentials */}
					<div className="vb-mb-6">
						<div className="vb-flex vb-items-center vb-gap-2 vb-mb-1">
							<span className="vb-w-5 vb-h-5 vb-rounded-full vb-bg-blue-600 vb-text-white vb-text-xs vb-flex vb-items-center vb-justify-center vb-font-medium vb-shrink-0">2</span>
							<label className="vb-text-sm vb-font-medium vb-text-gray-700">
								{__('Enter your Google Cloud credentials', 'vaultbit-for-google-drive')}
							</label>
						</div>
						<p className="vb-text-xs vb-text-gray-400 vb-mb-3 vb-pl-7">
							{__('Need your Client ID and Secret? If you are familiar with Google Cloud,', 'vaultbit-for-google-drive')}{' '}
							<a href="https://console.cloud.google.com/apis/credentials" target="_blank" rel="noopener noreferrer" className="vb-text-blue-500 hover:vb-underline">
								{__('go directly to Credentials', 'vaultbit-for-google-drive')}
							</a>
							{__('New to this?', 'vaultbit-for-google-drive')}{' '}
							<a href="https://wpchillers.com/how-to-connect-google-drive-to-wordpress-with-vaultbit/" target="_blank" rel="noopener noreferrer" className="vb-text-blue-500 hover:vb-underline">
								{__('follow our step-by-step setup guide', 'vaultbit-for-google-drive')}
							</a>
							{' '}{__('— it takes about 10 minutes.', 'vaultbit-for-google-drive')}
						</p>

						<div className="vb-pl-7 vb-flex vb-flex-col vb-gap-3">

							{/* Client ID */}
							<div>
								<label className="vb-block vb-text-xs vb-text-gray-500 vb-mb-1">
									{__('Client ID', 'vaultbit-for-google-drive')}
								</label>
								<input
									type="text"
									value={clientId}
									onChange={(e) => setClientId(e.target.value)}
									placeholder="xxxxxxx.apps.googleusercontent.com"
									className="vb-w-full vb-border vb-border-gray-200 vb-rounded vb-px-3 vb-py-2 vb-text-sm vb-outline-none focus:vb-border-blue-400"
								/>
							</div>

							{/* Client Secret */}
							<div>
								<div className="vb-flex vb-items-center vb-justify-between vb-mb-1">
									<label className="vb-block vb-text-xs vb-text-gray-500">
										{__('Client Secret', 'vaultbit-for-google-drive')}
									</label>
									{hasCredentials && !changingSecret && (
										<button
											onClick={() => setChangingSecret(true)}
											className="vb-text-xs vb-text-blue-500 hover:vb-underline vb-bg-transparent vb-border-0 vb-cursor-pointer vb-p-0"
										>
											{__('Change secret', 'vaultbit-for-google-drive')}
										</button>
									)}
									{changingSecret && (
										<button
											onClick={() => { setChangingSecret(false); setClientSecret(''); }}
											className="vb-text-xs vb-text-gray-400 hover:vb-text-gray-600 vb-bg-transparent vb-border-0 vb-cursor-pointer vb-p-0"
										>
											{__('Cancel', 'vaultbit-for-google-drive')}
										</button>
									)}
								</div>

								{hasCredentials && !changingSecret ? (
									<p className="vb-text-xs vb-text-green-600 vb-mb-1">
										{__('✓ Secret already saved', 'vaultbit-for-google-drive')}
									</p>
								) : (
									<input
										type="password"
										value={clientSecret}
										onChange={(e) => setClientSecret(e.target.value)}
										placeholder="GOCSPX-xxxxxxxxxxxxxxxx"
										className="vb-w-full vb-border vb-border-gray-200 vb-rounded vb-px-3 vb-py-2 vb-text-sm vb-outline-none focus:vb-border-blue-400"
										autoFocus={changingSecret}
									/>
								)}
							</div>

							{/* Save + Reset buttons */}
							<div className="vb-flex vb-items-center vb-gap-3">
								<button
									onClick={handleSaveCredentials}
									disabled={
										savingCredentials ||
										!clientId.trim() ||
										(!hasCredentials && !clientSecret.trim()) ||
										(changingSecret && !clientSecret.trim())
									}
									className="vb-bg-gray-800 vb-text-white vb-border-0 vb-rounded vb-px-4 vb-py-2 vb-text-sm vb-cursor-pointer hover:vb-bg-gray-700 disabled:vb-opacity-50 disabled:vb-cursor-not-allowed vb-transition-colors"
								>
									{savingCredentials ? __('Saving...', 'vaultbit-for-google-drive') : credentialsSaved ? __('✓ Saved', 'vaultbit-for-google-drive') : __('Save Credentials', 'vaultbit-for-google-drive')}
								</button>

								{/* Reset everything — escape hatch if credentials are wrong */}
								{hasCredentials && (
									<button
										onClick={handleFullReset}
										className="vb-text-xs vb-text-red-500 hover:vb-text-red-700 vb-bg-transparent vb-border-0 vb-cursor-pointer vb-transition-colors"
									>
										{__('Reset everything', 'vaultbit-for-google-drive')}
									</button>
								)}
							</div>

						</div>
					</div>

					{/* Step 3 — Connect button */}
					{hasCredentials && (
						<div>
							<div className="vb-flex vb-items-center vb-gap-2 vb-mb-1">
								<span className="vb-w-5 vb-h-5 vb-rounded-full vb-bg-blue-600 vb-text-white vb-text-xs vb-flex vb-items-center vb-justify-center vb-font-medium vb-shrink-0">3</span>
								<label className="vb-text-sm vb-font-medium vb-text-gray-700">
									{__('Connect your Google Drive', 'vaultbit-for-google-drive')}
								</label>
							</div>
							<div className="vb-pl-7">
								<button
									onClick={handleConnect}
									onMouseEnter={handlePrefetchAuthUrl}
									className="vb-bg-blue-600 vb-text-white vb-border-0 vb-rounded vb-px-6 vb-py-2 vb-text-sm vb-cursor-pointer hover:vb-bg-blue-700 vb-transition-colors"
								>
									{__('Connect Google Drive', 'vaultbit-for-google-drive')}
								</button>
							</div>
						</div>
					)}

				</div>
			)}

			{/* Display mode selection — only when connected */}
			{isConnected && (
				<div className="vb-bg-white vb-rounded-lg vb-border vb-border-gray-200 vb-p-8">
					<h3 className="vb-text-base vb-font-semibold vb-text-gray-800 vb-m-0 vb-mb-2">
						{__('How would you like to display content?', 'vaultbit-for-google-drive')}
					</h3>
					<p className="vb-text-sm vb-text-gray-500 vb-mb-6">
						{__('Choose how you want to add Google Drive content to your pages and posts.', 'vaultbit-for-google-drive')}
					</p>

					<div className="vb-grid vb-grid-cols-2 vb-gap-4">

						{/* Block option */}
						<button
							onClick={() => handleModeSelect('block')}
							disabled={savingMode}
							className={`vb-flex vb-flex-col vb-text-left vb-p-5 vb-rounded-lg vb-border-2 vb-cursor-pointer vb-transition-all vb-bg-transparent ${displayMode === 'block' ? 'vb-border-blue-600 vb-bg-blue-50' : 'vb-border-gray-200 hover:vb-border-gray-300'}`}
						>
							<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" className="vb-mb-3">
								<rect x="1" y="1" width="22" height="22" rx="5" fill="#4f46e5" />
								<rect x="5" y="5" width="6" height="6" rx="1.5" fill="#fff" />
								<rect x="13" y="5" width="6" height="6" rx="1.5" fill="#fff" fillOpacity="0.6" />
								<rect x="5" y="13" width="6" height="6" rx="1.5" fill="#fff" fillOpacity="0.6" />
								<rect x="13" y="13" width="6" height="6" rx="1.5" fill="#fff" />
							</svg>
							<div className="vb-font-medium vb-text-gray-800 vb-text-sm vb-mb-1">
								{__('Gutenberg Block', 'vaultbit-for-google-drive')}
							</div>
							<div className="vb-text-xs vb-text-gray-500">
								{__('Add content using the block editor. Search for "VaultBit" in the block inserter.', 'vaultbit-for-google-drive')}
							</div>
							{displayMode === 'block' && (
								<div className="vb-mt-3 vb-text-xs vb-text-blue-600 vb-font-medium">
									{__('✓ Currently selected', 'vaultbit-for-google-drive')}
								</div>
							)}
						</button>

						{/* Shortcode option */}
						<button
							onClick={() => handleModeSelect('shortcode')}
							disabled={savingMode}
							className={`vb-flex vb-flex-col vb-text-left vb-p-5 vb-rounded-lg vb-border-2 vb-cursor-pointer vb-transition-all vb-bg-transparent ${displayMode === 'shortcode' ? 'vb-border-blue-600 vb-bg-blue-50' : 'vb-border-gray-200 hover:vb-border-gray-300'}`}
						>
							<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" className="vb-mb-3">
								<rect x="1" y="1" width="22" height="22" rx="5" fill="#475569" />
								<polyline points="15 8 19 12 15 16" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
								<polyline points="9 8 5 12 9 16" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
							</svg>
							<div className="vb-font-medium vb-text-gray-800 vb-text-sm vb-mb-1">
								{__('Shortcode', 'vaultbit-for-google-drive')}
							</div>
							<div className="vb-text-xs vb-text-gray-500">
								{__('Use shortcodes to embed content anywhere. Configure from the Gallery and File Browser tabs.', 'vaultbit-for-google-drive')}
							</div>
							{displayMode === 'shortcode' && (
								<div className="vb-mt-3 vb-text-xs vb-text-blue-600 vb-font-medium">
									{__('✓ Currently selected', 'vaultbit-for-google-drive')}
								</div>
							)}
						</button>

					</div>

					{/* Usage instructions */}
					{displayMode && (
						<div className="vb-mt-4 vb-p-4 vb-bg-blue-50 vb-rounded-lg vb-border-l-4 vb-border-blue-400 vb-flex vb-items-start vb-gap-3">
							<span className="vb-text-base vb-leading-none vb-shrink-0">💡</span>
							<p className="vb-text-xs vb-text-blue-700 vb-m-0">
								{displayMode === 'block' ? (
									__('How to use: Open any page or post → Click + → Search "VaultBit Gallery" or "VaultBit File Browser" → Select a folder.', 'vaultbit-for-google-drive')
								) : (
									__('How to use: Go to Gallery or File Browser tab → Select a folder → Copy the shortcode → Paste in any page or post.', 'vaultbit-for-google-drive')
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