<?php

/**
 * Drivo Admin Class
 *
 * Handles everything related to the WordPress admin area.
 * Registers the admin menu, enqueues assets for the React settings UI,
 * and sets up the REST API namespace for admin communication.
 *
 * @package Drivo
 * @since   1.0.0
 */

// Prevent direct file access
if (! defined('ABSPATH')) {
	exit;
}

class Drivo_Admin {

	/**
	 * Single instance of the class.
	 *
	 * @var Drivo_Admin|null
	 */
	private static $instance = null;

	/**
	 * The slug used for the admin menu page.
	 *
	 * @var string
	 */
	private $menu_slug = 'drivo';

	/**
	 * Returns the single instance of the class.
	 *
	 * @return Drivo_Admin
	 */
	public static function instance() {
		if (is_null(self::$instance)) {
			self::$instance = new self();
		}
		return self::$instance;
	}

	/**
	 * Constructor.
	 *
	 * Registers all admin-related WordPress hooks.
	 */
	private function __construct() {
		$this->init_hooks();
	}

	/**
	 * Register admin hooks.
	 *
	 * @return void
	 */
	private function init_hooks() {
		add_action('admin_menu', array($this, 'register_menu'));
		add_action('admin_enqueue_scripts', array($this, 'enqueue_assets'));

		// Inject deactivate modal JS on plugins page
		add_action('admin_enqueue_scripts', array($this, 'enqueue_deactivate_modal'));

		add_filter(
			'plugin_action_links_' . DRIVO_BASENAME,
			array($this, 'add_settings_link')
		);
	}

	/**
	 * Register the admin menu and submenu pages.
	 *
	 * @return void
	 */
	public function register_menu() {
		add_menu_page(
			__('Drivo', 'chillers-drive-gallery-for-google-drive'),
			__('Drivo', 'chillers-drive-gallery-for-google-drive'),
			'manage_options',
			$this->menu_slug,
			array($this, 'render_app'),
			'dashicons-cloud',
			58
		);
	}

	/**
	 * Render the admin page container.
	 *
	 * @return void
	 */
	public function render_app() {
		echo '<div id="drivo-admin-app"></div>';
	}

	/**
	 * Enqueue admin scripts and styles for the React app.
	 *
	 * @param string $hook The current admin page hook suffix.
	 * @return void
	 */
	public function enqueue_assets($hook) {
		if (strpos($hook, $this->menu_slug) === false) {
			return;
		}

		$build_path = DRIVO_PATH . 'admin/app/build/';
		$build_url  = DRIVO_URL . 'admin/app/build/';

		if (! file_exists($build_path . 'index.js')) {
			return;
		}

		$asset_file = include $build_path . 'index.asset.php';

		wp_enqueue_script(
			'drivo-admin-app',
			$build_url . 'index.js',
			$asset_file['dependencies'],
			$asset_file['version'],
			true
		);

		wp_enqueue_style(
			'drivo-admin-tailwind',
			$build_url . 'index.css',
			array(),
			$asset_file['version']
		);

		wp_enqueue_style(
			'drivo-admin-app',
			$build_url . 'style-index.css',
			array('drivo-admin-tailwind'),
			$asset_file['version']
		);

		wp_localize_script(
			'drivo-admin-app',
			'drivoAdminData',
			array(
				'ajaxUrl'     => admin_url('admin-ajax.php'),
				'restUrl'     => rest_url('drivo/v1/'),
				'nonce'       => wp_create_nonce('wp_rest'),
				'version'     => DRIVO_VERSION,
				'pluginUrl'   => DRIVO_URL,
				'displayMode' => get_option('drivo_display_mode', ''),
			)
		);
	}

	/**
	 * Enqueue deactivate modal script on plugins page only.
	 *
	 * @param string $hook Current admin page hook.
	 * @return void
	 */
	public function enqueue_deactivate_modal($hook) {
		if ('plugins.php' !== $hook) {
			return;
		}

		wp_enqueue_script(
			'drivo-deactivate-modal',
			DRIVO_URL . 'admin/js/deactivate-modal.js',
			array('jquery'),
			DRIVO_VERSION,
			true
		);

		wp_localize_script(
			'drivo-deactivate-modal',
			'drivoDeactivate',
			array(
				'restUrl'  => rest_url('drivo/v1/'),
				'nonce'    => wp_create_nonce('wp_rest'),
				'pluginId' => DRIVO_BASENAME,
			)
		);
	}

	/**
	 * Add a "Settings" link on the Plugins list page.
	 * Also adds custom ID to deactivate link for JS interception.
	 *
	 * @param array $links Existing plugin action links.
	 * @return array Modified plugin action links.
	 */
	public function add_settings_link($links) {
		$settings_link = sprintf(
			'<a href="%s">%s</a>',
			admin_url('admin.php?page=' . $this->menu_slug),
			__('Settings', 'chillers-drive-gallery-for-google-drive')
		);

		array_unshift($links, $settings_link);

		// Add custom ID to deactivate link for JS interception
		if (isset($links['deactivate'])) {
			$links['deactivate'] = str_replace(
				'<a ',
				'<a id="drivo-deactivate-link" ',
				$links['deactivate']
			);
		}

		return $links;
	}
}
