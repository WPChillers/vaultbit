<?php

/**
 * VaultBit Authentication Class
 *
 * Handles Google OAuth 2.0 flow using user-provided credentials.
 * User supplies their own Client ID + Secret from Google Cloud Console.
 * Token exchange happens directly with Google — no middleware.
 *
 * @package VaultBit
 * @since   1.0.0
 */

if (! defined('ABSPATH')) {
	exit;
}

class VaultBit_Auth {

	/**
	 * Single instance of the class.
	 *
	 * @var VaultBit_Auth|null
	 */
	private static $instance = null;

	/**
	 * Google OAuth authorization endpoint.
	 *
	 * @var string
	 */
	private $auth_endpoint = 'https://accounts.google.com/o/oauth2/v2/auth';

	/**
	 * Google token exchange endpoint.
	 *
	 * @var string
	 */
	private $token_endpoint = 'https://oauth2.googleapis.com/token';

	/**
	 * Google Drive readonly + profile scopes.
	 *
	 * @var string
	 */
	private $scope = 'https://www.googleapis.com/auth/drive.readonly https://www.googleapis.com/auth/userinfo.email https://www.googleapis.com/auth/userinfo.profile';

	/**
	 * Option key for storing OAuth tokens.
	 *
	 * @var string
	 */
	private $token_option = 'vaultbit_google_tokens';

	/**
	 * Option key for storing user credentials (Client ID + Secret).
	 *
	 * @var string
	 */
	private $credentials_option = 'vaultbit_google_credentials';

	/**
	 * Option key for storing OAuth state nonce.
	 *
	 * @var string
	 */
	private $state_option = 'vaultbit_oauth_state';

	/**
	 * Returns the single instance of the class.
	 *
	 * @return VaultBit_Auth
	 */
	public static function instance() {
		if (is_null(self::$instance)) {
			self::$instance = new self();
		}
		return self::$instance;
	}

	/**
	 * Constructor — register hooks.
	 */
	private function __construct() {
		add_action('admin_init', array($this, 'handle_callback'));
		add_action('admin_notices', array($this, 'show_error_notice'));
	}

	// =========================================================================
	// Credentials — Client ID + Secret
	// =========================================================================

	/**
	 * Save user-provided Google Cloud credentials.
	 *
	 * @param string $client_id     Google OAuth Client ID.
	 * @param string $client_secret Google OAuth Client Secret.
	 * @return void
	 */
	public function save_credentials($client_id, $client_secret = null) {
		$existing = $this->get_credentials();

		$data = array(
			'client_id'     => sanitize_text_field($client_id),
			// Keep existing secret if new one not provided
			'client_secret' => $client_secret
				? sanitize_text_field($client_secret)
				: ($existing['client_secret'] ?? ''),
		);

		update_option($this->credentials_option, $data);
	}

	/**
	 * Get saved credentials.
	 *
	 * @return array|false Array with client_id and client_secret, or false.
	 */
	public function get_credentials() {
		return get_option($this->credentials_option, false);
	}

	/**
	 * Check if credentials have been saved.
	 *
	 * @return bool
	 */
	public function has_credentials() {
		$creds = $this->get_credentials();
		return ! empty($creds['client_id']) && ! empty($creds['client_secret']);
	}

	/**
	 * Delete saved credentials.
	 *
	 * @return void
	 */
	public function delete_credentials() {
		delete_option($this->credentials_option);
	}



	// =========================================================================
	// OAuth Flow — Auth URL + Callback
	// =========================================================================

	public function get_auth_url($is_popup = false) {
		$creds = $this->get_credentials();

		if (! $creds) {
			return false;
		}

		// Pass popup flag via state, not redirect URI
		$state = $this->generate_state($is_popup);

		$params = array(
			'client_id'     => $creds['client_id'],
			'redirect_uri'  => $this->get_redirect_uri(), // Always same URI
			'response_type' => 'code',
			'scope'         => $this->scope,
			'access_type'   => 'offline',
			'state'         => $state,
		);

		return $this->auth_endpoint . '?' . http_build_query($params);
	}

