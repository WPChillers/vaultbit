<?php

/**
 * VaultBit REST API Class
 *
 * Registers and handles all REST API endpoints used by the
 * React admin app to communicate with the plugin backend.
 *
 * @package VaultBit
 * @since   1.0.0
 */

if (! defined('ABSPATH')) {
	exit;
}

class VaultBit_API {

	/**
	 * Single instance of the class.
	 *
	 * @var VaultBit_API|null
	 */
	private static $instance = null;

	/**
	 * REST API namespace.
	 *
	 * @var string
	 */
	private $namespace = 'vaultbit/v1';

	/**
	 * Returns the single instance of the class.
	 *
	 * @return VaultBit_API
	 */
	public static function instance() {
		if (is_null(self::$instance)) {
			self::$instance = new self();
		}
		return self::$instance;
	}

	/**
	 * Constructor.
	 */
	private function __construct() {
		add_action('rest_api_init', array($this, 'register_routes'));
	}

	/**
	 * Register all REST API routes.
	 *
	 * @return void
	 */
	public function register_routes() {

		// GET vaultbit/v1/auth/status — Check connection status
		register_rest_route(
			$this->namespace,
			'/auth/status',
			array(
				'methods'             => 'GET',
				'callback'            => array($this, 'get_auth_status'),
				'permission_callback' => array($this, 'admin_permissions'),
			)
		);

		// GET vaultbit/v1/auth/url — Get Google OAuth URL
		register_rest_route(
			$this->namespace,
			'/auth/url',
			array(
				'methods'             => 'GET',
				'callback'            => array($this, 'get_auth_url'),
				'permission_callback' => array($this, 'admin_permissions'),
			)
		);

		// GET vaultbit/v1/auth/redirect-uri — Get redirect URI for Google Cloud Console
		register_rest_route(
			$this->namespace,
			'/auth/redirect-uri',
			array(
				'methods'             => 'GET',
				'callback'            => array($this, 'get_redirect_uri'),
				'permission_callback' => array($this, 'admin_permissions'),
			)
		);

		// GET vaultbit/v1/auth/credentials — Get saved credentials (secret masked)
		register_rest_route(
			$this->namespace,
			'/auth/credentials',
			array(
				'methods'             => 'GET',
				'callback'            => array($this, 'get_credentials'),
				'permission_callback' => array($this, 'admin_permissions'),
			)
		);

		// POST vaultbit/v1/auth/credentials — Save Client ID + Secret
		register_rest_route(
			$this->namespace,
			'/auth/credentials',
			array(
				'methods'             => 'POST',
				'callback'            => array($this, 'save_credentials'),
				'permission_callback' => array($this, 'admin_permissions'),
			)
		);

		// POST vaultbit/v1/auth/disconnect — Disconnect only (keep credentials)
		register_rest_route(
			$this->namespace,
			'/auth/disconnect',
			array(
				'methods'             => 'POST',
				'callback'            => array($this, 'disconnect'),
				'permission_callback' => array($this, 'admin_permissions'),
			)
		);

		// POST vaultbit/v1/auth/reset — Full reset (remove tokens + credentials)
		register_rest_route(
			$this->namespace,
			'/auth/reset',
			array(
				'methods'             => 'POST',
				'callback'            => array($this, 'full_reset'),
				'permission_callback' => array($this, 'admin_permissions'),
			)
		);

		// GET vaultbit/v1/drive/folders — Get folders from Google Drive
		register_rest_route(
			$this->namespace,
			'/drive/folders',
			array(
				'methods'             => 'GET',
				'callback'            => array($this, 'get_folders'),
				'permission_callback' => array($this, 'admin_permissions'),
			)
		);

		// GET vaultbit/v1/drive/images — Get images from a folder
		register_rest_route(
			$this->namespace,
			'/drive/images',
			array(
				'methods'             => 'GET',
				'callback'            => array($this, 'get_images'),
				'permission_callback' => array($this, 'admin_permissions'),
			)
		);

		// GET vaultbit/v1/drive/contents — Get files and folders (public frontend)
		register_rest_route(
			$this->namespace,
			'/drive/contents',
			array(
				'methods'             => 'GET',
				'callback'            => array($this, 'get_drive_contents'),
				'permission_callback' => array($this, 'public_contents_permissions'),
			)
		);

		// GET vaultbit/v1/drive/image — Proxy image from Google Drive (public frontend)
		register_rest_route(
			$this->namespace,
			'/drive/image',
			array(
				'methods'             => 'GET',
				'callback'            => array($this, 'proxy_image'),
				'permission_callback' => array($this, 'public_image_permissions'),
			)
		);

		// GET vaultbit/v1/drive/download — Proxy file download (public frontend)
		register_rest_route(
			$this->namespace,
			'/drive/download',
			array(
				'methods'             => 'GET',
				'callback'            => array($this, 'proxy_download'),
				'permission_callback' => array($this, 'public_download_permissions'),
			)
		);

		// GET vaultbit/v1/gallery/settings
		register_rest_route(
			$this->namespace,
			'/gallery/settings',
			array(
				'methods'             => 'GET',
				'callback'            => array($this, 'get_gallery_settings'),
				'permission_callback' => array($this, 'admin_permissions'),
			)
		);

		// POST vaultbit/v1/gallery/settings
		register_rest_route(
			$this->namespace,
			'/gallery/settings',
			array(
				'methods'             => 'POST',
				'callback'            => array($this, 'save_gallery_settings'),
				'permission_callback' => array($this, 'admin_permissions'),
			)
		);

		// GET vaultbit/v1/browser/settings
		register_rest_route(
			$this->namespace,
			'/browser/settings',
			array(
				'methods'             => 'GET',
				'callback'            => array($this, 'get_browser_settings'),
				'permission_callback' => array($this, 'admin_permissions'),
			)
		);

		// POST vaultbit/v1/browser/settings
		register_rest_route(
			$this->namespace,
			'/browser/settings',
			array(
				'methods'             => 'POST',
				'callback'            => array($this, 'save_browser_settings'),
				'permission_callback' => array($this, 'admin_permissions'),
			)
		);

		// GET vaultbit/v1/user/preferences
		register_rest_route(
			$this->namespace,
			'/user/preferences',
			array(
				'methods'             => 'GET',
				'callback'            => array($this, 'get_user_preferences'),
				'permission_callback' => array($this, 'user_preferences_permissions'),
			)
		);

		// POST vaultbit/v1/user/preferences
		register_rest_route(
			$this->namespace,
			'/user/preferences',
			array(
				'methods'             => 'POST',
				'callback'            => array($this, 'save_user_preferences'),
				'permission_callback' => array($this, 'user_preferences_permissions'),
			)
		);

		// GET vaultbit/v1/settings/display-mode
		register_rest_route(
			$this->namespace,
			'/settings/display-mode',
			array(
				'methods'             => 'GET',
				'callback'            => array($this, 'get_display_mode'),
				'permission_callback' => array($this, 'admin_permissions'),
			)
		);

		// POST vaultbit/v1/settings/display-mode
		register_rest_route(
			$this->namespace,
			'/settings/display-mode',
			array(
				'methods'             => 'POST',
				'callback'            => array($this, 'save_display_mode'),
				'permission_callback' => array($this, 'admin_permissions'),
			)
		);
	}

