<?php
/**
 * Render filters and metadata for HM Block Advanced Background.
 */

namespace HM\Block\AdvancedBackground;

/**
 * Disable WP Core's native group background support so it doesn't conflict
 * with our custom multi-background controls. Can be opted out via filter.
 *
 * @param array $metadata Block type metadata.
 * @return array
 */
function filter_block_type_metadata( array $metadata ) : array {
	if ( $metadata['name'] !== 'core/group' ) {
		return $metadata;
	}

	if ( apply_filters( 'hm_block_advanced_background/disable_core_background', true ) ) {
		$metadata['supports']['background'] = false;
	}

	return $metadata;
}

/**
 * Convert a side keyword + optional CSS offset into a single background-position
 * component.
 *
 *  left/top     + offset  →  <offset>              (offset from that edge)
 *  right/bottom + offset  →  calc(100% - <offset>)
 *  center       + offset  →  calc(50% + <offset>)
 *  any side   (no offset) →  the keyword itself
 *
 * @param string $side   One of: left, center, right, top, bottom.
 * @param string $offset Optional CSS length (may be empty).
 * @return string
 */
function bg_resolve_position( string $side, string $offset ) : string {
	if ( $offset === '' ) {
		return $side === 'center' ? '50%' : $side;
	}
	if ( $side === 'center' ) {
		return "calc(50% + {$offset})";
	}
	if ( $side === 'left' || $side === 'top' ) {
		return $offset;
	}
	return "calc(100% - {$offset})"; // right / bottom
}

/**
 * Inject multi-background CSS into group blocks.
 *
 * Reads the `backgrounds` array attribute registered by the editor extension.
 * Each layer may have: image.url, size, positionX/Y, repeat, fixed.
 * Appends CSS multiple-background shorthand to the element's inline style —
 * first layer is topmost, subsequent layers are behind it.
 *
 * @param string $block_content The block HTML.
 * @param array  $parsed_block  The parsed block data.
 * @return string
 */
function render_advanced_background( string $block_content, array $parsed_block ) : string {
	$attrs       = $parsed_block['attrs'] ?? [];
	$backgrounds = $attrs['backgrounds'] ?? [];

	if ( ! is_array( $backgrounds ) || empty( $backgrounds ) ) {
		return $block_content;
	}

	$layers = [];
	foreach ( $backgrounds as $bg ) {
		if ( ! is_array( $bg ) || empty( $bg['image']['url'] ) ) {
			continue;
		}
		$layers[] = [
			'url'           => $bg['image']['url'],
			'size'          => $bg['size'] ?? 'auto',
			'positionXSide' => $bg['positionXSide'] ?? 'left',
			'positionX'     => $bg['positionX'] ?? '',
			'positionYSide' => $bg['positionYSide'] ?? 'top',
			'positionY'     => $bg['positionY'] ?? '',
			'repeat'        => $bg['repeat'] ?? 'no-repeat',
			'fixed'         => ! empty( $bg['fixed'] ),
		];
	}

	if ( empty( $layers ) ) {
		return $block_content;
	}

	$tags = new \WP_HTML_Tag_Processor( $block_content );
	if ( ! $tags->next_tag() ) {
		return $block_content;
	}

	$valid_repeat = [ 'no-repeat', 'repeat', 'repeat-x', 'repeat-y' ];
	$images       = [];
	$sizes        = [];
	$positions    = [];
	$repeats      = [];
	$attachments  = [];

	foreach ( $layers as $layer ) {
		$images[]      = "url('" . esc_url( $layer['url'] ) . "')";
		$size          = trim( (string) ( $layer['size'] ?? 'auto' ) );
		$sizes[]       = $size ?: 'auto';
		$valid_x_sides = [ 'left', 'center', 'right' ];
		$valid_y_sides = [ 'top', 'center', 'bottom' ];
		$x_side        = sanitize_text_field( (string) ( $layer['positionXSide'] ?? 'left' ) );
		$y_side        = sanitize_text_field( (string) ( $layer['positionYSide'] ?? 'top' ) );
		$x_side        = in_array( $x_side, $valid_x_sides, true ) ? $x_side : 'left';
		$y_side        = in_array( $y_side, $valid_y_sides, true ) ? $y_side : 'top';
		$pos_x         = sanitize_text_field( (string) ( $layer['positionX'] ?? '' ) );
		$pos_y         = sanitize_text_field( (string) ( $layer['positionY'] ?? '' ) );
		$positions[]   = bg_resolve_position( $x_side, $pos_x ) . ' ' . bg_resolve_position( $y_side, $pos_y );
		$repeats[]     = in_array( $layer['repeat'], $valid_repeat, true ) ? $layer['repeat'] : 'no-repeat';
		$attachments[] = $layer['fixed'] ? 'fixed' : 'scroll';
	}

	$style  = $tags->get_attribute( 'style' ) ?? '';
	$style .= ';background-image:' . implode( ', ', $images );
	$style .= ';background-size:' . implode( ', ', $sizes );
	$style .= ';background-position:' . implode( ', ', $positions );
	$style .= ';background-repeat:' . implode( ', ', $repeats );
	$style .= ';background-attachment:' . implode( ', ', $attachments );

	$tags->set_attribute( 'style', ltrim( $style, ';' ) );

	return (string) $tags;
}

/**
 * Inject backdrop-filter blur into group blocks.
 *
 * @param string $block_content The block HTML.
 * @param array  $parsed_block  The parsed block data.
 * @return string
 */
function render_backdrop_blur( string $block_content, array $parsed_block ) : string {
	$blur = absint( $parsed_block['attrs']['backdropBlur'] ?? 0 );
	if ( $blur < 1 ) {
		return $block_content;
	}

	$tags = new \WP_HTML_Tag_Processor( $block_content );
	if ( ! $tags->next_tag() ) {
		return $block_content;
	}

	$existing_style = $tags->get_attribute( 'style' ) ?? '';
	$tags->set_attribute(
		'style',
		ltrim( $existing_style . ';backdrop-filter:blur(' . $blur . 'px);-webkit-backdrop-filter:blur(' . $blur . 'px)', ';' )
	);

	return (string) $tags;
}