	/**
	 * Generate a secure state nonce for CSRF protection.
	 * Includes popup flag inside state so redirect URI stays clean.
	 *
	 * @param bool $is_popup Whether this is a popup flow.
	 * @return string Base64 encoded state string.
	 */
	private function generate_state($is_popup = false) {
		$nonce = wp_generate_password(32, false);

		$state_data = array(
			'nonce'    => $nonce,
			'is_popup' => $is_popup,
		);

		update_option($this->state_option, $nonce);

		return base64_encode(json_encode($state_data));
	}

	/**
	 * Get the OAuth redirect URI — always the same, no popup flag.
	 *
	 * @return string
	 */
	public function get_redirect_uri() {
		return admin_url('admin.php?page=vaultbit&vaultbit_oauth=1');
	}

	/**
	 * Handle the OAuth callback from Google.
	 *
	 * Detects popup vs same-tab flow and responds accordingly.
	 * Popup flow: outputs HTML that closes the window and reloads opener.
	 * Same-tab flow: redirects back to VaultBit connect page.
	 *
	 * @return void
	 */
	public function handle_callback() {
		// phpcs:disable WordPress.Security.NonceVerification.Recommended -- OAuth redirect from Google cannot carry a WordPress nonce; the request is checked with manage_options and validated by the OAuth state parameter.
		if (! isset($_GET['vaultbit_oauth']) || '1' !== $_GET['vaultbit_oauth']) {
			return;
		}

		if (! current_user_can('manage_options')) {
			return;
		}

		// Detect popup from state parameter instead of URL parameter
		$is_popup = false;

		$state = isset($_GET['state']) ? sanitize_text_field(wp_unslash($_GET['state'])) : '';
		$decoded_state = $this->decode_state($state);

		if (! $decoded_state || ! $this->verify_state($state)) {
			wp_safe_redirect(admin_url('admin.php?page=vaultbit&vaultbit_error=invalid_state'));
			exit;
		}

		$is_popup = ! empty($decoded_state['is_popup']);

		// User denied access
		if (isset($_GET['error'])) {
			$error = sanitize_text_field(wp_unslash($_GET['error']));
			delete_option($this->state_option);

			if ($is_popup) {
				$this->output_popup_response(array(
					'type'  => 'vaultbit_auth_error',
					'error' => $error,
				));
			}

			wp_safe_redirect(admin_url('admin.php?page=vaultbit&vaultbit_error=' . urlencode($error)));
			exit;
		}

		if (! isset($_GET['code'])) {
			if ($is_popup) {
				$this->output_popup_response(array(
					'type'  => 'vaultbit_auth_error',
					'error' => 'missing_params',
				));
			}

			wp_safe_redirect(admin_url('admin.php?page=vaultbit&vaultbit_error=missing_params'));
			exit;
		}

		$code   = sanitize_text_field(wp_unslash($_GET['code']));
		$tokens = $this->exchange_code_for_tokens($code);

		if (! $tokens) {
			if ($is_popup) {
				$this->output_popup_response(array(
					'type'  => 'vaultbit_auth_error',
					'error' => 'token_exchange_failed',
				));
			}

			wp_safe_redirect(admin_url('admin.php?page=vaultbit&vaultbit_error=token_exchange_failed'));
			exit;
		}

		$this->save_tokens($tokens);
		delete_option($this->state_option);

		if ($is_popup) {
			$this->output_popup_response(array(
				'type' => 'vaultbit_auth_success',
			));
		}

		wp_safe_redirect(admin_url('admin.php?page=vaultbit&vaultbit_connected=1'));
		exit;
		// phpcs:enable WordPress.Security.NonceVerification.Recommended
	}
	/**
	 * Output a minimal HTML page for popup flow.
	 * Sends postMessage to opener and closes the popup.
	 *
	 * @param array $data Data to send via postMessage.
	 * @return void
	 */
	private function output_popup_response($data) {
		wp_register_script(
			'vaultbit-oauth-popup',
			VAULTBIT_URL . 'admin/js/oauth-popup.js',
			array(),
			VAULTBIT_VERSION,
			true
		);

		wp_enqueue_script('vaultbit-oauth-popup');

		$fallback_url = admin_url('admin.php?page=vaultbit');
		if (! empty($data['error'])) {
			$fallback_url = add_query_arg('vaultbit_error', sanitize_key($data['error']), $fallback_url);
		} else {
			$fallback_url = add_query_arg('vaultbit_connected', '1', $fallback_url);
		}

		wp_add_inline_script(
			'vaultbit-oauth-popup',
			'window.vaultbitOAuthData = ' . wp_json_encode($data) . ';' .
			'window.vaultbitOAuthFallbackUrl = ' . wp_json_encode($fallback_url) . ';',
			'before'
		);
?>
		<!DOCTYPE html>
		<html>

		<head>
			<meta charset="utf-8">
			<title><?php esc_html_e('VaultBit', 'vaultbit-for-google-drive'); ?></title>
			<?php wp_print_scripts('vaultbit-oauth-popup'); ?>
		</head>

		<body>
			<p><?php esc_html_e('Connecting... please wait.', 'vaultbit-for-google-drive'); ?></p>
		</body>

		</html>
<?php
		exit;
	}