	/**
	 * Permission callback — admin only.
	 *
	 * @return bool|WP_Error
	 */
	public function admin_permissions($request = null) {
		if (! current_user_can('manage_options')) {
			return new WP_Error(
				'rest_forbidden',
				__('You do not have permission to access this endpoint.', 'vaultbit-for-google-drive'),
				array('status' => 403)
			);
		}

		if ($request instanceof WP_REST_Request) {
			$nonce = $request->get_header('X-WP-Nonce');
			if (! $nonce || ! wp_verify_nonce($nonce, 'wp_rest')) {
				return new WP_Error(
					'rest_cookie_invalid_nonce',
					__('The REST API nonce is invalid or missing.', 'vaultbit-for-google-drive'),
					array('status' => 403)
				);
			}
		}

		return true;
	}

	/**
	 * Permission callback for a logged-in user's own preferences.
	 *
	 * @param WP_REST_Request $request REST request.
	 * @return bool|WP_Error
	 */
	public function user_preferences_permissions($request) {
		if (! is_user_logged_in()) {
			return new WP_Error(
				'rest_forbidden',
				__('You must be logged in to access these preferences.', 'vaultbit-for-google-drive'),
				array('status' => 401)
			);
		}

		$nonce = $request->get_header('X-WP-Nonce');
		if (! $nonce || ! wp_verify_nonce($nonce, 'wp_rest')) {
			return new WP_Error(
				'rest_cookie_invalid_nonce',
				__('The REST API nonce is invalid or missing.', 'vaultbit-for-google-drive'),
				array('status' => 403)
			);
		}

		return true;
	}

