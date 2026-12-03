<?php

/**
 * VaultBit Admin Class
 *
 * Handles everything related to the WordPress admin area.
 * Registers the admin menu, enqueues assets for the React settings UI,
 * and sets up the REST API namespace for admin communication.
 *
 * @package VaultBit
 * @since   1.0.0
 */

// Prevent direct file access
if (! defined('ABSPATH')) {
	exit;
}

class VaultBit_Admin {

	/**
	 * Single instance of the class.
	 *
	 * @var VaultBit_Admin|null
	 */
	private static $instance = null;

	/**
	 * The slug used for the admin menu page.
	 *
	 * @var string
	 */
	private $menu_slug = 'vaultbit';

	/**
	 * Returns the single instance of the class.
	 *
	 * @return VaultBit_Admin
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
		add_action('wp_dashboard_setup', array($this, 'register_dashboard_widget'));
		add_action('admin_enqueue_scripts', array($this, 'enqueue_assets'));

		// Inject deactivate modal JS on plugins page
		add_action('admin_enqueue_scripts', array($this, 'enqueue_deactivate_modal'));

		add_filter(
			'plugin_action_links_' . VAULTBIT_BASENAME,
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
			__('VaultBit', 'vaultbit-for-google-drive'),
			__('VaultBit', 'vaultbit-for-google-drive'),
			'manage_options',
			$this->menu_slug,
			array($this, 'render_app'),
			VAULTBIT_URL . 'assets/vaultbit-menu-icon.svg',
			58
		);
	}

	/**
	 * Add a VaultBit shortcut widget to the WordPress Dashboard.
	 *
	 * @return void
	 */
	public function register_dashboard_widget() {
		if (! current_user_can('manage_options')) {
			return;
		}

		wp_add_dashboard_widget(
			'vaultbit_dashboard_widget',
			__('VaultBit for Google Drive', 'vaultbit-for-google-drive'),
			array($this, 'render_dashboard_widget')
		);
	}

	/**
	 * Render the VaultBit Dashboard widget.
	 *
	 * @return void
	 */
	public function render_dashboard_widget() {
		echo '<div class="vaultbit-dashboard-widget" style="display:flex;align-items:center;gap:16px;">';
		echo '<img src="' . esc_url(VAULTBIT_URL . 'assets/vaultbit-icon-transparent.svg') . '" alt="" width="64" height="64" aria-hidden="true" />';
		echo '<div>';
		echo '<p>' . esc_html(__('Manage your Google Drive integration and gallery settings.', 'vaultbit-for-google-drive')) . '</p>';
		echo '<a class="button button-primary" href="' . esc_url(admin_url('admin.php?page=' . $this->menu_slug)) . '">' . esc_html(__('Open VaultBit', 'vaultbit-for-google-drive')) . '</a>';
		echo '</div>';
		echo '</div>';
	}

	/**
	 * Render the admin page container.
	 *
	 * @return void
	 */
	public function render_app() {
		echo '<div id="vaultbit-admin-app"></div>';
	}

	/**
	 * Enqueue admin scripts and styles for the React app.
	 *
	 * @param string $hook The current admin page hook suffix.
	 * @return void
	 */
	public function enqueue_assets($hook) {
		if ('toplevel_page_' . $this->menu_slug !== $hook) {
			return;
		}

		$build_path = VAULTBIT_PATH . 'admin/app/build/';
		$build_url  = VAULTBIT_URL . 'admin/app/build/';

		if (! file_exists($build_path . 'index.js')) {
			return;
		}

		$asset_file = include $build_path . 'index.asset.php';

		wp_enqueue_script(
			'vaultbit-admin-app',
			$build_url . 'index.js',
			$asset_file['dependencies'],
			$asset_file['version'],
			true
		);
		wp_set_script_translations('vaultbit-admin-app', 'vaultbit-for-google-drive');

		wp_enqueue_style(
			'vaultbit-admin-tailwind',
			$build_url . 'index.css',
			array(),
			$asset_file['version']
		);

		wp_enqueue_style(
			'vaultbit-admin-app',
			$build_url . 'style-index.css',
			array('vaultbit-admin-tailwind'),
			$asset_file['version']
		);

		wp_localize_script(
			'vaultbit-admin-app',
			'vaultbitAdminData',
			array(
				'restUrl'     => rest_url('vaultbit/v1/'),
				'nonce'       => wp_create_nonce('wp_rest'),
				'version'     => VAULTBIT_VERSION,
				'pluginUrl'   => VAULTBIT_URL,
				'displayMode' => get_option('vaultbit_display_mode', ''),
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
			'vaultbit-deactivate-modal',
			VAULTBIT_URL . 'admin/js/deactivate-modal.js',
			array('jquery', 'wp-i18n'),
			VAULTBIT_VERSION,
			true
		);
		wp_set_script_translations('vaultbit-deactivate-modal', 'vaultbit-for-google-drive');

		wp_localize_script(
			'vaultbit-deactivate-modal',
			'vaultbitDeactivate',
			array(
				'restUrl'  => rest_url('vaultbit/v1/'),
				'nonce'    => wp_create_nonce('wp_rest'),
				'pluginId' => VAULTBIT_BASENAME,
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
			__('Settings', 'vaultbit-for-google-drive')
		);

		array_unshift($links, $settings_link);

		// Add custom ID to deactivate link for JS interception
		if (isset($links['deactivate'])) {
			$links['deactivate'] = str_replace(
				'<a ',
				'<a id="vaultbit-deactivate-link" ',
				$links['deactivate']
			);
		}

		return $links;
	}
}
