<?php

/**
 * Drivo REST API Class
 *
 * Registers and handles all REST API endpoints used by the
 * React admin app to communicate with the plugin backend.
 *
 * @package Drivo
 * @since   1.0.0
 */

if (! defined('ABSPATH')) {
	exit;
}

class Drivo_API {

	/**
	 * Single instance of the class.
	 *
	 * @var Drivo_API|null
	 */
	private static $instance = null;

	/**
	 * REST API namespace.
	 *
	 * @var string
	 */
	private $namespace = 'drivo/v1';

	/**
	 * Returns the single instance of the class.
	 *
	 * @return Drivo_API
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

		// GET drivo/v1/auth/status — Check connection status
		register_rest_route(
			$this->namespace,
			'/auth/status',
			array(
				'methods'             => 'GET',
				'callback'            => array($this, 'get_auth_status'),
				'permission_callback' => array($this, 'admin_permissions'),
			)
		);

		// GET drivo/v1/auth/url — Get Google OAuth URL
		register_rest_route(
			$this->namespace,
			'/auth/url',
			array(
				'methods'             => 'GET',
				'callback'            => array($this, 'get_auth_url'),
				'permission_callback' => array($this, 'admin_permissions'),
			)
		);

		// GET drivo/v1/auth/redirect-uri — Get redirect URI for Google Cloud Console
		register_rest_route(
			$this->namespace,
			'/auth/redirect-uri',
			array(
				'methods'             => 'GET',
				'callback'            => array($this, 'get_redirect_uri'),
				'permission_callback' => array($this, 'admin_permissions'),
			)
		);

		// GET drivo/v1/auth/credentials — Get saved credentials (secret masked)
		register_rest_route(
			$this->namespace,
			'/auth/credentials',
			array(
				'methods'             => 'GET',
				'callback'            => array($this, 'get_credentials'),
				'permission_callback' => array($this, 'admin_permissions'),
			)
		);

		// POST drivo/v1/auth/credentials — Save Client ID + Secret
		register_rest_route(
			$this->namespace,
			'/auth/credentials',
			array(
				'methods'             => 'POST',
				'callback'            => array($this, 'save_credentials'),
				'permission_callback' => array($this, 'admin_permissions'),
			)
		);

		// POST drivo/v1/auth/disconnect — Disconnect only (keep credentials)
		register_rest_route(
			$this->namespace,
			'/auth/disconnect',
			array(
				'methods'             => 'POST',
				'callback'            => array($this, 'disconnect'),
				'permission_callback' => array($this, 'admin_permissions'),
			)
		);

		// POST drivo/v1/auth/reset — Full reset (remove tokens + credentials)
		register_rest_route(
			$this->namespace,
			'/auth/reset',
			array(
				'methods'             => 'POST',
				'callback'            => array($this, 'full_reset'),
				'permission_callback' => array($this, 'admin_permissions'),
			)
		);

		// GET drivo/v1/drive/folders — Get folders from Google Drive
		register_rest_route(
			$this->namespace,
			'/drive/folders',
			array(
				'methods'             => 'GET',
				'callback'            => array($this, 'get_folders'),
				'permission_callback' => array($this, 'admin_permissions'),
			)
		);

		// GET drivo/v1/drive/images — Get images from a folder
		register_rest_route(
			$this->namespace,
			'/drive/images',
			array(
				'methods'             => 'GET',
				'callback'            => array($this, 'get_images'),
				'permission_callback' => array($this, 'admin_permissions'),
			)
		);

		// GET drivo/v1/drive/contents — Get files and folders (public frontend)
		register_rest_route(
			$this->namespace,
			'/drive/contents',
			array(
				'methods'             => 'GET',
				'callback'            => array($this, 'get_drive_contents'),
				'permission_callback' => array($this, 'public_contents_permissions'),
			)
		);

		// GET drivo/v1/drive/image — Proxy image from Google Drive (public frontend)
		register_rest_route(
			$this->namespace,
			'/drive/image',
			array(
				'methods'             => 'GET',
				'callback'            => array($this, 'proxy_image'),
				'permission_callback' => array($this, 'public_image_permissions'),
			)
		);

		// GET drivo/v1/drive/download — Proxy file download (public frontend)
		register_rest_route(
			$this->namespace,
			'/drive/download',
			array(
				'methods'             => 'GET',
				'callback'            => array($this, 'proxy_download'),
				'permission_callback' => array($this, 'public_download_permissions'),
			)
		);

		// GET drivo/v1/gallery/settings
		register_rest_route(
			$this->namespace,
			'/gallery/settings',
			array(
				'methods'             => 'GET',
				'callback'            => array($this, 'get_gallery_settings'),
				'permission_callback' => array($this, 'admin_permissions'),
			)
		);

		// POST drivo/v1/gallery/settings
		register_rest_route(
			$this->namespace,
			'/gallery/settings',
			array(
				'methods'             => 'POST',
				'callback'            => array($this, 'save_gallery_settings'),
				'permission_callback' => array($this, 'admin_permissions'),
			)
		);

		// GET drivo/v1/browser/settings
		register_rest_route(
			$this->namespace,
			'/browser/settings',
			array(
				'methods'             => 'GET',
				'callback'            => array($this, 'get_browser_settings'),
				'permission_callback' => array($this, 'admin_permissions'),
			)
		);

		// POST drivo/v1/browser/settings
		register_rest_route(
			$this->namespace,
			'/browser/settings',
			array(
				'methods'             => 'POST',
				'callback'            => array($this, 'save_browser_settings'),
				'permission_callback' => array($this, 'admin_permissions'),
			)
		);

		// GET drivo/v1/user/preferences
		register_rest_route(
			$this->namespace,
			'/user/preferences',
			array(
				'methods'             => 'GET',
				'callback'            => array($this, 'get_user_preferences'),
				'permission_callback' => array($this, 'admin_permissions'),
			)
		);

		// POST drivo/v1/user/preferences
		register_rest_route(
			$this->namespace,
			'/user/preferences',
			array(
				'methods'             => 'POST',
				'callback'            => array($this, 'save_user_preferences'),
				'permission_callback' => array($this, 'admin_permissions'),
			)
		);

		// GET drivo/v1/settings/display-mode
		register_rest_route(
			$this->namespace,
			'/settings/display-mode',
			array(
				'methods'             => 'GET',
				'callback'            => array($this, 'get_display_mode'),
				'permission_callback' => array($this, 'admin_permissions'),
			)
		);

		// POST drivo/v1/settings/display-mode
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
	public function admin_permissions() {
		if (! current_user_can('manage_options')) {
			return new WP_Error(
				'rest_forbidden',
				__('You do not have permission to access this endpoint.', 'chillers-drive-gallery-for-google-drive'),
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
		if (! Drivo_Auth::instance()->is_connected()) {
			return new WP_Error(
				'drivo_not_connected',
				__('Google Drive is not connected.', 'chillers-drive-gallery-for-google-drive'),
				array('status' => 503)
			);
		}

		// Site admins browsing in wp-admin (e.g. picking a folder before it's
		// published anywhere) don't need the published-root restriction below —
		// that only protects anonymous frontend requests.
		if (current_user_can('manage_options')) {
			return true;
		}

		$folder_id = sanitize_text_field($request->get_param('folder_id'));
		$root_id   = sanitize_text_field($request->get_param('root_id'));

		if (empty($folder_id) || empty($root_id)) {
			return new WP_Error(
				'drivo_missing_params',
				__('folder_id and root_id are required.', 'chillers-drive-gallery-for-google-drive'),
				array('status' => 400)
			);
		}

		if (! $this->is_published_browser_root($root_id)) {
			return new WP_Error(
				'rest_forbidden',
				__('This folder is not publicly accessible.', 'chillers-drive-gallery-for-google-drive'),
				array('status' => 403)
			);
		}

		if (! $this->is_folder_within_root($folder_id, $root_id)) {
			return new WP_Error(
				'rest_forbidden',
				__('This folder is not publicly accessible.', 'chillers-drive-gallery-for-google-drive'),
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
		if (! Drivo_Auth::instance()->is_connected()) {
			return new WP_Error(
				'drivo_not_connected',
				__('Google Drive is not connected.', 'chillers-drive-gallery-for-google-drive'),
				array('status' => 503)
			);
		}

		// Site admins (e.g. browsing thumbnails in wp-admin) bypass the
		// published-root restriction below — that only protects anonymous
		// frontend requests.
		if (current_user_can('manage_options')) {
			return true;
		}

		$file_id   = sanitize_text_field($request->get_param('id'));
		$folder_id = sanitize_text_field($request->get_param('folder_id'));
		$root_id   = sanitize_text_field($request->get_param('root_id'));

		if (empty($file_id)) {
			return new WP_Error(
				'drivo_missing_params',
				__('id is required.', 'chillers-drive-gallery-for-google-drive'),
				array('status' => 400)
			);
		}

		if (! empty($folder_id)) {
			if (! $this->is_published_gallery_root($folder_id)) {
				return new WP_Error(
					'rest_forbidden',
					__('This image is not publicly accessible.', 'chillers-drive-gallery-for-google-drive'),
					array('status' => 403)
				);
			}

			if (! $this->is_file_in_gallery_folder($file_id, $folder_id)) {
				return new WP_Error(
					'rest_forbidden',
					__('This image is not publicly accessible.', 'chillers-drive-gallery-for-google-drive'),
					array('status' => 403)
				);
			}

			return true;
		}

		if (! empty($root_id)) {
			if (! $this->is_published_browser_root($root_id)) {
				return new WP_Error(
					'rest_forbidden',
					__('This image is not publicly accessible.', 'chillers-drive-gallery-for-google-drive'),
					array('status' => 403)
				);
			}

			if (! $this->is_file_within_folder_tree($file_id, $root_id)) {
				return new WP_Error(
					'rest_forbidden',
					__('This image is not publicly accessible.', 'chillers-drive-gallery-for-google-drive'),
					array('status' => 403)
				);
			}

			return true;
		}

		return new WP_Error(
			'drivo_missing_params',
			__('folder_id or root_id is required.', 'chillers-drive-gallery-for-google-drive'),
			array('status' => 400)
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
		if (! Drivo_Auth::instance()->is_connected()) {
			return new WP_Error(
				'drivo_not_connected',
				__('Google Drive is not connected.', 'chillers-drive-gallery-for-google-drive'),
				array('status' => 503)
			);
		}

		// Site admins bypass the published-root restriction below — that
		// only protects anonymous frontend requests.
		if (current_user_can('manage_options')) {
			return true;
		}

		$file_id = sanitize_text_field($request->get_param('id'));
		$root_id = sanitize_text_field($request->get_param('root_id'));

		if (empty($file_id) || empty($root_id)) {
			return new WP_Error(
				'drivo_missing_params',
				__('id and root_id are required.', 'chillers-drive-gallery-for-google-drive'),
				array('status' => 400)
			);
		}

		if (! $this->is_published_browser_root($root_id)) {
			return new WP_Error(
				'rest_forbidden',
				__('This file is not publicly accessible.', 'chillers-drive-gallery-for-google-drive'),
				array('status' => 403)
			);
		}

		if (! $this->is_file_within_folder_tree($file_id, $root_id)) {
			return new WP_Error(
				'rest_forbidden',
				__('This file is not publicly accessible.', 'chillers-drive-gallery-for-google-drive'),
				array('status' => 403)
			);
		}

		return true;
	}

	/**
	 * Get folder IDs published on the site via shortcodes or blocks.
	 *
	 * @param string $type Either 'gallery', 'browser', or 'all'.
	 * @return array|string[]|array{gallery: string[], browser: string[]}
	 */
	private function get_published_folder_roots($type = 'all') {
		static $roots = null;

		if (null === $roots) {
			$gallery_roots = array();
			$browser_roots = array();

			$post_types = get_post_types(array('public' => true));
			$posts      = get_posts(
				array(
					'post_type'      => array_values($post_types),
					'post_status'    => 'publish',
					'posts_per_page' => -1,
					'fields'         => 'ids',
					'no_found_rows'  => true,
				)
			);

			foreach ($posts as $post_id) {
				$content = (string) get_post_field('post_content', $post_id);

				if (preg_match_all('/\[drivo_gallery[^\]]*folder_id=["\']([^"\']+)["\']/', $content, $matches)) {
					foreach ($matches[1] as $folder_id) {
						$gallery_roots[ sanitize_text_field($folder_id) ] = true;
					}
				}

				if (preg_match_all('/\[drivo_browser[^\]]*folder_id=["\']([^"\']+)["\']/', $content, $matches)) {
					foreach ($matches[1] as $folder_id) {
						$browser_roots[ sanitize_text_field($folder_id) ] = true;
					}
				}
			}

			$roots = array(
				'gallery' => array_keys($gallery_roots),
				'browser' => array_keys($browser_roots),
			);
		}

		if ('all' === $type) {
			return $roots;
		}

		return $roots[ $type ] ?? array();
	}

