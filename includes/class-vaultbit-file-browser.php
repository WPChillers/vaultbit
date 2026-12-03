<?php

/**
 * VaultBit File Browser Class
 *
 * Handles the file browser shortcode rendering.
 * Fetches files from Google Drive and outputs an interactive
 * file browser with list/grid toggle and download support.
 *
 * Shortcode usage: [vaultbit_browser folder_id="FOLDER_ID"]
 *
 * @package VaultBit
 * @since   1.0.0
 */

// Prevent direct file access
if (! defined('ABSPATH')) {
	exit;
}

class VaultBit_File_Browser {

	/**
	 * Single instance of the class.
	 *
	 * @var VaultBit_File_Browser|null
	 */
	private static $instance = null;

	/**
	 * Returns the single instance of the class.
	 *
	 * @return VaultBit_File_Browser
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
		$this->init_hooks();
	}

	/**
	 * Register hooks.
	 *
	 * @return void
	 */
	private function init_hooks() {
		add_shortcode('vaultbit_browser', array($this, 'render_shortcode'));
		add_action('wp_enqueue_scripts', array($this, 'enqueue_assets'));
	}

	/**
	 * Render the file browser shortcode.
	 *
	 * Accepts the following attributes:
	 * - folder_id: Google Drive folder ID (required)
	 * - limit: Max number of files to show (default: 50)
	 *
	 * @param array $atts Shortcode attributes.
	 * @return string HTML output.
	 */
	public function render_shortcode($atts) {
		$atts = shortcode_atts(
			array(
				'folder_id'   => '',
				'_from_block' => '',
			),
			$atts,
			'vaultbit_browser'
		);

		$display_mode = get_option('vaultbit_display_mode', '');

		// Show warning if block mode is active (skip if called from block renderer)
		if ('block' === $display_mode && empty($atts['_from_block'])) {
			return '<div class="vaultbit-mode-warning">⚠️ ' . esc_html(__('This shortcode is disabled because VaultBit is set to Block mode. Please use the VaultBit File Browser block instead, or switch to Shortcode mode in VaultBit settings.', 'vaultbit-for-google-drive')) . '</div>';
		}

		if ('shortcode' !== $display_mode && empty($atts['_from_block'])) {
			return $this->render_error(__('Select Shortcode mode in VaultBit settings to use this shortcode.', 'vaultbit-for-google-drive'));
		}

		if ('block' !== $display_mode && ! empty($atts['_from_block'])) {
			return '';
		}

		$saved_folder_id = (string) get_option('vaultbit_browser_folder_id', '');
		$folder_id = empty($atts['folder_id']) ? $saved_folder_id : sanitize_text_field($atts['folder_id']);

		if (empty($saved_folder_id) || empty($folder_id)) {
			return $this->render_error(__('Choose a File Browser folder in VaultBit settings first.', 'vaultbit-for-google-drive'));
		}

		if ($folder_id !== $saved_folder_id) {
			return $this->render_error(__('This shortcode can only display the configured File Browser folder.', 'vaultbit-for-google-drive'));
		}

		if (! VaultBit_Auth::instance()->is_connected()) {
			return $this->render_error(__('Google Drive is not connected.', 'vaultbit-for-google-drive'));
		}

		$drive = VaultBit_Drive::instance();
		$files = $drive->get_files($folder_id);

		if (is_wp_error($files)) {
			return $this->render_error($files->get_error_message());
		}

		if (empty($files)) {
			$folders = $drive->get_folders($folder_id);

			if (is_wp_error($folders)) {
				return $this->render_error($folders->get_error_message());
			}

			if (empty($folders)) {
				return $this->render_error(__('No files found in this folder.', 'vaultbit-for-google-drive'));
			}
		}

		return $this->render_browser($files, $folder_id);
	}

	/**
	 * Get a folder's display name, cached for 30 days.
	 *
	 * Avoids hitting the Google Drive API on every single page load just to
	 * show the root folder's name in the breadcrumb — folder names rarely
	 * change, so a long cache is safe and keeps this off the Drive API quota.
	 *
	 * @param string $folder_id Google Drive folder ID.
	 * @return string
	 */
	private function get_folder_name($folder_id) {
		$cache_key = 'vaultbit_folder_name_' . sanitize_key($folder_id);
		$cached    = get_transient($cache_key);

		if (false !== $cached) {
			return $cached;
		}

		$folder_meta = VaultBit_Drive::instance()->get_file($folder_id);
		$folder_name = (! is_wp_error($folder_meta) && ! empty($folder_meta['name'])) ? $folder_meta['name'] : __('Home', 'vaultbit-for-google-drive');

		set_transient($cache_key, $folder_name, 30 * DAY_IN_SECONDS);

		return $folder_name;
	}