	/**
	 * Permission callback for public folder browsing.
	 *
	 * Validates that the requested folder is within a published browser root.
	 *
	 * @param WP_REST_Request $request REST request.
	 * @return bool|WP_Error
	 */
	public function public_contents_permissions($request) {
		if (! VaultBit_Auth::instance()->is_connected()) {
			return new WP_Error(
				'vaultbit_not_connected',
				__('Google Drive is not connected.', 'vaultbit-for-google-drive'),
				array('status' => 503)
			);
		}

		if (current_user_can('manage_options')) {
			return true;
		}

		$folder_id = $this->get_text_param($request, 'folder_id');
		$root_id   = (string) get_option('vaultbit_browser_folder_id', '');
		$requested_root = $this->get_text_param($request, 'root_id');

		if (! $this->is_valid_drive_id($folder_id) || ! $this->is_valid_drive_id($root_id)) {
			return new WP_Error(
				'vaultbit_missing_params',
				__('A valid configured browser folder and folder_id are required.', 'vaultbit-for-google-drive'),
				array('status' => 400)
			);
		}

		if ($requested_root && $requested_root !== $root_id) {
			return new WP_Error(
				'rest_forbidden',
				__('This folder is not publicly accessible.', 'vaultbit-for-google-drive'),
				array('status' => 403)
			);
		}

		if ($folder_id !== $root_id && ! $this->verify_public_access_token(
			$this->get_text_param($request, 'access'),
			$folder_id,
			$root_id,
			'folder'
		)) {
			return new WP_Error(
				'rest_forbidden',
				__('This folder is not publicly accessible.', 'vaultbit-for-google-drive'),
				array('status' => 403)
			);
		}

		return true;
	}

	/**
	 * Permission callback for public image proxy.
	 *
	 * Validates that the image belongs to a published gallery folder.
	 *
	 * @param WP_REST_Request $request REST request.
	 * @return bool|WP_Error
	 */
	public function public_image_permissions($request) {
		if (! VaultBit_Auth::instance()->is_connected()) {
			return new WP_Error(
				'vaultbit_not_connected',
				__('Google Drive is not connected.', 'vaultbit-for-google-drive'),
				array('status' => 503)
			);
		}

		if (current_user_can('manage_options')) {
			return true;
		}

		$file_id   = $this->get_text_param($request, 'id');
		$folder_id = $this->get_text_param($request, 'folder_id');
		$root_id   = $this->get_text_param($request, 'root_id');

		if (! $this->is_valid_drive_id($file_id)) {
			return new WP_Error(
				'vaultbit_missing_params',
				__('A valid file id is required.', 'vaultbit-for-google-drive'),
				array('status' => 400)
			);
		}

		$gallery_root = (string) get_option('vaultbit_gallery_folder_id', '');
		if ($folder_id && $folder_id === $gallery_root && $this->is_valid_drive_id($gallery_root)
			&& $this->verify_public_access_token($this->get_text_param($request, 'access'), $file_id, $gallery_root, 'image')) {
			return true;
		}

		$browser_root = (string) get_option('vaultbit_browser_folder_id', '');
		if ($root_id && $root_id === $browser_root && $this->is_valid_drive_id($browser_root)
			&& $this->verify_public_access_token($this->get_text_param($request, 'access'), $file_id, $browser_root, 'image')) {
			return true;
		}

		return new WP_Error(
			'rest_forbidden',
			__('This image is not publicly accessible.', 'vaultbit-for-google-drive'),
			array('status' => 403)
		);
	}

