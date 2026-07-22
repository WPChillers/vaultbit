<?php

/**
 * Drivo Gallery Class
 *
 * Handles the gallery shortcode and block rendering.
 * Fetches images from Google Drive and outputs HTML gallery.
 *
 * Shortcode usage: [drivo_gallery folder_id="FOLDER_ID"]
 *
 * @package Drivo
 * @since   1.0.0
 */

// Prevent direct file access
if (! defined('ABSPATH')) {
	exit;
}

class Drivo_Gallery {

	/**
	 * Single instance of the class.
	 *
	 * @var Drivo_Gallery|null
	 */
	private static $instance = null;

	/**
	 * Returns the single instance of the class.
	 *
	 * @return Drivo_Gallery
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
		add_shortcode('drivo_gallery', array($this, 'render_shortcode'));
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
				'limit'       => 50,
				'columns'     => 3,
				'_from_block' => '',
			),
			$atts,
			'drivo_gallery'
		);

		// Show warning if block mode is active (skip if called from block renderer)
		if (get_option('drivo_display_mode') === 'block' && empty($atts['_from_block'])) {
			return '<div class="drivo-mode-warning">⚠️ ' . esc_html(__('This shortcode is disabled because Drivo is set to Block mode. Please use the Drivo Gallery block instead, or switch to Shortcode mode in Drivo settings.', 'chillers-drive-gallery-for-google-drive')) . '</div>';
		}

		if (empty($atts['folder_id'])) {
			return $this->render_error(__('Please provide a folder_id attribute.', 'chillers-drive-gallery-for-google-drive'));
		}

		if (! Drivo_Auth::instance()->is_connected()) {
			return $this->render_error(__('Google Drive is not connected.', 'chillers-drive-gallery-for-google-drive'));
		}

		$images = Drivo_Drive::instance()->get_images(
			sanitize_text_field($atts['folder_id']),
			absint($atts['limit'])
		);

		if (is_wp_error($images)) {
			return $this->render_error($images->get_error_message());
		}

		if (empty($images)) {
			return $this->render_error(__('No images found in this folder.', 'chillers-drive-gallery-for-google-drive'));
		}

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
		$gallery_id = 'drivo-gallery-' . wp_unique_id();

		ob_start();

		echo '<div class="drivo-gallery-wrap">';
		echo '<div id="' . esc_attr($gallery_id) . '" class="drivo-gallery" data-columns="' . esc_attr($atts['columns']) . '">';

		foreach ($images as $image) {
			$file_id = isset($image['id']) ? $image['id'] : '';

			if (empty($file_id)) {
				continue;
			}

			// Proxy image through WordPress to keep Google Drive files private
			$folder_id = sanitize_text_field($atts['folder_id']);
			$thumb_url = add_query_arg(
				array(
					'id'        => $file_id,
					'size'      => 400,
					'folder_id' => $folder_id,
				),
				rest_url('drivo/v1/drive/image')
			);
			$full_url  = add_query_arg(
				array(
					'id'        => $file_id,
					'size'      => 1600,
					'folder_id' => $folder_id,
				),
				rest_url('drivo/v1/drive/image')
			);

			echo '<div class="drivo-gallery__item">';
			echo '<a href="' . esc_url($full_url) . '" class="drivo-gallery__link" data-lightbox="' . esc_attr($gallery_id) . '" data-title="' . esc_attr($image['name']) . '">';
			echo '<img src="' . esc_url($thumb_url) . '" alt="' . esc_attr($image['name']) . '" class="drivo-gallery__img" loading="lazy" />';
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
		return '<div class="drivo-error">' . esc_html($message) . '</div>';
	}

	/**
	 * Enqueue frontend scripts and styles.
	 *
	 * Only loads on pages containing the drivo_gallery shortcode.
	 *
	 * @return void
	 */
	public function enqueue_assets() {
		global $post;

		if (! is_a($post, 'WP_Post') || ! has_shortcode($post->post_content, 'drivo_gallery')) {
			return;
		}

		wp_enqueue_style(
			'drivo-gallery',
			DRIVO_URL . 'public/css/gallery.css',
			array(),
			DRIVO_VERSION
		);

		wp_enqueue_script(
			'drivo-lightbox',
			DRIVO_URL . 'public/js/lightbox.js',
			array(),
			DRIVO_VERSION,
			true
		);

		wp_enqueue_script(
			'drivo-gallery',
			DRIVO_URL . 'public/js/gallery.js',
			array('drivo-lightbox'),
			DRIVO_VERSION,
			true
		);
	}
}
