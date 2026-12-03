<?php

/**
 * VaultBit Gallery Class
 *
 * Handles the gallery shortcode and block rendering.
 * Fetches images from Google Drive and outputs HTML gallery.
 *
 * Shortcode usage: [vaultbit_gallery folder_id="FOLDER_ID"]
 *
 * @package VaultBit
 * @since   1.0.0
 */

// Prevent direct file access
if (! defined('ABSPATH')) {
	exit;
}

class VaultBit_Gallery {

	/**
	 * Single instance of the class.
	 *
	 * @var VaultBit_Gallery|null
	 */
	private static $instance = null;

	/**
	 * Returns the single instance of the class.
	 *
	 * @return VaultBit_Gallery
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
		add_shortcode('vaultbit_gallery', array($this, 'render_shortcode'));
		add_action('wp_enqueue_scripts', array($this, 'enqueue_assets'));
	}

	/**
	 * Render the gallery shortcode.
	 *
	 * Accepts the following attributes:
	 * - folder_id: Google Drive folder ID (required)
	 * - limit: Max number of images to show (default: 50)
	 * - columns: Number of columns (default: 3)
	 *
	 * @param array $atts Shortcode attributes.
	 * @return string HTML output.
	 */
	public function render_shortcode($atts) {
		$atts = shortcode_atts(
			array(
				'folder_id'   => '',
				'columns'     => 3,
				'_from_block' => '',
			),
			$atts,
			'vaultbit_gallery'
		);

		$display_mode = get_option('vaultbit_display_mode', '');

		// Show warning if block mode is active (skip if called from block renderer)
		if ('block' === $display_mode && empty($atts['_from_block'])) {
			return '<div class="vaultbit-mode-warning">⚠️ ' . esc_html(__('This shortcode is disabled because VaultBit is set to Block mode. Please use the VaultBit Gallery block instead, or switch to Shortcode mode in VaultBit settings.', 'vaultbit-for-google-drive')) . '</div>';
		}

		if ('shortcode' !== $display_mode && empty($atts['_from_block'])) {
			return $this->render_error(__('Select Shortcode mode in VaultBit settings to use this shortcode.', 'vaultbit-for-google-drive'));
		}

		if ('block' !== $display_mode && ! empty($atts['_from_block'])) {
			return '';
		}

		$saved_folder_id = (string) get_option('vaultbit_gallery_folder_id', '');
		$folder_id = empty($atts['folder_id']) ? $saved_folder_id : sanitize_text_field($atts['folder_id']);

		if (empty($saved_folder_id) || empty($folder_id)) {
			return $this->render_error(__('Choose a Gallery folder in VaultBit settings first.', 'vaultbit-for-google-drive'));
		}

		if ($folder_id !== $saved_folder_id) {
			return $this->render_error(__('This shortcode can only display the configured Gallery folder.', 'vaultbit-for-google-drive'));
		}

		if (! VaultBit_Auth::instance()->is_connected()) {
			return $this->render_error(__('Google Drive is not connected.', 'vaultbit-for-google-drive'));
		}

		$images = VaultBit_Drive::instance()->get_images($folder_id);

		if (is_wp_error($images)) {
			return $this->render_error($images->get_error_message());
		}

		if (empty($images)) {
			return $this->render_error(__('No images found in this folder.', 'vaultbit-for-google-drive'));
		}

		$atts['folder_id'] = $folder_id;
		return $this->render_gallery($images, $atts);
	}

	/**
	 * Render the gallery HTML.
	 *
	 * @param array $images Array of image files from Google Drive.
	 * @param array $atts   Shortcode attributes.
	 * @return string HTML output.
	 */
	private function render_gallery($images, $atts) {
		$gallery_id = 'vaultbit-gallery-' . wp_unique_id();

		ob_start();

		echo '<div class="vaultbit-gallery-wrap">';
		echo '<div id="' . esc_attr($gallery_id) . '" class="vaultbit-gallery" data-columns="' . esc_attr($atts['columns']) . '">';

		foreach ($images as $image) {
			$file_id = isset($image['id']) ? $image['id'] : '';

			if (empty($file_id)) {
				continue;
			}

			// Proxy image through WordPress to keep Google Drive files private
			$folder_id = sanitize_text_field($atts['folder_id']);
			// Long-lived token so cached gallery pages keep working.
			$access = VaultBit_API::instance()->create_public_access_token($file_id, $folder_id, 'image', DAY_IN_SECONDS);
			$thumb_url = add_query_arg(
				array(
					'id'        => $file_id,
					'size'      => 400,
					'folder_id' => $folder_id,
					'access'    => $access,
				),
				rest_url('vaultbit/v1/drive/image')
			);
			$full_url  = add_query_arg(
				array(
					'id'        => $file_id,
					'size'      => 1600,
					'folder_id' => $folder_id,
					'access'    => $access,
				),
				rest_url('vaultbit/v1/drive/image')
			);

			echo '<div class="vaultbit-gallery__item">';
			echo '<a href="' . esc_url($full_url) . '" class="vaultbit-gallery__link" data-lightbox="' . esc_attr($gallery_id) . '" data-title="' . esc_attr($image['name']) . '">';
			echo '<img src="' . esc_url($thumb_url) . '" alt="' . esc_attr($image['name']) . '" class="vaultbit-gallery__img" loading="lazy" />';
			echo '</a>';
			echo '</div>';
		}

		echo '</div>';
		echo '</div>';

		return ob_get_clean();
	}

	/**
	 * Render an error message.
	 *
	 * @param string $message Error message to display.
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
	 * Only loads on pages containing the vaultbit_gallery shortcode.
	 *
	 * @return void
	 */
	public function enqueue_assets() {
		global $post;

		if (! is_a($post, 'WP_Post')
			|| (! has_shortcode($post->post_content, 'vaultbit_gallery') && ! has_block('vaultbit/gallery', $post))) {
			return;
		}

		wp_enqueue_style(
			'vaultbit-gallery',
			VAULTBIT_URL . 'public/css/gallery.css',
			array(),
			VAULTBIT_VERSION
		);

		wp_enqueue_script(
			'vaultbit-lightbox',
			VAULTBIT_URL . 'public/js/lightbox.js',
			array('wp-i18n'),
			VAULTBIT_VERSION,
			true
		);
		wp_set_script_translations('vaultbit-lightbox', 'vaultbit-for-google-drive');

		wp_enqueue_script(
			'vaultbit-gallery',
			VAULTBIT_URL . 'public/js/gallery.js',
			array('vaultbit-lightbox'),
			VAULTBIT_VERSION,
			true
		);
	}
}