	/**
	 * Permission callback for public file downloads.
	 *
	 * Validates that the file is within a published browser root folder.
	 *
	 * @param WP_REST_Request $request REST request.
	 * @return bool|WP_Error
	 */
	public function public_download_permissions($request) {
		if (! VaultBit_Auth::instance()->is_connected()) {
			return new WP_Error(
				'vaultbit_not_connected',
				__('Google Drive is not connected.', 'vaultbit-for-google-drive'),
				array('status' => 503)
			);
		}

		if (current_user_can('manage_options')) {
			return true;
		}

		$file_id = $this->get_text_param($request, 'id');
		$root_id = $this->get_text_param($request, 'root_id');
		$saved_root = (string) get_option('vaultbit_browser_folder_id', '');

		if (! $this->is_valid_drive_id($file_id) || ! $this->is_valid_drive_id($saved_root) || $root_id !== $saved_root) {
			return new WP_Error(
				'vaultbit_missing_params',
				__('A valid file id and configured browser folder are required.', 'vaultbit-for-google-drive'),
				array('status' => 400)
			);
		}

		if (! $this->verify_public_access_token($this->get_text_param($request, 'access'), $file_id, $saved_root, 'download')) {
			return new WP_Error(
				'rest_forbidden',
				__('This file is not publicly accessible.', 'vaultbit-for-google-drive'),
				array('status' => 403)
			);
		}

		return true;
	}

	private function is_valid_drive_id($id) {
		return is_string($id) && 1 === preg_match('/^[A-Za-z0-9_-]{1,256}$/D', $id);
	}

	/**
	 * Read a scalar REST parameter as sanitized text.
	 *
	 * @param WP_REST_Request $request REST request.
	 * @param string          $key     Parameter name.
	 * @return string
	 */
	private function get_text_param($request, $key) {
		$value = $request->get_param($key);
		return is_string($value) || is_numeric($value) ? sanitize_text_field((string) $value) : '';
	}

	/**
	 * Maximum lifetime allowed for a public access token of a given scope.
	 *
	 * @param string $scope Capability scope.
	 * @return int Seconds.
	 */
	private function get_max_token_ttl($scope) {
		// Gallery images are embedded in page HTML, so they must survive page caches.
		return 'image' === $scope ? DAY_IN_SECONDS : HOUR_IN_SECONDS;
	}

	/**
	 * Create a short-lived URL capability for a file or folder already returned by Drive.
	 *
	 * @param string $id     Drive file or folder ID.
	 * @param string $root   Configured root folder ID.
	 * @param string $scope  Capability scope.
	 * @param int    $ttl    Lifetime in seconds, clamped to the scope maximum.
	 * @return string|false
	 */
	public function create_public_access_token($id, $root, $scope, $ttl = HOUR_IN_SECONDS) {
		if (! $this->is_valid_drive_id($id) || ! $this->is_valid_drive_id($root)
			|| ! in_array($scope, array('folder', 'image', 'download'), true)) {
			return false;
		}

		$ttl = max(MINUTE_IN_SECONDS, min((int) $ttl, $this->get_max_token_ttl($scope)));
		$expires = time() + $ttl;
		$payload = implode('|', array($scope, $root, $id, $expires));
		$signature = hash_hmac('sha256', $payload, wp_salt('auth'));

		return $expires . '.' . $signature;
	}

	/**
	 * Validate a short-lived public proxy capability without contacting Google.
	 *
	 * @param string $token Capability token.
	 * @param string $id    Drive file or folder ID.
	 * @param string $root  Configured root folder ID.
	 * @param string $scope Capability scope.
	 * @return bool
	 */
	private function verify_public_access_token($token, $id, $root, $scope) {
		if (! $this->is_valid_drive_id($id) || ! $this->is_valid_drive_id($root)
			|| ! in_array($scope, array('folder', 'image', 'download'), true)
			|| ! is_string($token) || ! preg_match('/^([0-9]{10})\.([a-f0-9]{64})$/D', $token, $matches)) {
			return false;
		}

		$expires = (int) $matches[1];
		if ($expires < time() || $expires > time() + $this->get_max_token_ttl($scope) + 5) {
			return false;
		}

		$payload = implode('|', array($scope, $root, $id, $expires));
		return hash_equals(hash_hmac('sha256', $payload, wp_salt('auth')), $matches[2]);
	}

	// =========================================================================
	// Auth Endpoints
	// =========================================================================

