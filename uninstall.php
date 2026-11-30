<?php

/**
 * VaultBit Uninstall
 *
 * Runs when the plugin is deleted from WordPress admin.
 * Removes all plugin data from the database.
 *
 * @package VaultBit
 * @since   1.0.0
 */

// Only run if WordPress initiated the uninstall
if (! defined('WP_UNINSTALL_PLUGIN')) {
	exit;
}

global $wpdb;

// phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching -- Uninstall cleanup lookup by prefix; deletion uses delete_option().
$vaultbit_option_names = $wpdb->get_col(
	$wpdb->prepare(
		"SELECT option_name FROM {$wpdb->options} WHERE option_name LIKE %s",
		$wpdb->esc_like('vaultbit_') . '%'
	)
);
foreach ($vaultbit_option_names as $vaultbit_option_name) {
	delete_option($vaultbit_option_name);
}

// phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching -- Uninstall cleanup lookup by prefix; deletion uses delete_transient().
$vaultbit_transient_names = $wpdb->get_col(
	$wpdb->prepare(
		"SELECT option_name FROM {$wpdb->options} WHERE option_name LIKE %s",
		$wpdb->esc_like('_transient_vaultbit_') . '%'
	)
);
foreach ($vaultbit_transient_names as $vaultbit_option_name) {
	if (0 !== strpos($vaultbit_option_name, '_transient_timeout_')) {
		delete_transient(substr($vaultbit_option_name, strlen('_transient_')));
	}
}

foreach (array(
	'vaultbit_folder_browser_view',
	'vaultbit_gallery_view',
	'vaultbit_file_browser_view',
	'vaultbit_gallery_block_view',
	'vaultbit_file_browser_block_view',
) as $vaultbit_meta_key) {
	delete_metadata('user', 0, $vaultbit_meta_key, '', true);
}