	/**
	 * Check whether a folder ID is a published gallery root.
	 *
	 * @param string $folder_id Folder ID.
	 * @return bool
	 */
	private function is_published_gallery_root($folder_id) {
		return in_array($folder_id, $this->get_published_folder_roots('gallery'), true);
	}

	/**
	 * Check whether a folder ID is a published browser root.
	 *
	 * @param string $folder_id Folder ID.
	 * @return bool
	 */
	private function is_published_browser_root($folder_id) {
		return in_array($folder_id, $this->get_published_folder_roots('browser'), true);
	}

	/**
	 * Check whether a folder is the root or a descendant of it.
	 *
	 * @param string $folder_id Folder to check.
	 * @param string $root_id   Root folder ID.
	 * @return bool
	 */
	private function is_folder_within_root($folder_id, $root_id) {
		if ($folder_id === $root_id) {
			return true;
		}

		$current   = $folder_id;
		$max_depth = 20;

		for ($depth = 0; $depth < $max_depth; $depth++) {
			$file = Drivo_Drive::instance()->get_file($current);

			if (is_wp_error($file)) {
				return false;
			}

			$parents = $file['parents'] ?? array();

			if (empty($parents)) {
				return false;
			}

			foreach ($parents as $parent_id) {
				if ($parent_id === $root_id) {
					return true;
				}
			}

			$current = $parents[0];
		}

		return false;
	}

