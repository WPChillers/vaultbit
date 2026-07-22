<?php

/**
 * Main Drivo Plugin Class
 *
 * Acts as the central hub of the plugin. Loads all dependencies,
 * registers hooks, and initializes sub-components using a singleton pattern.
 *
 * @package Drivo
 * @since   1.0.0
 */

// Prevent direct file access
if (! defined('ABSPATH')) {
	exit;
}

class Drivo {

	/**
	 * Single instance of the class.
	 *
	 * Ensures only one instance of Drivo is loaded at any time.
	 *
	 * @var Drivo|null
	 */
	private static $instance = null;

	/**
	 * Returns the single instance of the class.
	 *
	 * If no instance exists, it creates one. This is the Singleton pattern —
	 * it prevents multiple instances of the plugin running at the same time.
	 *
	 * @return Drivo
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
		require_once DRIVO_PATH . 'includes/class-drivo-admin.php';
		require_once DRIVO_PATH . 'includes/class-drivo-auth.php';
		require_once DRIVO_PATH . 'includes/class-drivo-api.php';
		require_once DRIVO_PATH . 'includes/class-drivo-drive.php';
		require_once DRIVO_PATH . 'includes/class-drivo-gallery.php';
		require_once DRIVO_PATH . 'includes/class-drivo-file-browser.php';
		require_once DRIVO_PATH . 'includes/class-drivo-blocks.php';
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
		register_activation_hook(DRIVO_FILE, array($this, 'activate'));

		// Register plugin deactivation hook
		register_deactivation_hook(DRIVO_FILE, array($this, 'deactivate'));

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
		// Set a flag so we can redirect to welcome/setup page after activation
		set_transient('drivo_activation_redirect', true, 30);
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
		delete_transient('drivo_activation_redirect');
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
		Drivo_Admin::instance();
		Drivo_Auth::instance();
		Drivo_API::instance();
		Drivo_Drive::instance();
		Drivo_Gallery::instance();
		Drivo_File_Browser::instance();
		Drivo_Blocks::instance();
	}
}
