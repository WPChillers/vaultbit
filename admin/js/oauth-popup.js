/**
 * VaultBit OAuth popup callback handler.
 *
 * Receives auth result via window.vaultbitOAuthData (set by wp_add_inline_script)
 * and communicates back to the opener window via postMessage.
 */
(function () {
	var data = window.vaultbitOAuthData || {};
	var adminUrl = window.vaultbitOAuthAdminUrl || '';
	var fallbackUrl = window.vaultbitOAuthFallbackUrl || '';

	if (window.opener && !window.opener.closed) {
		window.opener.postMessage(data, adminUrl);
		window.close();
	} else if (fallbackUrl) {
		window.location.href = fallbackUrl;
	}
})();