	/**
	 * GET /auth/status
	 *
	 * Returns connection status, user info, and whether credentials are saved.
	 *
	 * @return WP_REST_Response
	 */
	public function get_auth_status() {
		$auth = VaultBit_Auth::instance();

		$response = array(
			'connected'       => false,
			'has_credentials' => $auth->has_credentials(),
			'user'            => null,
		);

		if (! $auth->is_connected()) {
			return rest_ensure_response($response);
		}

		// Fetch user info from Google
		$access_token = $auth->get_access_token();

		if ($access_token) {
			$api_response = wp_remote_get(
				'https://www.googleapis.com/oauth2/v3/userinfo',
				array(
					'headers' => array('Authorization' => 'Bearer ' . $access_token),
					'timeout' => 10,
				)
			);

			if (! is_wp_error($api_response)) {
				$body = json_decode(wp_remote_retrieve_body($api_response), true);

				if (isset($body['email'])) {
					$response['user'] = array(
						'email'   => $body['email'],
						'name'    => $body['name'] ?? '',
						'picture' => $body['picture'] ?? '',
					);
				}
			}
		}

		$response['connected'] = true;

		return rest_ensure_response($response);
	}

	/**
	 * GET /auth/redirect-uri
	 *
	 * Returns the redirect URI that user must add in Google Cloud Console.
	 *
	 * @return WP_REST_Response
	 */
	public function get_redirect_uri() {
		$uri = VaultBit_Auth::instance()->get_redirect_uri();

		return rest_ensure_response(array(
			'redirect_uri' => $uri,
		));
	}

	/**
	 * GET /auth/credentials
	 *
	 * Returns saved credentials — Client ID shown, Secret masked.
	 *
	 * @return WP_REST_Response
	 */
	public function get_credentials() {
		$auth  = VaultBit_Auth::instance();
		$creds = $auth->get_credentials();

		if (! $creds) {
			return rest_ensure_response(array(
				'has_credentials' => false,
				'client_id'       => '',
				'client_secret'   => '',
			));
		}

		// Mask the secret — only show last 4 characters
		$secret        = $creds['client_secret'];
		$masked_secret = str_repeat('•', max(0, strlen($secret) - 4)) . substr($secret, -4);

		return rest_ensure_response(array(
			'has_credentials' => true,
			'client_id'       => $creds['client_id'],
			'client_secret'   => $masked_secret,
		));
	}

	/**
	 * POST /auth/credentials
	 *
	 * Saves user-provided Google Cloud Client ID and Secret.
	 *
	 * @param WP_REST_Request $request
	 * @return WP_REST_Response
	 */
	public function save_credentials($request) {
		$client_id     = $this->get_text_param($request, 'client_id');
		$client_secret = $this->get_text_param($request, 'client_secret');

		if (empty($client_id)) {
			return new WP_Error(
				'vaultbit_missing_credentials',
				__('Client ID is required.', 'vaultbit-for-google-drive'),
				array('status' => 400)
			);
		}

		// Pass null if secret not provided — PHP will keep existing
		VaultBit_Auth::instance()->save_credentials(
			$client_id,
			$client_secret ?: null
		);

		return rest_ensure_response(array('saved' => true));
	}

	/**
	 * GET /auth/url
	 *
	 * Returns the Google OAuth authorization URL.
	 * Supports popup flow via ?popup=1 query param.
	 *
	 * @param WP_REST_Request $request
	 * @return WP_REST_Response
	 */
	public function get_auth_url($request) {
		$auth     = VaultBit_Auth::instance();
		$is_popup = '1' === $this->get_text_param($request, 'popup');

		if (! $auth->has_credentials()) {
			return new WP_Error(
				'vaultbit_no_credentials',
				__('Please save your Google Cloud credentials first.', 'vaultbit-for-google-drive'),
				array('status' => 400)
			);
		}

		$url = $auth->get_auth_url($is_popup);

		if (! $url) {
			return new WP_Error(
				'vaultbit_auth_error',
				__('Failed to generate authentication URL.', 'vaultbit-for-google-drive'),
				array('status' => 500)
			);
		}

		return rest_ensure_response(array('url' => $url));
	}

	/**
	 * POST /auth/disconnect
	 *
	 * Removes tokens only — credentials are kept for easy reconnect.
	 *
	 * @return WP_REST_Response
	 */
	public function disconnect() {
		VaultBit_Auth::instance()->disconnect();

		return rest_ensure_response(array(
			'disconnected' => true,
		));
	}

	/**
	 * POST /auth/reset
	 *
	 * Full reset — removes tokens AND credentials.
	 * User will need to re-enter Client ID + Secret.
	 *
	 * @return WP_REST_Response
	 */
	public function full_reset() {
		VaultBit_Auth::instance()->full_reset();

		return rest_ensure_response(array(
			'reset' => true,
		));
	}

