<?php

/**
 * Plugin Name:       Drivo
 * Plugin URI:        https://wpchillers.com/drivo
 * Description:       Connect Google Drive with WordPress. Display files and folders as galleries, file browsers, and more.
 * Version:           1.1.1
 * Requires at least: 6.0
 * Requires PHP:      7.4
 * Author:            WP Chillers
 * Author URI:        https://wpchillers.com
 * License:           GPL v2 or later
 * License URI:       https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain:       chillers-drive-gallery-for-google-drive
 */

// Prevent direct file access
if (! defined('ABSPATH')) {
    exit;
}

// Plugin version
define('DRIVO_VERSION', '1.1.1');

// Plugin base file path
define('DRIVO_FILE', __FILE__);

// Plugin directory path
define('DRIVO_PATH', plugin_dir_path(__FILE__));

// Plugin directory URL
define('DRIVO_URL', plugin_dir_url(__FILE__));

// Plugin basename
define('DRIVO_BASENAME', plugin_basename(__FILE__));

/**
 * Load the main plugin class.
 */
require_once DRIVO_PATH . 'includes/class-drivo.php';

/**
 * Returns the main instance of Drivo.
 *
 * @return Drivo
 */
function drivo()
{
    return Drivo::instance();
}

// Initialize the plugin
drivo();
