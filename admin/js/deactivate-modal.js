/**
 * VaultBit Deactivate Modal
 *
 * Intercepts the deactivate link on the plugins page.
 * Shows a modal asking what to do before deactivating.
 */
(function ($) {
	'use strict';

	// Modal HTML
	var modalHtml = `
		<div id="vaultbit-deactivate-overlay" style="
			position: fixed;
			inset: 0;
			background: rgba(0,0,0,0.5);
			z-index: 999999;
			display: flex;
			align-items: center;
			justify-content: center;
			padding: 16px;
		">
			<div style="
				background: #fff;
				border-radius: 12px;
				padding: 28px;
				max-width: 440px;
				width: 100%;
				box-shadow: 0 20px 60px rgba(0,0,0,0.3);
				font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
			">
				<div style="display:flex; align-items:center; gap:10px; margin-bottom:8px;">
					<span style="font-size:22px;">⚠️</span>
					<h3 style="margin:0; font-size:16px; font-weight:600; color:#1a1a1a;">
						Before you deactivate VaultBit
					</h3>
				</div>
				<p style="margin:0 0 20px; font-size:13px; color:#666;">
					Would you like to remove your Google Drive connection data?
				</p>

				<!-- Disconnect Only -->
				<button id="vaultbit-deactivate-disconnect" style="
					width: 100%;
					text-align: left;
					padding: 14px 16px;
					border-radius: 8px;
					border: 2px solid #e5e7eb;
					background: #fff;
					cursor: pointer;
					margin-bottom: 10px;
					transition: border-color 0.15s;
					display: block;
				" onmouseover="this.style.borderColor='#9ca3af'" onmouseout="this.style.borderColor='#e5e7eb'">
					<div style="display:flex; align-items:center; gap:8px; margin-bottom:4px;">
						<span style="font-size:16px;">🔌</span>
						<span style="font-weight:600; font-size:13px; color:#1a1a1a;">Disconnect Only</span>
					</div>
					<p style="margin:0 0 0 24px; font-size:12px; color:#6b7280;">
						Removes the Google Drive connection but keeps your Client ID &amp; Secret.
						You can reconnect quickly after reactivating.
					</p>
				</button>

				<!-- Full Reset -->
				<button id="vaultbit-deactivate-reset" style="
					width: 100%;
					text-align: left;
					padding: 14px 16px;
					border-radius: 8px;
					border: 2px solid #fee2e2;
					background: #fff;
					cursor: pointer;
					margin-bottom: 20px;
					transition: border-color 0.15s, background 0.15s;
					display: block;
				" onmouseover="this.style.borderColor='#fca5a5'; this.style.background='#fff5f5'" onmouseout="this.style.borderColor='#fee2e2'; this.style.background='#fff'">
					<div style="display:flex; align-items:center; gap:8px; margin-bottom:4px;">
						<span style="font-size:16px;">🗑️</span>
						<span style="font-weight:600; font-size:13px; color:#dc2626;">Full Reset</span>
					</div>
					<p style="margin:0 0 0 24px; font-size:12px; color:#6b7280;">
						Removes everything — connection and your Google Cloud credentials.
						You'll need to set up again after reactivating.
					</p>
				</button>

				<!-- Just Deactivate -->
				<div style="text-align:center;">
					<button id="vaultbit-deactivate-only" style="
						background: none;
						border: none;
						color: #9ca3af;
						font-size: 13px;
						cursor: pointer;
						text-decoration: underline;
						padding: 0;
					">
						Just deactivate — don't change anything
					</button>
				</div>

			</div>
		</div>
	`;

	var deactivateUrl = '';

	/**
	 * Proceed with deactivation after optional cleanup.
	 */
	function proceedDeactivate() {
		window.location.href = deactivateUrl;
	}

	/**
	 * Call REST endpoint then deactivate.
	 *
	 * @param {string} endpoint — 'auth/disconnect' or 'auth/reset'
	 */
	function callAndDeactivate(endpoint) {
		var $btn = $('#vaultbit-deactivate-' + (endpoint === 'auth/disconnect' ? 'disconnect' : 'reset'));
		$btn.prop('disabled', true).css('opacity', '0.6');

		$.ajax({
			url: vaultbitDeactivate.restUrl + endpoint,
			method: 'POST',
			beforeSend: function (xhr) {
				xhr.setRequestHeader('X-WP-Nonce', vaultbitDeactivate.nonce);
			},
			complete: function () {
				// Deactivate regardless of API result
				proceedDeactivate();
			},
		});
	}

	/**
	 * Show the deactivate modal.
	 */
	function showModal() {
		$('body').append(modalHtml);

		// Disconnect Only
		$('#vaultbit-deactivate-disconnect').on('click', function () {
			callAndDeactivate('auth/disconnect');
		});

		// Full Reset
		$('#vaultbit-deactivate-reset').on('click', function () {
			callAndDeactivate('auth/reset');
		});

		// Just deactivate
		$('#vaultbit-deactivate-only').on('click', function () {
			proceedDeactivate();
		});

		// Click outside to cancel
		$('#vaultbit-deactivate-overlay').on('click', function (e) {
			if ($(e.target).is('#vaultbit-deactivate-overlay')) {
				$('#vaultbit-deactivate-overlay').remove();
			}
		});
	}

	/**
	 * Intercept the deactivate link click.
	 */
	$(document).ready(function () {
		$(document).on('click', '#vaultbit-deactivate-link', function (e) {
			e.preventDefault();
			deactivateUrl = $(this).attr('href');
			showModal();
		});
	});

}(jQuery));