	// =========================================================================
	// Drive Endpoints
	// =========================================================================

	/**
	 * GET /drive/folders
	 *
	 * @param WP_REST_Request $request
	 * @return WP_REST_Response
	 */
	public function get_folders($request) {
		$parent_id = $this->get_text_param($request, 'parent_id');
		$parent_id = $parent_id ? $parent_id : 'root';
		$folders   = VaultBit_Drive::instance()->get_folders($parent_id);

		if (is_wp_error($folders)) {
			return new WP_Error('vaultbit_drive_error', __('Unable to load Google Drive contents.', 'vaultbit-for-google-drive'), array('status' => 502));
		}

		return rest_ensure_response(array('folders' => $folders));
	}

	/**
	 * GET /drive/images
	 *
	 * @param WP_REST_Request $request
	 * @return WP_REST_Response
	 */
	public function get_images($request) {
		$folder_id = $this->get_text_param($request, 'folder_id');
		$limit_value = $this->get_text_param($request, 'limit');
		$limit = '' === $limit_value ? 50 : absint($limit_value);

		if (! $this->is_valid_drive_id($folder_id)) {
			return new WP_Error('vaultbit_missing_folder', __('folder_id is required.', 'vaultbit-for-google-drive'), array('status' => 400));
		}

		$images = VaultBit_Drive::instance()->get_images($folder_id, $limit);

		if (is_wp_error($images)) {
			return new WP_Error('vaultbit_drive_error', __('Unable to load Google Drive images.', 'vaultbit-for-google-drive'), array('status' => 502));
		}

		return rest_ensure_response(array('images' => $images));
	}

	/**
	 * GET /drive/contents
	 *
	 * @param WP_REST_Request $request
	 * @return WP_REST_Response
	 */
	public function get_drive_contents($request) {
		$folder_id = $this->get_text_param($request, 'folder_id');
		$root_id   = (string) get_option('vaultbit_browser_folder_id', '');

		if (! $this->is_valid_drive_id($folder_id)) {
			return new WP_Error('vaultbit_missing_folder', __('folder_id is required.', 'vaultbit-for-google-drive'), array('status' => 400));
		}

		$folders = VaultBit_Drive::instance()->get_folders($folder_id);
		$files   = VaultBit_Drive::instance()->get_files($folder_id);

		if (is_wp_error($folders)) {
			return new WP_Error('vaultbit_drive_error', __('Unable to load Google Drive contents.', 'vaultbit-for-google-drive'), array('status' => 502));
		}

		if (is_wp_error($files)) {
			return new WP_Error('vaultbit_drive_error', __('Unable to load Google Drive contents.', 'vaultbit-for-google-drive'), array('status' => 502));
		}

		$folder_access = $folder_id === $root_id
			|| $this->verify_public_access_token($this->get_text_param($request, 'access'), $folder_id, $root_id, 'folder');

		if ($folder_access) {
			foreach ($folders as &$folder) {
				$folder['vaultbit_access'] = $this->create_public_access_token($folder['id'], $root_id, 'folder');
			}
			unset($folder);

			foreach ($files as &$file) {
				if (isset($file['id']) && 0 === strpos($file['mimeType'] ?? '', 'image/')) {
					$file['vaultbit_image_access'] = $this->create_public_access_token($file['id'], $root_id, 'image');
				}

				if (isset($file['id']) && 0 !== strpos($file['mimeType'] ?? '', 'application/vnd.google-apps.')) {
					$file['vaultbit_download_access'] = $this->create_public_access_token($file['id'], $root_id, 'download');
				}
			}
			unset($file);
		}

		return rest_ensure_response(array(
			'folders' => $folders,
			'files'   => $files,
		));
	}

