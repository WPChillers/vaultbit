<?php

/**
 * VaultBit Google Drive Class
 *
 * Handles all communication with the Google Drive API.
 * Fetches files, folders, and thumbnails.
 * Used by Gallery, File Browser, and other modules.
 *
 * @package VaultBit
 * @since   1.0.0
 */

// Prevent direct file access
if (! defined('ABSPATH')) {
	exit;
}

class VaultBit_Drive {

	/**
	 * Single instance of the class.
	 *
	 * @var VaultBit_Drive|null
	 */
	private static $instance = null;

	/**
	 * Google Drive API base URL.
	 *
	 * @var string
	 */
	private $api_base = 'https://www.googleapis.com/drive/v3';

	/**
	 * Returns the single instance of the class.
	 *
	 * @return VaultBit_Drive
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
	}

	/**
	 * Get files from a Google Drive folder.
	 *
	 * Fetches all files inside a given folder ID.
	 * Optionally filter by mime type (e.g. images only).
	 *
	 * @param string $folder_id   The Google Drive folder ID.
	 * @param string $mime_filter Optional mime type filter.
	 * @param int    $limit       Max number of files to return.
	 * @return array|WP_Error Array of files or WP_Error on failure.
	 */
	public function get_files($folder_id, $mime_filter = '', $limit = 0) {
		$access_token = $this->get_access_token();

		if (! $access_token) {
			return new WP_Error('vaultbit_not_connected', __('Google Drive is not connected.', 'vaultbit-for-google-drive'));
		}

		// Sanitize folder ID before using in query
		$folder_id = sanitize_text_field($folder_id);
		if (! preg_match('/^[A-Za-z0-9_-]{1,256}$/D', $folder_id)) {
			return new WP_Error('vaultbit_invalid_folder', __('Invalid Google Drive folder ID.', 'vaultbit-for-google-drive'));
		}

		// Build query — list files inside the folder
		$query = sprintf("'%s' in parents and trashed = false", $folder_id);

		// Add mime type filter if provided
		if (! empty($mime_filter)) {
			$mime_filter = sanitize_text_field($mime_filter);
			$query      .= sprintf(" and mimeType contains '%s'", $mime_filter);
		}

		$page_size = $limit > 0 ? min(absint($limit), 1000) : 1000;
		$files = array();
		$page_token = '';

		do {
			$params = array(
				'q'        => $query,
				'pageSize' => $page_size,
				'fields'   => 'nextPageToken,files(id,name,mimeType,thumbnailLink,webViewLink,imageMediaMetadata,size,createdTime)',
				'orderBy'  => 'name',
			);
			if ($page_token) {
				$params['pageToken'] = $page_token;
			}

			$response = wp_remote_get(
				$this->api_base . '/files?' . http_build_query($params),
				array(
					'headers' => array('Authorization' => 'Bearer ' . $access_token),
					'timeout' => 15,
				)
			);

			if (is_wp_error($response) || 200 !== wp_remote_retrieve_response_code($response)) {
				return new WP_Error('vaultbit_api_error', __('Unable to load Google Drive files.', 'vaultbit-for-google-drive'));
			}

			$body = json_decode(wp_remote_retrieve_body($response), true);
			if (! is_array($body) || isset($body['error'])) {
				return new WP_Error('vaultbit_api_error', __('Unable to load Google Drive files.', 'vaultbit-for-google-drive'));
			}

			$page_files = isset($body['files']) && is_array($body['files']) ? $body['files'] : array();
			$files = array_merge($files, $page_files);
			$page_token = isset($body['nextPageToken']) ? $body['nextPageToken'] : '';
		} while ($page_token && (0 === $limit || count($files) < absint($limit)));

		$files = $limit > 0 ? array_slice($files, 0, absint($limit)) : $files;
		$cache_key = 'vaultbit_drive_file_metadata_' . md5($folder_id);
		$cached_files = array();

		foreach ($files as $file) {
			if (! empty($file['id']) && 0 === strpos($file['mimeType'] ?? '', 'image/')
				&& ! empty($file['thumbnailLink'])) {
				$cached_files[$file['id']] = array(
					'id'            => $file['id'],
					'mimeType'      => $file['mimeType'],
					'thumbnailLink' => $file['thumbnailLink'],
				);
			}
		}

		set_transient($cache_key, $cached_files, 5 * MINUTE_IN_SECONDS);

		return $files;
	}

	/**
	 * Get image files from a Google Drive folder.
	 *
	 * Wrapper around get_files() that filters for images only.
	 *
	 * @param string $folder_id The Google Drive folder ID.
	 * @param int    $limit     Optional maximum number of images to return.
	 * @return array|WP_Error
	 */
	public function get_images($folder_id, $limit = 0) {
		return $this->get_files($folder_id, 'image/', $limit);
	}

