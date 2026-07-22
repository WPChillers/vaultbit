<?php

/**
 * Drivo Google Drive Class
 *
 * Handles all communication with the Google Drive API.
 * Fetches files, folders, and thumbnails.
 * Used by Gallery, File Browser, and other modules.
 *
 * @package Drivo
 * @since   1.0.0
 */

// Prevent direct file access
if (! defined('ABSPATH')) {
	exit;
}

class Drivo_Drive {

	/**
	 * Single instance of the class.
	 *
	 * @var Drivo_Drive|null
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
	 * @return Drivo_Drive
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
	public function get_files($folder_id, $mime_filter = '', $limit = 50) {
		$access_token = $this->get_access_token();

		if (! $access_token) {
			return new WP_Error('drivo_not_connected', __('Google Drive is not connected.', 'chillers-drive-gallery-for-google-drive'));
		}

		// Sanitize folder ID before using in query
		$folder_id = sanitize_text_field($folder_id);

		// Build query — list files inside the folder
		$query = sprintf("'%s' in parents and trashed = false", $folder_id);

		// Add mime type filter if provided
		if (! empty($mime_filter)) {
			$mime_filter = sanitize_text_field($mime_filter);
			$query      .= sprintf(" and mimeType contains '%s'", $mime_filter);
		}

		$params = array(
			'q'        => $query,
			'pageSize' => absint($limit),
			'fields'   => 'files(id,name,mimeType,thumbnailLink,webContentLink,webViewLink,imageMediaMetadata,size,createdTime)',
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

		if (is_wp_error($response)) {
			return $response;
		}

		$body = json_decode(wp_remote_retrieve_body($response), true);

		// Handle API errors
		if (isset($body['error'])) {
			$message = isset($body['error']['message']) ? $body['error']['message'] : __('Google Drive API error.', 'chillers-drive-gallery-for-google-drive');
			return new WP_Error('drivo_api_error', $message);
		}

		return isset($body['files']) ? $body['files'] : array();
	}

	/**
	 * Get image files from a Google Drive folder.
	 *
	 * Wrapper around get_files() that filters for images only.
	 *
	 * @param string $folder_id The Google Drive folder ID.
	 * @param int    $limit     Max number of images to return.
	 * @return array|WP_Error
	 */
	public function get_images($folder_id, $limit = 50) {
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
			return new WP_Error('drivo_not_connected', __('Google Drive is not connected.', 'chillers-drive-gallery-for-google-drive'));
		}

		// Sanitize parent ID before using in query
		$parent_id = sanitize_text_field($parent_id);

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

		if (is_wp_error($response)) {
			return $response;
		}

		$body = json_decode(wp_remote_retrieve_body($response), true);

		if (isset($body['error'])) {
			$message = isset($body['error']['message']) ? $body['error']['message'] : __('Google Drive API error.', 'chillers-drive-gallery-for-google-drive');
			return new WP_Error('drivo_api_error', $message);
		}

		return isset($body['files']) ? $body['files'] : array();
	}

	/**
	 * Get a single file's details.
	 *
	 * @param string $file_id The Google Drive file ID.
	 * @return array|WP_Error
	 */
	public function get_file($file_id) {
		$access_token = $this->get_access_token();

		if (! $access_token) {
			return new WP_Error('drivo_not_connected', __('Google Drive is not connected.', 'chillers-drive-gallery-for-google-drive'));
		}

		// Sanitize file ID
		$file_id = sanitize_text_field($file_id);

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

		if (is_wp_error($response)) {
			return $response;
		}

		$body = json_decode(wp_remote_retrieve_body($response), true);

		if (isset($body['error'])) {
			$message = isset($body['error']['message']) ? $body['error']['message'] : __('Google Drive API error.', 'chillers-drive-gallery-for-google-drive');
			return new WP_Error('drivo_api_error', $message);
		}

		return $body;
	}

	/**
	 * Get a valid access token.
	 *
	 * Delegates to Drivo_Auth to get a fresh token,
	 * refreshing automatically if expired.
	 *
	 * @return string|false
	 */
	private function get_access_token() {
		return Drivo_Auth::instance()->get_access_token();
	}
}
