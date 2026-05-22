<?php
/**
 * Plugin Name: HM Block Advanced Background
 * Plugin URI:  https://github.com/humanmade/hm-block-advanced-background
 * Description: Stacked CSS background layers and backdrop blur for WordPress group blocks.
 * Version:     __VERSION__
 * Author:      Human Made
 * Author URI:  https://humanmade.com
 * License:     GPL-2.0+
 * Text Domain: hm-block-advanced-background
 */

namespace HM\Block\AdvancedBackground;

// Exit if accessed directly.
if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

define( 'HM_BLOCK_ADVANCED_BACKGROUND_VERSION', '__VERSION__' );
define( 'HM_BLOCK_ADVANCED_BACKGROUND_PATH', plugin_dir_path( __FILE__ ) );
define( 'HM_BLOCK_ADVANCED_BACKGROUND_URL', plugin_dir_url( __FILE__ ) );

require_once HM_BLOCK_ADVANCED_BACKGROUND_PATH . 'inc/render.php';

/**
 * Initialise the plugin.
 */
function init() : void {
	add_action( 'enqueue_block_editor_assets', __NAMESPACE__ . '\\enqueue_editor_assets' );
	add_filter( 'render_block_core/group', __NAMESPACE__ . '\\render_advanced_background', 30, 2 );
	add_filter( 'render_block_core/group', __NAMESPACE__ . '\\render_backdrop_blur', 30, 2 );
	add_filter( 'block_type_metadata', __NAMESPACE__ . '\\filter_block_type_metadata' );
}

add_action( 'init', __NAMESPACE__ . '\\init' );

/**
 * Enqueue the editor extension script.
 */
function enqueue_editor_assets() : void {
	$asset = require HM_BLOCK_ADVANCED_BACKGROUND_PATH . 'build/index.asset.php';

	wp_enqueue_script(
		'hm-block-advanced-background-editor',
		HM_BLOCK_ADVANCED_BACKGROUND_URL . 'build/index.js',
		$asset['dependencies'],
		$asset['version'],
		[ 'in_footer' => false ]
	);
}
