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

// Delete all plugin options
delete_option('vaultbit_google_tokens');
delete_option('vaultbit_oauth_state');
delete_option('vaultbit_display_mode');
delete_option('vaultbit_gallery_folder_id');
delete_option('vaultbit_gallery_folder_name');
delete_option('vaultbit_browser_folder_id');
delete_option('vaultbit_browser_folder_name');

// Delete all user meta
$vaultbit_users = get_users(array('fields' => 'ID'));

foreach ($vaultbit_users as $vaultbit_user_id) {
	delete_user_meta($vaultbit_user_id, 'vaultbit_folder_browser_view');
	delete_user_meta($vaultbit_user_id, 'vaultbit_gallery_view');
	delete_user_meta($vaultbit_user_id, 'vaultbit_file_browser_view');
	delete_user_meta($vaultbit_user_id, 'vaultbit_gallery_block_view');
	delete_user_meta($vaultbit_user_id, 'vaultbit_file_browser_block_view');
}