	/**
	 * GET /drive/image — Image proxy
	 *
	 * @param WP_REST_Request $request
	 * @return void
	 */
	public function proxy_image($request) {
		$file_id = $this->get_text_param($request, 'id');
		$size    = $this->get_text_param($request, 'size');
		$size    = $size ? $size : '400';

		if (! $this->is_valid_drive_id($file_id)) {
			status_header(400);
			exit;
		}

		if (! in_array($size, array('100', '200', '400', '800', '1600'), true)) {
			status_header(400);
			exit;
		}
		$size = (int) $size;

		$access_token = VaultBit_Auth::instance()->get_access_token();

		if (! $access_token) {
			status_header(401);
			exit;
		}

		// drive.google.com/thumbnail doesn't accept OAuth Bearer tokens — it only
		// serves publicly shared files. Get the authenticated thumbnailLink from
		// the Drive API instead, which respects the connected account's access.
		$folder_id = $this->get_text_param($request, 'folder_id');
		$file = VaultBit_Drive::instance()->get_file($file_id, $folder_id);

		if (is_wp_error($file) || empty($file['thumbnailLink']) || 0 !== strpos($file['mimeType'] ?? '', 'image/')) {
			status_header(404);
			exit;
		}

		// thumbnailLink is returned at a fixed size (e.g. "...=s220") — swap in the requested size.
		$url = preg_replace('/=s\d+$/', '=s' . $size, $file['thumbnailLink']);

		$response = wp_remote_get(
			$url,
			array(
				'headers' => array('Authorization' => 'Bearer ' . $access_token),
				'timeout' => 15,
			)
		);

		if (is_wp_error($response)) {
			status_header(500);
			exit;
		}

		$code = wp_remote_retrieve_response_code($response);

		if (200 !== $code) {
			status_header($code);
			exit;
		}

		header('Content-Type: ' . wp_remote_retrieve_header($response, 'content-type'));
		header('X-Content-Type-Options: nosniff');
		header('Cache-Control: private, no-store, no-cache, must-revalidate, max-age=0');
		header('Pragma: no-cache');
		header('Expires: 0');
		echo wp_remote_retrieve_body($response); // phpcs:ignore WordPress.Security.EscapeOutput
		exit;
	}

	/**
	 * GET /drive/download — Download proxy
	 *
	 * @param WP_REST_Request $request
	 * @return void
	 */
	public function proxy_download($request) {
		$file_id = $this->get_text_param($request, 'id');
		$name    = sanitize_file_name($this->get_text_param($request, 'name'));
		if ('' === $name) {
			$name = 'download';
		}

		if (! $this->is_valid_drive_id($file_id)) {
			status_header(400);
			exit;
		}

		$file = VaultBit_Drive::instance()->get_file($file_id);
		if (is_wp_error($file) || 'application/vnd.google-apps.folder' === ($file['mimeType'] ?? '')) {
			status_header(404);
			exit;
		}

		if (0 === strpos($file['mimeType'] ?? '', 'application/vnd.google-apps.')) {
			status_header(415);
			exit;
		}

		$access_token = VaultBit_Auth::instance()->get_access_token();

		if (! $access_token) {
			status_header(401);
			exit;
		}

		$url = 'https://www.googleapis.com/drive/v3/files/' . rawurlencode($file_id) . '?alt=media';

		$response = wp_remote_get(
			$url,
			array(
				'headers' => array('Authorization' => 'Bearer ' . $access_token),
				'timeout' => 60,
			)
		);

		if (is_wp_error($response)) {
			status_header(500);
			exit;
		}

		$code = wp_remote_retrieve_response_code($response);

		if (200 !== $code) {
			status_header($code);
			exit;
		}

		$body = wp_remote_retrieve_body($response);

		header('Content-Type: ' . wp_remote_retrieve_header($response, 'content-type'));
		header('X-Content-Type-Options: nosniff');
		$safe_name = str_replace(array('"', "\r", "\n"), '', $name);
		header("Content-Disposition: attachment; filename*=UTF-8''" . rawurlencode($safe_name));
		header('Content-Length: ' . strlen($body));
		header('Cache-Control: no-cache');
		echo $body; // phpcs:ignore WordPress.Security.EscapeOutput
		exit;
	}

	// =========================================================================
	// Settings Endpoints
	// =========================================================================

	/**
	 * GET /gallery/settings
	 *
	 * @return WP_REST_Response
	 */
	public function get_gallery_settings() {
		return rest_ensure_response(array(
			'folder_id'   => get_option('vaultbit_gallery_folder_id', ''),
			'folder_name' => get_option('vaultbit_gallery_folder_name', ''),
		));
	}

