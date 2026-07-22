/**
 * Drivo OAuth popup callback handler.
 *
 * Receives auth result via window.drivoOAuthData (set by wp_add_inline_script)
 * and communicates back to the opener window via postMessage.
 */
(function () {
	var data = window.drivoOAuthData || {};
	var adminUrl = window.drivoOAuthAdminUrl || '';
	var fallbackUrl = window.drivoOAuthFallbackUrl || '';

	if (window.opener && !window.opener.closed) {
		window.opener.postMessage(data, adminUrl);
		window.close();
	} else if (fallbackUrl) {
		window.location.href = fallbackUrl;
	}
})();
