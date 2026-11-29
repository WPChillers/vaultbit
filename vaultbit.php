<?php

/**
 * Plugin Name:       VaultBit for Google Drive
 * Plugin URI:        https://wpchillers.com/vaultbit
 * Description:       Connect Google Drive with WordPress. Display files and folders as galleries, file browsers, and more.
 * Version:           1.1.1
 * Requires at least: 6.0
 * Requires PHP:      7.4
 * Author:            WP Chillers
 * Author URI:        https://wpchillers.com
 * License:           GPL v2 or later
 * License URI:       https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain:       vaultbit-for-google-drive
 */

// Prevent direct file access
if (! defined('ABSPATH')) {
    exit;
}

// Plugin version
define('VAULTBIT_VERSION', '1.1.1');

// Plugin base file path
define('VAULTBIT_FILE', __FILE__);

// Plugin directory path
define('VAULTBIT_PATH', plugin_dir_path(__FILE__));

// Plugin directory URL
define('VAULTBIT_URL', plugin_dir_url(__FILE__));

// Plugin basename
define('VAULTBIT_BASENAME', plugin_basename(__FILE__));

/**
 * Load the main plugin class.
 */
require_once VAULTBIT_PATH . 'includes/class-vaultbit.php';

/**
 * Returns the main instance of VaultBit.
 *
 * @return VaultBit
 */
function vaultbit()
{
    return VaultBit::instance();
}

// Initialize the plugin
vaultbit();