	/**
	 * Get folders from Google Drive.
	 *
	 * Fetches folders either from root or inside a parent folder.
	 * Used by the folder picker in the admin UI.
	 *
	 * @param string $parent_id Parent folder ID. Defaults to 'root'.
	 * @return array|WP_Error
	 */
	public function get_folders($parent_id = 'root') {
		$access_token = $this->get_access_token();

		if (! $access_token) {
			return new WP_Error('vaultbit_not_connected', __('Google Drive is not connected.', 'vaultbit-for-google-drive'));
		}

		// Sanitize parent ID before using in query
		$parent_id = sanitize_text_field($parent_id);
		if ('root' !== $parent_id && ! preg_match('/^[A-Za-z0-9_-]{1,256}$/D', $parent_id)) {
			return new WP_Error('vaultbit_invalid_folder', __('Invalid Google Drive folder ID.', 'vaultbit-for-google-drive'));
		}

		$query = sprintf(
			"'%s' in parents and mimeType = 'application/vnd.google-apps.folder' and trashed = false",
			$parent_id
		);

		$params = array(
			'q'        => $query,
			'pageSize' => 100,
			'fields'   => 'files(id,name,mimeType)',
			'orderBy'  => 'name',
		);

		$url = $this->api_base . '/files?' . http_build_query($params);

		$response = wp_remote_get(
			$url,
			array(
				'headers' => array(
					'Authorization' => 'Bearer ' . $access_token,
				),
				'timeout' => 15,
			)
		);

		if (is_wp_error($response) || 200 !== wp_remote_retrieve_response_code($response)) {
			return new WP_Error('vaultbit_api_error', __('Unable to load Google Drive folders.', 'vaultbit-for-google-drive'));
		}

		$body = json_decode(wp_remote_retrieve_body($response), true);

		if (! is_array($body) || isset($body['error'])) {
			return new WP_Error('vaultbit_api_error', __('Unable to load Google Drive folders.', 'vaultbit-for-google-drive'));
		}

		return isset($body['files']) ? $body['files'] : array();
	}

	/**
	 * Get a single file's details.
	 *
	 * @param string $file_id   The Google Drive file ID.
	 * @param string $parent_id Optional parent folder ID for cached file metadata.
	 * @return array|WP_Error
	 */
	public function get_file($file_id, $parent_id = '') {
		$access_token = $this->get_access_token();

		if (! $access_token) {
			return new WP_Error('vaultbit_not_connected', __('Google Drive is not connected.', 'vaultbit-for-google-drive'));
		}

		// Sanitize file ID
		$file_id = sanitize_text_field($file_id);
		if (! preg_match('/^[A-Za-z0-9_-]{1,256}$/D', $file_id)) {
			return new WP_Error('vaultbit_invalid_file', __('Invalid Google Drive file ID.', 'vaultbit-for-google-drive'));
		}

		if ($parent_id && preg_match('/^[A-Za-z0-9_-]{1,256}$/D', $parent_id)) {
			$cached_files = get_transient('vaultbit_drive_file_metadata_' . md5($parent_id));
			if (is_array($cached_files) && isset($cached_files[$file_id])) {
				return $cached_files[$file_id];
			}
		}

		$params = array(
			'fields' => 'id,name,mimeType,parents,thumbnailLink,webContentLink,webViewLink,imageMediaMetadata,size,createdTime',
		);

		$url = $this->api_base . '/files/' . $file_id . '?' . http_build_query($params);

		$response = wp_remote_get(
			$url,
			array(
				'headers' => array(
					'Authorization' => 'Bearer ' . $access_token,
				),
				'timeout' => 15,
			)
		);

		if (is_wp_error($response) || 200 !== wp_remote_retrieve_response_code($response)) {
			return new WP_Error('vaultbit_api_error', __('Unable to load Google Drive file details.', 'vaultbit-for-google-drive'));
		}

		$body = json_decode(wp_remote_retrieve_body($response), true);

		if (! is_array($body) || isset($body['error'])) {
			return new WP_Error('vaultbit_api_error', __('Unable to load Google Drive file details.', 'vaultbit-for-google-drive'));
		}

		return $body;
	}

	/**
	 * Get a valid access token.
	 *
	 * Delegates to VaultBit_Auth to get a fresh token,
	 * refreshing automatically if expired.
	 *
	 * @return string|false
	 */
	private function get_access_token() {
		return VaultBit_Auth::instance()->get_access_token();
	}
}