	/**
	 * Exchange authorization code for access + refresh tokens.
	 * Makes a direct POST request to Google's token endpoint.
	 *
	 * @param string $code Authorization code from Google.
	 * @return array|false Token array or false on failure.
	 */
	public function exchange_code_for_tokens($code) {
		$creds = $this->get_credentials();

		if (! $creds) {
			return false;
		}

		$response = wp_remote_post(
			$this->token_endpoint,
			array(
				'body'    => array(
					'code'          => $code,
					'client_id'     => $creds['client_id'],
					'client_secret' => $creds['client_secret'],
					'redirect_uri'  => $this->get_redirect_uri(),
					'grant_type'    => 'authorization_code',
				),
				'timeout' => 15,
			)
		);

		if (is_wp_error($response)) {
			return false;
		}

		$body = json_decode(wp_remote_retrieve_body($response), true);

		if (empty($body['access_token'])) {
			return false;
		}

		return array(
			'access_token'  => $body['access_token'],
			'refresh_token' => isset($body['refresh_token']) ? $body['refresh_token'] : '',
			'expires_in'    => isset($body['expires_in']) ? absint($body['expires_in']) : 3600,
			'created_at'    => time(),
		);
	}

	/**
	 * Verify the state parameter to prevent CSRF attacks.
	 *
	 * @param string $state Base64 encoded state string from Google.
	 * @return bool
	 */
	private function verify_state($state) {
		$decoded = $this->decode_state($state);
		if (! $decoded) {
			return false;
		}

		$saved_nonce = get_option($this->state_option);

		if (! $saved_nonce) {
			return false;
		}

		return is_string($saved_nonce) && hash_equals($saved_nonce, $decoded['nonce']);
	}

	/**
	 * Decode and validate the JSON OAuth state envelope.
	 *
	 * @param string $state Encoded OAuth state.
	 * @return array|false
	 */
	private function decode_state($state) {
		$json = base64_decode($state, true);
		if (false === $json) {
			return false;
		}

		$decoded = json_decode($json, true);
		if (! is_array($decoded) || empty($decoded['nonce']) || ! is_string($decoded['nonce'])
			|| ! isset($decoded['is_popup']) || ! is_bool($decoded['is_popup'])) {
			return false;
		}

		return $decoded;
	}

	// =========================================================================
	// Token Management
	// =========================================================================

	/**
	 * Save tokens to the WordPress options table.
	 *
	 * @param array $tokens Token data.
	 * @return void
	 */
	private function save_tokens($tokens) {
		update_option($this->token_option, $tokens);
	}

	/**
	 * Get saved tokens from DB.
	 *
	 * @return array|false
	 */
	public function get_tokens() {
		return get_option($this->token_option, false);
	}

	/**
	 * Check if Google Drive is connected.
	 *
	 * @return bool
	 */
	public function is_connected() {
		$tokens = $this->get_tokens();
		return ! empty($tokens) && ! empty($tokens['access_token']);
	}

	/**
	 * Get a valid access token, refreshing if expired.
	 *
	 * @return string|false
	 */
	public function get_access_token() {
		$tokens = $this->get_tokens();

		if (! $tokens) {
			return false;
		}

		// Refresh 5 minutes before expiry
		$expires_at = $tokens['created_at'] + $tokens['expires_in'] - 300;

		if (time() > $expires_at) {
			return $this->refresh_access_token($tokens['refresh_token']);
		}

		return $tokens['access_token'];
	}