	/**
	 * Check whether a file is a direct child of a gallery folder.
	 *
	 * @param string $file_id   File ID.
	 * @param string $folder_id Gallery folder ID.
	 * @return bool
	 */
	private function is_file_in_gallery_folder($file_id, $folder_id) {
		$file = Drivo_Drive::instance()->get_file($file_id);

		if (is_wp_error($file)) {
			return false;
		}

		$parents = $file['parents'] ?? array();

		return in_array($folder_id, $parents, true);
	}

	/**
	 * Check whether a file is within a browser root folder tree.
	 *
	 * @param string $file_id File ID.
	 * @param string $root_id Browser root folder ID.
	 * @return bool
	 */
	private function is_file_within_folder_tree($file_id, $root_id) {
		$file = Drivo_Drive::instance()->get_file($file_id);

		if (is_wp_error($file)) {
			return false;
		}

		$parents = $file['parents'] ?? array();

		foreach ($parents as $parent_id) {
			if ($parent_id === $root_id) {
				return true;
			}

			if ($this->is_folder_within_root($parent_id, $root_id)) {
				return true;
			}
		}

		return false;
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
		$auth = Drivo_Auth::instance();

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
		$uri = Drivo_Auth::instance()->get_redirect_uri();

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
		$auth  = Drivo_Auth::instance();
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
		$client_id     = sanitize_text_field($request->get_param('client_id'));
		$client_secret = sanitize_text_field($request->get_param('client_secret') ?? '');

		if (empty($client_id)) {
			return new WP_Error(
				'drivo_missing_credentials',
				__('Client ID is required.', 'chillers-drive-gallery-for-google-drive'),
				array('status' => 400)
			);
		}

		// Pass null if secret not provided — PHP will keep existing
		Drivo_Auth::instance()->save_credentials(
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
		$auth     = Drivo_Auth::instance();
		$is_popup = (bool) $request->get_param('popup');

		if (! $auth->has_credentials()) {
			return new WP_Error(
				'drivo_no_credentials',
				__('Please save your Google Cloud credentials first.', 'chillers-drive-gallery-for-google-drive'),
				array('status' => 400)
			);
		}

		$url = $auth->get_auth_url($is_popup);

		if (! $url) {
			return new WP_Error(
				'drivo_auth_error',
				__('Failed to generate authentication URL.', 'chillers-drive-gallery-for-google-drive'),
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
		Drivo_Auth::instance()->disconnect();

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
		Drivo_Auth::instance()->full_reset();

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
		$parent_id = sanitize_text_field($request->get_param('parent_id') ?? 'root');
		$folders   = Drivo_Drive::instance()->get_folders($parent_id);

		if (is_wp_error($folders)) {
			return new WP_Error('drivo_drive_error', $folders->get_error_message(), array('status' => 500));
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
		$folder_id = sanitize_text_field($request->get_param('folder_id'));
		$limit     = absint($request->get_param('limit') ?? 50);

		if (empty($folder_id)) {
			return new WP_Error('drivo_missing_folder', __('folder_id is required.', 'chillers-drive-gallery-for-google-drive'), array('status' => 400));
		}

		$images = Drivo_Drive::instance()->get_images($folder_id, $limit);

		if (is_wp_error($images)) {
			return new WP_Error('drivo_drive_error', $images->get_error_message(), array('status' => 500));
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
		$folder_id = sanitize_text_field($request->get_param('folder_id'));

		if (empty($folder_id)) {
			return new WP_Error('drivo_missing_folder', __('folder_id is required.', 'chillers-drive-gallery-for-google-drive'), array('status' => 400));
		}

		$folders = Drivo_Drive::instance()->get_folders($folder_id);
		$files   = Drivo_Drive::instance()->get_files($folder_id);

		if (is_wp_error($folders)) {
			return new WP_Error('drivo_drive_error', $folders->get_error_message(), array('status' => 500));
		}

		if (is_wp_error($files)) {
			return new WP_Error('drivo_drive_error', $files->get_error_message(), array('status' => 500));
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
		$file_id = sanitize_text_field($request->get_param('id'));
		$size    = absint($request->get_param('size') ?? 400);

		if (empty($file_id)) {
			status_header(400);
			exit;
		}

		if ($size > 1600) {
			$size = 1600;
		}

		$access_token = Drivo_Auth::instance()->get_access_token();

		if (! $access_token) {
			status_header(401);
			exit;
		}

		// drive.google.com/thumbnail doesn't accept OAuth Bearer tokens — it only
		// serves publicly shared files. Get the authenticated thumbnailLink from
		// the Drive API instead, which respects the connected account's access.
		$file = Drivo_Drive::instance()->get_file($file_id);

		if (is_wp_error($file) || empty($file['thumbnailLink'])) {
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
		header('Cache-Control: public, max-age=86400');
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
		$file_id = sanitize_text_field($request->get_param('id'));
		$name    = sanitize_file_name($request->get_param('name') ?? 'download');

		if (empty($file_id)) {
			status_header(400);
			exit;
		}

		$access_token = Drivo_Auth::instance()->get_access_token();

		if (! $access_token) {
			status_header(401);
			exit;
		}

		$url = 'https://www.googleapis.com/drive/v3/files/' . $file_id . '?alt=media';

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
		header('Content-Disposition: attachment; filename="' . $name . '"');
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
			'folder_id'   => get_option('drivo_gallery_folder_id', ''),
			'folder_name' => get_option('drivo_gallery_folder_name', ''),
		));
	}

	/**
	 * POST /gallery/settings
	 *
	 * @param WP_REST_Request $request
	 * @return WP_REST_Response
	 */
	public function save_gallery_settings($request) {
		$folder_id = sanitize_text_field($request->get_param('folder_id'));

		if (empty($folder_id)) {
			return new WP_Error('drivo_missing_folder', __('folder_id is required.', 'chillers-drive-gallery-for-google-drive'), array('status' => 400));
		}

		update_option('drivo_gallery_folder_id', $folder_id);
		update_option('drivo_gallery_folder_name', sanitize_text_field($request->get_param('folder_name') ?? ''));

		return rest_ensure_response(array('saved' => true, 'folder_id' => $folder_id));
	}

	/**
	 * GET /browser/settings
	 *
	 * @return WP_REST_Response
	 */
	public function get_browser_settings() {
		return rest_ensure_response(array(
			'folder_id'   => get_option('drivo_browser_folder_id', ''),
			'folder_name' => get_option('drivo_browser_folder_name', ''),
		));
	}

	/**
	 * POST /browser/settings
	 *
	 * @param WP_REST_Request $request
	 * @return WP_REST_Response
	 */
	public function save_browser_settings($request) {
		$folder_id = sanitize_text_field($request->get_param('folder_id'));

		if (empty($folder_id)) {
			return new WP_Error('drivo_missing_folder', __('folder_id is required.', 'chillers-drive-gallery-for-google-drive'), array('status' => 400));
		}

		update_option('drivo_browser_folder_id', $folder_id);
		update_option('drivo_browser_folder_name', sanitize_text_field($request->get_param('folder_name') ?? ''));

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
			'folder_browser_view'     => get_user_meta($user_id, 'drivo_folder_browser_view', true) ?: 'grid',
			'gallery_view'            => get_user_meta($user_id, 'drivo_gallery_view', true) ?: 'grid',
			'file_browser_view'       => get_user_meta($user_id, 'drivo_file_browser_view', true) ?: 'grid',
			'gallery_block_view'      => get_user_meta($user_id, 'drivo_gallery_block_view', true) ?: 'grid',
			'file_browser_block_view' => get_user_meta($user_id, 'drivo_file_browser_block_view', true) ?: 'grid',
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

			$value = sanitize_text_field($value);

			if (! in_array($value, array('grid', 'list'), true)) {
				$value = 'grid';
			}

			update_user_meta($user_id, 'drivo_' . $key, $value);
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
			'mode' => get_option('drivo_display_mode', ''),
		));
	}

	/**
	 * POST /settings/display-mode
	 *
	 * @param WP_REST_Request $request
	 * @return WP_REST_Response
	 */
	public function save_display_mode($request) {
		$mode = sanitize_text_field($request->get_param('mode'));

		if (! in_array($mode, array('block', 'shortcode'), true)) {
			return new WP_Error('drivo_invalid_mode', __('Invalid display mode.', 'chillers-drive-gallery-for-google-drive'), array('status' => 400));
		}

		update_option('drivo_display_mode', $mode);

		return rest_ensure_response(array('mode' => $mode));
	}
}