	/**
	 * Render the file browser HTML.
	 *
	 * @param array  $files     Array of files from Google Drive.
	 * @param string $folder_id Root folder ID.
	 * @return string HTML output.
	 */
	private function render_browser($files, $folder_id) {
		$browser_id  = 'vaultbit-browser-' . wp_unique_id();
		$folder_name = $this->get_folder_name($folder_id);

		ob_start();
		echo '<div class="vaultbit-browser-wrap">';
		echo '<div id="' . esc_attr($browser_id) . '" class="vaultbit-browser" data-folder-id="' . esc_attr($folder_id) . '" data-root-folder-id="' . esc_attr($folder_id) . '" data-folder-name="' . esc_attr($folder_name) . '" data-rest-url="' . esc_url(rest_url('vaultbit/v1/')) . '" data-nonce="' . esc_attr(wp_create_nonce('wp_rest')) . '">';

		// Toolbar
		echo '<div class="vaultbit-browser__breadcrumb"></div>';
		echo '<div class="vaultbit-browser__toolbar">';
		echo '<input type="text" class="vaultbit-browser__search" placeholder="' . esc_attr__('Search files...', 'vaultbit-for-google-drive') . '" />';
		echo '<div class="vaultbit-browser__view-toggle">';
		echo '<button class="vaultbit-browser__view-btn vaultbit-browser__view-btn--active" data-view="list" aria-label="' . esc_attr__('List view', 'vaultbit-for-google-drive') . '">';
		echo '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>';
		echo '</button>';
		echo '<button class="vaultbit-browser__view-btn" data-view="grid" aria-label="' . esc_attr__('Grid view', 'vaultbit-for-google-drive') . '">';
		echo '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/></svg>';
		echo '</button>';
		echo '</div>';
		echo '</div>';

		// List view
		echo '<div class="vaultbit-browser__list vaultbit-browser__view vaultbit-browser__view--active">';
		echo '<div class="vaultbit-browser__list-header">';
		echo '<span>' . esc_html__('Name', 'vaultbit-for-google-drive') . '</span>';
		echo '<span>' . esc_html__('Type', 'vaultbit-for-google-drive') . '</span>';
		echo '<span>' . esc_html__('Size', 'vaultbit-for-google-drive') . '</span>';
		echo '<span>' . esc_html__('Actions', 'vaultbit-for-google-drive') . '</span>';
		echo '</div>';

		foreach ($files as $file) {
			$mime     = isset($file['mimeType']) ? $file['mimeType'] : '';
			$size     = isset($file['size']) ? $this->format_size($file['size']) : '—';
			$type     = $this->get_file_type_label($mime);
			$view_url = isset($file['webViewLink']) ? $file['webViewLink'] : '#';
			$dl_url   = '#';

			echo '<div class="vaultbit-browser__list-row" data-name="' . esc_attr(strtolower($file['name'])) . '">';
			echo '<span class="vaultbit-browser__file-name">';
			// phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- hardcoded SVG, no user input
			echo $this->get_file_icon($mime);
			echo esc_html($file['name']);
			echo '</span>';
			echo '<span class="vaultbit-browser__file-type">' . esc_html($type) . '</span>';
			echo '<span class="vaultbit-browser__file-size">' . esc_html($size) . '</span>';
			echo '<span class="vaultbit-browser__file-actions">';
			echo '<a href="' . esc_url($view_url) . '" target="_blank" rel="noopener noreferrer" class="vaultbit-browser__btn vaultbit-browser__btn--view" title="' . esc_attr__('Open', 'vaultbit-for-google-drive') . '">';
			echo '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>';
			echo '</a>';

			if ('#' !== $dl_url) {
				echo '<a href="' . esc_url($dl_url) . '" class="vaultbit-browser__btn vaultbit-browser__btn--download" title="' . esc_attr__('Download', 'vaultbit-for-google-drive') . '">';
				echo '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>';
				echo '</a>';
			}

			echo '</span>';
			echo '</div>';
		}

		echo '</div>';

		// Grid view
		echo '<div class="vaultbit-browser__grid vaultbit-browser__view">';

		foreach ($files as $file) {
			$mime     = isset($file['mimeType']) ? $file['mimeType'] : '';
			$view_url = isset($file['webViewLink']) ? $file['webViewLink'] : '#';
			$dl_url   = '#';

			echo '<div class="vaultbit-browser__grid-item" data-name="' . esc_attr(strtolower($file['name'])) . '">';
			echo '<div class="vaultbit-browser__grid-icon">';
			// phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- hardcoded SVG, no user input
			echo $this->get_file_icon($mime);
			echo '</div>';
			echo '<div class="vaultbit-browser__grid-name">' . esc_html($file['name']) . '</div>';
			echo '<div class="vaultbit-browser__grid-actions">';
			echo '<a href="' . esc_url($view_url) . '" target="_blank" rel="noopener noreferrer" class="vaultbit-browser__btn vaultbit-browser__btn--view" title="' . esc_attr__('Open', 'vaultbit-for-google-drive') . '">';
			echo '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>';
			echo '</a>';

			if ('#' !== $dl_url) {
				echo '<a href="' . esc_url($dl_url) . '" class="vaultbit-browser__btn vaultbit-browser__btn--download" title="' . esc_attr__('Download', 'vaultbit-for-google-drive') . '">';
				echo '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>';
				echo '</a>';
			}

			echo '</div>';
			echo '</div>';
		}

		echo '</div>';
		echo '</div>';
		echo '</div>';

		return ob_get_clean();
	}

