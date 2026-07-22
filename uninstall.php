<?php

/**
 * Drivo Uninstall
 *
 * Runs when the plugin is deleted from WordPress admin.
 * Removes all plugin data from the database.
 *
 * @package Drivo
 * @since   1.0.0
 */

// Only run if WordPress initiated the uninstall
if (! defined('WP_UNINSTALL_PLUGIN')) {
	exit;
}

// Delete all plugin options
delete_option('drivo_google_tokens');
delete_option('drivo_oauth_state');
delete_option('drivo_display_mode');
delete_option('drivo_gallery_folder_id');
delete_option('drivo_gallery_folder_name');
delete_option('drivo_browser_folder_id');
delete_option('drivo_browser_folder_name');

// Delete all user meta
$drivo_users = get_users(array('fields' => 'ID'));

foreach ($drivo_users as $drivo_user_id) {
	delete_user_meta($drivo_user_id, 'drivo_folder_browser_view');
	delete_user_meta($drivo_user_id, 'drivo_gallery_view');
	delete_user_meta($drivo_user_id, 'drivo_file_browser_view');
	delete_user_meta($drivo_user_id, 'drivo_gallery_block_view');
	delete_user_meta($drivo_user_id, 'drivo_file_browser_block_view');
}