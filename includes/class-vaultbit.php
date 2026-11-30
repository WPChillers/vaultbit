<?php

/**
 * Main VaultBit Plugin Class
 *
 * Acts as the central hub of the plugin. Loads all dependencies,
 * registers hooks, and initializes sub-components using a singleton pattern.
 *
 * @package VaultBit
 * @since   1.0.0
 */

// Prevent direct file access
if (! defined('ABSPATH')) {
	exit;
}

class VaultBit {

	/**
	 * Single instance of the class.
	 *
	 * Ensures only one instance of VaultBit is loaded at any time.
	 *
	 * @var VaultBit|null
	 */
	private static $instance = null;

	/**
	 * Returns the single instance of the class.
	 *
	 * If no instance exists, it creates one. This is the Singleton pattern —
	 * it prevents multiple instances of the plugin running at the same time.
	 *
	 * @return VaultBit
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
	 * Runs once when the plugin initializes. Loads dependencies and
	 * registers all WordPress hooks.
	 */
	private function __construct() {
		$this->load_dependencies();
		$this->init_hooks();
	}

	/**
	 * Load required files.
	 *
	 * As we build more features, we will require new class files here.
	 * This keeps all dependency loading in one place.
	 *
	 * @return void
	 */
	private function load_dependencies() {
		require_once VAULTBIT_PATH . 'includes/class-vaultbit-admin.php';
		require_once VAULTBIT_PATH . 'includes/class-vaultbit-auth.php';
		require_once VAULTBIT_PATH . 'includes/class-vaultbit-api.php';
		require_once VAULTBIT_PATH . 'includes/class-vaultbit-drive.php';
		require_once VAULTBIT_PATH . 'includes/class-vaultbit-gallery.php';
		require_once VAULTBIT_PATH . 'includes/class-vaultbit-file-browser.php';
		require_once VAULTBIT_PATH . 'includes/class-vaultbit-blocks.php';
	}
	/**
	 * Register WordPress hooks.
	 *
	 * Hooks connect our plugin logic to WordPress core events.
	 * activation/deactivation hooks must be registered here.
	 *
	 * @return void
	 */
	private function init_hooks() {
		// Register plugin activation hook
		register_activation_hook(VAULTBIT_FILE, array($this, 'activate'));
		add_action('admin_init', array($this, 'maybe_redirect_after_activation'), 1);

		// Register plugin deactivation hook
		register_deactivation_hook(VAULTBIT_FILE, array($this, 'deactivate'));

		// Initialize admin on WordPress init
		add_action('init', array($this, 'init'));
	}

	/**
	 * Runs on plugin activation.
	 *
	 * Used to set default options, create DB tables, flush rewrite rules, etc.
	 * We will expand this as features are added.
	 *
	 * @return void
	 */
	public function activate() {
		// phpcs:ignore WordPress.Security.NonceVerification.Recommended -- Core bulk activation flag, presence check only.
		if (is_network_admin() || isset($_GET['activate-multi'])) {
			return;
		}

		set_transient('vaultbit_activation_redirect', true, 30);
	}

	/**
	 * Redirect to the plugin page once after a standard activation.
	 *
	 * @return void
	 */
	public function maybe_redirect_after_activation() {
		if (! get_transient('vaultbit_activation_redirect')) {
			return;
		}

		delete_transient('vaultbit_activation_redirect');

		if (is_network_admin() || ! current_user_can('manage_options') || wp_doing_ajax()) {
			return;
		}

		wp_safe_redirect(admin_url('admin.php?page=vaultbit'));
		exit;
	}

	/**
	 * Runs on plugin deactivation.
	 *
	 * Clean up temporary data. We do NOT delete settings here —
	 * that only happens on uninstall.
	 *
	 * @return void
	 */
	public function deactivate() {
		// Remove the activation redirect transient if it exists
		delete_transient('vaultbit_activation_redirect');
	}

	/**
	 * Initialize plugin components.
	 *
	 * Runs on WordPress 'init' hook. This is where we boot up
	 * the admin panel and other components.
	 *
	 * @return void
	 */
	public function init() {
		VaultBit_Admin::instance();
		VaultBit_Auth::instance();
		VaultBit_API::instance();
		VaultBit_Drive::instance();
		VaultBit_Gallery::instance();
		VaultBit_File_Browser::instance();
		VaultBit_Blocks::instance();
	}
}