	/**
	 * POST /gallery/settings
	 *
	 * @param WP_REST_Request $request
	 * @return WP_REST_Response
	 */
	public function save_gallery_settings($request) {
		$folder_id = $this->get_text_param($request, 'folder_id');

		if (! $this->is_valid_drive_id($folder_id)) {
			return new WP_Error('vaultbit_missing_folder', __('folder_id is required.', 'vaultbit-for-google-drive'), array('status' => 400));
		}

		update_option('vaultbit_gallery_folder_id', $folder_id);
		update_option('vaultbit_gallery_folder_name', $this->get_text_param($request, 'folder_name'));

		return rest_ensure_response(array('saved' => true, 'folder_id' => $folder_id));
	}

	/**
	 * GET /browser/settings
	 *
	 * @return WP_REST_Response
	 */
	public function get_browser_settings() {
		return rest_ensure_response(array(
			'folder_id'   => get_option('vaultbit_browser_folder_id', ''),
			'folder_name' => get_option('vaultbit_browser_folder_name', ''),
		));
	}

	/**
	 * POST /browser/settings
	 *
	 * @param WP_REST_Request $request
	 * @return WP_REST_Response
	 */
	public function save_browser_settings($request) {
		$folder_id = $this->get_text_param($request, 'folder_id');

		if (! $this->is_valid_drive_id($folder_id)) {
			return new WP_Error('vaultbit_missing_folder', __('folder_id is required.', 'vaultbit-for-google-drive'), array('status' => 400));
		}

		update_option('vaultbit_browser_folder_id', $folder_id);
		update_option('vaultbit_browser_folder_name', $this->get_text_param($request, 'folder_name'));

		return rest_ensure_response(array('saved' => true, 'folder_id' => $folder_id));
	}

	/**
	 * GET /user/preferences
	 *
	 * @return WP_REST_Response
	 */
	public function get_user_preferences() {
		$user_id = get_current_user_id();

		return rest_ensure_response(array(
			'folder_browser_view'     => get_user_meta($user_id, 'vaultbit_folder_browser_view', true) ?: 'grid',
			'gallery_view'            => get_user_meta($user_id, 'vaultbit_gallery_view', true) ?: 'grid',
			'file_browser_view'       => get_user_meta($user_id, 'vaultbit_file_browser_view', true) ?: 'grid',
			'gallery_block_view'      => get_user_meta($user_id, 'vaultbit_gallery_block_view', true) ?: 'grid',
			'file_browser_block_view' => get_user_meta($user_id, 'vaultbit_file_browser_block_view', true) ?: 'grid',
		));
	}

	/**
	 * POST /user/preferences
	 *
	 * @param WP_REST_Request $request
	 * @return WP_REST_Response
	 */
	public function save_user_preferences($request) {
		$user_id = get_current_user_id();

		$allowed_keys = array(
			'folder_browser_view',
			'gallery_view',
			'file_browser_view',
			'gallery_block_view',
			'file_browser_block_view',
		);

		$saved = array();

		foreach ($allowed_keys as $key) {
			$value = $request->get_param($key);
			if (null === $value) {
				continue;
			}

			if (! is_string($value)) {
				return new WP_Error(
					'vaultbit_invalid_preference',
					__('View preference must be grid or list.', 'vaultbit-for-google-drive'),
					array('status' => 400)
				);
			}
			$value = sanitize_text_field($value);

			if (! in_array($value, array('grid', 'list'), true)) {
				return new WP_Error(
					'vaultbit_invalid_preference',
					__('View preference must be grid or list.', 'vaultbit-for-google-drive'),
					array('status' => 400)
				);
			}

			update_user_meta($user_id, 'vaultbit_' . $key, $value);
			$saved[$key] = $value;
		}

		return rest_ensure_response(array_merge(array('saved' => true), $saved));
	}

	/**
	 * GET /settings/display-mode
	 *
	 * @return WP_REST_Response
	 */
	public function get_display_mode() {
		return rest_ensure_response(array(
			'mode' => get_option('vaultbit_display_mode', ''),
		));
	}

	/**
	 * POST /settings/display-mode
	 *
	 * @param WP_REST_Request $request
	 * @return WP_REST_Response
	 */
	public function save_display_mode($request) {
		$mode = $this->get_text_param($request, 'mode');

		if (! in_array($mode, array('block', 'shortcode'), true)) {
			return new WP_Error('vaultbit_invalid_mode', __('Invalid display mode.', 'vaultbit-for-google-drive'), array('status' => 400));
		}

		update_option('vaultbit_display_mode', $mode);

		return rest_ensure_response(array('mode' => $mode));
	}
}