	/**
	 * Get file icon SVG based on mime type.
	 * Hardcoded SVG — no user input involved.
	 *
	 * @param string $mime Mime type.
	 * @return string SVG HTML.
	 */
	private function get_file_icon($mime) {
		if (strpos($mime, 'image/') === 0) {
			$color = '#10b981';
			$path  = '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/>';
		} elseif (strpos($mime, 'video/') === 0) {
			$color = '#8b5cf6';
			$path  = '<polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2"/>';
		} elseif (strpos($mime, 'audio/') === 0) {
			$color = '#f59e0b';
			$path  = '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>';
		} elseif ($mime === 'application/pdf') {
			$color = '#ef4444';
			$path  = '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/>';
		} elseif (strpos($mime, 'spreadsheet') !== false || strpos($mime, 'excel') !== false) {
			$color = '#22c55e';
			$path  = '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="16" y2="17"/>';
		} elseif (strpos($mime, 'folder') !== false) {
			$color = '#d97706';
			$path  = '<path d="M10 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2h-8l-2-2z" fill="#d97706" stroke="none"/><rect x="2" y="8" width="20" height="12" rx="2" fill="#fbbf24" stroke="none"/>';
		} else {
			$color = '#6b7280';
			$path  = '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/>';
		}

		return '<svg class="vaultbit-file-icon" xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="' . esc_attr($color) . '" stroke-width="2" aria-hidden="true">' . $path . '</svg>';
	}

	/**
	 * Get human readable file type label.
	 *
	 * @param string $mime Mime type.
	 * @return string
	 */
	private function get_file_type_label($mime) {
		$types = array(
			'application/pdf'                                                          => __('PDF', 'vaultbit-for-google-drive'),
			'application/vnd.google-apps.document'                                    => __('Google Doc', 'vaultbit-for-google-drive'),
			'application/vnd.google-apps.spreadsheet'                                 => __('Google Sheet', 'vaultbit-for-google-drive'),
			'application/vnd.google-apps.presentation'                                => __('Google Slides', 'vaultbit-for-google-drive'),
			'application/vnd.openxmlformats-officedocument.wordprocessingml.document' => __('Word', 'vaultbit-for-google-drive'),
			'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'       => __('Excel', 'vaultbit-for-google-drive'),
			'application/vnd.openxmlformats-officedocument.presentationml.presentation' => __('PowerPoint', 'vaultbit-for-google-drive'),
			'application/zip'                                                          => __('ZIP', 'vaultbit-for-google-drive'),
		);

		if (isset($types[$mime])) {
			return $types[$mime];
		}

		if (strpos($mime, 'image/') === 0) {
			return __('Image', 'vaultbit-for-google-drive');
		}

		if (strpos($mime, 'video/') === 0) {
			return __('Video', 'vaultbit-for-google-drive');
		}

		if (strpos($mime, 'audio/') === 0) {
			return __('Audio', 'vaultbit-for-google-drive');
		}

		return __('File', 'vaultbit-for-google-drive');
	}

	/**
	 * Format file size in human readable format.
	 *
	 * @param int $bytes File size in bytes.
	 * @return string
	 */
	private function format_size($bytes) {
		if ($bytes >= 1073741824) {
			return number_format($bytes / 1073741824, 2) . ' GB';
		}
		if ($bytes >= 1048576) {
			return number_format($bytes / 1048576, 2) . ' MB';
		}
		if ($bytes >= 1024) {
			return number_format($bytes / 1024, 2) . ' KB';
		}
		return $bytes . ' B';
	}

	/**
	 * Render an error message.
	 *
	 * @param string $message Error message.
	 * @return string HTML output.
	 */
	private function render_error($message) {
		if (! current_user_can('manage_options')) {
			return '';
		}

		return '<div class="vaultbit-error">' . esc_html($message) . '</div>';
	}

	/**
	 * Enqueue frontend scripts and styles.
	 *
	 * Only loads on pages containing the vaultbit_browser shortcode.
	 *
	 * @return void
	 */
	public function enqueue_assets() {
		global $post;

		if (! is_a($post, 'WP_Post')
			|| (! has_shortcode($post->post_content, 'vaultbit_browser') && ! has_block('vaultbit/file-browser', $post))) {
			return;
		}

		wp_enqueue_style(
			'vaultbit-browser',
			VAULTBIT_URL . 'public/css/browser.css',
			array(),
			filemtime(VAULTBIT_PATH . 'public/css/browser.css')
		);

		wp_enqueue_script(
			'vaultbit-browser',
			VAULTBIT_URL . 'public/js/browser.js',
			array('wp-i18n'),
			filemtime(VAULTBIT_PATH . 'public/js/browser.js'),
			true
		);
		wp_set_script_translations('vaultbit-browser', 'vaultbit-for-google-drive');

		wp_localize_script(
			'vaultbit-browser',
			'vaultbitData',
			array(
				'restUrl' => rest_url('vaultbit/v1/'),
				'nonce'   => wp_create_nonce('wp_rest'),
			)
		);
	}
}