	/**
	 * Refresh the access token directly via Google's token endpoint.
	 *
	 * @param string $refresh_token The refresh token.
	 * @return string|false New access token or false on failure.
	 */
	public function refresh_access_token($refresh_token) {
		if (empty($refresh_token)) {
			return false;
		}

		$creds = $this->get_credentials();

		if (! $creds) {
			return false;
		}

		$response = wp_remote_post(
			$this->token_endpoint,
			array(
				'body'    => array(
					'refresh_token' => $refresh_token,
					'client_id'     => $creds['client_id'],
					'client_secret' => $creds['client_secret'],
					'grant_type'    => 'refresh_token',
				),
				'timeout' => 15,
			)
		);

		if (is_wp_error($response)) {
			return false;
		}

		$body = json_decode(wp_remote_retrieve_body($response), true);

		if (empty($body['access_token'])) {
			return false;
		}

		// Update stored tokens with new access token
		$tokens                 = $this->get_tokens();
		$tokens['access_token'] = $body['access_token'];
		$tokens['expires_in']   = isset($body['expires_in']) ? absint($body['expires_in']) : 3600;
		$tokens['created_at']   = time();

		$this->save_tokens($tokens);

		return $body['access_token'];
	}

	// =========================================================================
	// Disconnect
	// =========================================================================

	/**
	 * Disconnect Google Drive — removes tokens only, keeps credentials.
	 *
	 * @return void
	 */
	public function disconnect() {
		delete_option($this->token_option);
		delete_option($this->state_option);
	}

	/**
	 * Full reset — removes tokens AND credentials.
	 *
	 * @return void
	 */
	public function full_reset() {
		$this->delete_plugin_options();

		foreach (array(
			'vaultbit_folder_browser_view',
			'vaultbit_gallery_view',
			'vaultbit_file_browser_view',
			'vaultbit_gallery_block_view',
			'vaultbit_file_browser_block_view',
		) as $meta_key) {
			delete_metadata('user', 0, $meta_key, '', true);
		}
	}

	/**
	 * Delete all plugin options and transients, including future settings.
	 *
	 * @return void
	 */
	private function delete_plugin_options() {
		global $wpdb;

		// phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching -- One-time cleanup lookup by prefix; deletion uses delete_option() so caches stay in sync.
		$option_names = $wpdb->get_col(
			$wpdb->prepare(
				"SELECT option_name FROM {$wpdb->options} WHERE option_name LIKE %s",
				$wpdb->esc_like('vaultbit_') . '%'
			)
		);
		foreach ($option_names as $option_name) {
			delete_option($option_name);
		}

		// phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching -- One-time cleanup lookup by prefix; deletion uses delete_transient() so caches stay in sync.
		$transient_names = $wpdb->get_col(
			$wpdb->prepare(
				"SELECT option_name FROM {$wpdb->options} WHERE option_name LIKE %s",
				$wpdb->esc_like('_transient_vaultbit_') . '%'
			)
		);
		foreach ($transient_names as $option_name) {
			if (0 === strpos($option_name, '_transient_timeout_')) {
				continue;
			}
			delete_transient(substr($option_name, strlen('_transient_')));
		}
	}

	// =========================================================================
	// Admin Notices
	// =========================================================================

	/**
	 * Show connection error notice.
	 *
	 * @return void
	 */
	public function show_error_notice() {
		// phpcs:disable WordPress.Security.NonceVerification.Recommended -- Read-only admin notice; value is sanitized and escaped, no state change.
		if (! current_user_can('manage_options') || ! isset($_GET['vaultbit_error'])) {
			return;
		}
		$error = sanitize_text_field(wp_unslash($_GET['vaultbit_error']));
		echo '<div class="notice notice-error"><p>' . esc_html__('VaultBit: Google authentication failed. Error: ', 'vaultbit-for-google-drive') . esc_html($error) . '</p></div>';
		// phpcs:enable WordPress.Security.NonceVerification.Recommended
	}
}
