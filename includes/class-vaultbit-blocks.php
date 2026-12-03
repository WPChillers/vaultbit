<?php

/**
 * VaultBit Blocks Class
 *
 * Handles registration and server-side rendering of Gutenberg blocks.
 * Each block is registered using block.json metadata.
 *
 * @package VaultBit
 * @since   1.0.0
 */

// Prevent direct file access
if (! defined('ABSPATH')) {
	exit;
}

class VaultBit_Blocks {

	/**
	 * Single instance of the class.
	 *
	 * @var VaultBit_Blocks|null
	 */
	private static $instance = null;

	/**
	 * Returns the single instance of the class.
	 *
	 * @return VaultBit_Blocks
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
	 * Registers all block-related WordPress hooks.
	 */
	private function __construct() {
		$this->init_hooks();
	}

	/**
	 * Register block hooks.
	 *
	 * @return void
	 */
	private function init_hooks() {
		add_action('init', array($this, 'register_blocks'), 20);
		add_filter('pre_render_block', array($this, 'suppress_blocks_outside_block_mode'), 10, 2);
	}

	/**
	 * Prevent saved block fallback markup from running when Block mode is inactive.
	 *
	 * @param string|null $pre_render   Existing pre-rendered block content.
	 * @param array       $parsed_block Parsed block data.
	 * @return string|null
	 */
	public function suppress_blocks_outside_block_mode($pre_render, $parsed_block) {
		if ('block' === get_option('vaultbit_display_mode', '')
			|| empty($parsed_block['blockName'])
			|| ! in_array($parsed_block['blockName'], array('vaultbit/gallery', 'vaultbit/file-browser'), true)) {
			return $pre_render;
		}

		return '';
	}

	/**
	 * Register all VaultBit Gutenberg blocks.
	 *
	 * Uses block.json metadata for registration.
	 * Only registers blocks when display mode is set to 'block'.
	 * Server-side render callback handles frontend output.
	 *
	 * @return void
	 */
	public function register_blocks() {
		// Only register blocks if display mode is set to block
		$mode = get_option('vaultbit_display_mode', '');

		if ('block' !== $mode) {
			return;
		}

		// Gallery block
		$gallery_block = register_block_type(
			wp_normalize_path(VAULTBIT_PATH . 'blocks/gallery'),
			array(
				'render_callback' => array($this, 'render_gallery_block'),
			)
		);
		$this->set_block_script_translations($gallery_block);

		// File Browser block
		$file_browser_block = register_block_type(
			wp_normalize_path(VAULTBIT_PATH . 'blocks/file-browser'),
			array(
				'render_callback' => array($this, 'render_file_browser_block'),
			)
		);
		$this->set_block_script_translations($file_browser_block);
	}

	/**
	 * Register WordPress translation files for each block editor script.
	 *
	 * @param WP_Block_Type|false $block Registered block type.
	 * @return void
	 */
	private function set_block_script_translations($block) {
		if (! $block || empty($block->editor_script_handles)) {
			return;
		}

		foreach ($block->editor_script_handles as $handle) {
			wp_set_script_translations($handle, 'vaultbit-for-google-drive');
		}
	}

	/**
	 * Render the Gallery block on the frontend.
	 *
	 * Uses the Gallery folder saved in the settings, so only that folder can be published,
	 * then delegates rendering to the shortcode handler.
	 *
	 * @param array $attributes Block attributes saved in the editor.
	 * @return string Rendered HTML output.
	 */
	public function render_gallery_block($attributes) {
		$folder_id = (string) get_option('vaultbit_gallery_folder_id', '');

		return do_shortcode('[vaultbit_gallery folder_id="' . esc_attr($folder_id) . '" _from_block="1"]');
	}

	/**
	 * Render the File Browser block on the frontend.
	 *
	 * Delegates rendering to the shortcode handler so that
	 * block output and shortcode output are always in sync.
	 *
	 * @param array $attributes Block attributes saved in the editor.
	 * @return string Rendered HTML output.
	 */
	public function render_file_browser_block($attributes) {
		$folder_id = (string) get_option('vaultbit_browser_folder_id', '');

		return do_shortcode('[vaultbit_browser folder_id="' . esc_attr($folder_id) . '" _from_block="1"]');
	}
}
