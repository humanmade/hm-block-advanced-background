/**
 * HM Block Advanced Background — Editor Extension
 *
 * Provides two controls on the core/group block's Styles panel:
 *
 * 1. Multi-layer background: add/remove image background layers with per-layer
 *    size, X/Y position, repeat, and fixed (parallax) options. PHP renders the
 *    CSS multiple-background shorthand as an inline style at request time.
 *
 * 2. Backdrop blur: RangeControl to set a `backdrop-filter: blur(Xpx)` value.
 *    PHP renders the inline style at request time.
 *
 * Note: this plugin disables WP Core's native group background support
 * (via filter_block_type_metadata in PHP) to avoid double-rendering.
 * This behaviour can be opted out via the `hm_block_advanced_background/disable_core_background` PHP filter.
 */

// eslint-disable-next-line import/no-extraneous-dependencies
import { useState } from '@wordpress/element';
import { addFilter } from '@wordpress/hooks';
import { createHigherOrderComponent } from '@wordpress/compose';
import {
	InspectorControls,
	MediaUpload,
	MediaUploadCheck,
} from '@wordpress/block-editor';
import {
	Button,
	PanelBody,
	RangeControl,
	SelectControl,
	TextControl,
	ToggleControl,
	// eslint-disable-next-line @wordpress/no-unsafe-wp-apis
	__experimentalUnitControl as UnitControl,
} from '@wordpress/components';
import { __ } from '@wordpress/i18n';

const SIZE_PRESETS = [ 'auto', 'contain', 'cover' ];

const SIZE_OPTIONS = [
	{ label: __( 'Auto', 'hm-block-advanced-background' ), value: 'auto' },
	{
		label: __( 'Contain', 'hm-block-advanced-background' ),
		value: 'contain',
	},
	{ label: __( 'Cover', 'hm-block-advanced-background' ), value: 'cover' },
	{
		label: __( 'Custom…', 'hm-block-advanced-background' ),
		value: '_custom',
	},
];

const REPEAT_OPTIONS = [
	{
		label: __( 'No repeat', 'hm-block-advanced-background' ),
		value: 'no-repeat',
	},
	{ label: __( 'Repeat', 'hm-block-advanced-background' ), value: 'repeat' },
	{
		label: __( 'Repeat X', 'hm-block-advanced-background' ),
		value: 'repeat-x',
	},
	{
		label: __( 'Repeat Y', 'hm-block-advanced-background' ),
		value: 'repeat-y',
	},
];

const POSITION_UNITS = [
	{ value: '%', label: '%', default: 50 },
	{ value: 'px', label: 'px', default: 0 },
	{ value: 'em', label: 'em', default: 0 },
	{ value: 'rem', label: 'rem', default: 0 },
	{ value: 'vw', label: 'vw', default: 0 },
	{ value: 'vh', label: 'vh', default: 0 },
];

const DEFAULT_BG = {
	image: null,
	size: 'auto',
	positionXSide: 'left',
	positionX: '',
	positionYSide: 'top',
	positionY: '',
	repeat: 'no-repeat',
	fixed: false,
};

// ── BackgroundPanel ───────────────────────────────────────────────────────────

function BackgroundPanel( { index, layer, onChange, onRemove } ) {
	const [ customMode, setCustomMode ] = useState(
		() => ! SIZE_PRESETS.includes( layer.size || 'auto' )
	);

	const url = layer.image?.url || '';
	const selectValue = customMode ? '_custom' : layer.size || 'auto';
	const title =
		index === 0
			? __( 'Background', 'hm-block-advanced-background' )
			: `${ __( 'Background', 'hm-block-advanced-background' ) } ${
					index + 1
			  }`;

	return (
		<PanelBody title={ title } initialOpen={ true }>
			<div
				style={ {
					marginBottom: '8px',
					display: 'flex',
					justifyContent: 'flex-end',
				} }
			>
				<Button variant="link" isDestructive onClick={ onRemove }>
					{ __( 'Remove layer', 'hm-block-advanced-background' ) }
				</Button>
			</div>

			<MediaUploadCheck>
				<MediaUpload
					onSelect={ ( media ) =>
						onChange( { image: { id: media.id, url: media.url } } )
					}
					allowedTypes={ [ 'image' ] }
					value={ layer.image?.id }
					render={ ( { open } ) => (
						<Button
							variant={ url ? 'secondary' : 'primary' }
							onClick={ open }
						>
							{ url
								? __(
										'Replace image',
										'hm-block-advanced-background'
								  )
								: __(
										'Select image',
										'hm-block-advanced-background'
								  ) }
						</Button>
					) }
				/>
			</MediaUploadCheck>

			{ url && (
				<>
					<div style={ { marginTop: '8px' } }>
						<Button
							variant="link"
							isDestructive
							style={ { marginLeft: '8px' } }
							onClick={ () => {
								setCustomMode( false );
								onChange( {
									image: null,
									size: 'auto',
									positionXSide: 'left',
									positionX: '',
									positionYSide: 'top',
									positionY: '',
									repeat: 'no-repeat',
									fixed: false,
								} );
							} }
						>
							{ __(
								'Remove image',
								'hm-block-advanced-background'
							) }
						</Button>
					</div>

					<div style={ { marginTop: '12px' } }>
						<SelectControl
							label={ __(
								'Size',
								'hm-block-advanced-background'
							) }
							value={ selectValue }
							options={ SIZE_OPTIONS }
							onChange={ ( val ) => {
								if ( val === '_custom' ) {
									setCustomMode( true );
								} else {
									setCustomMode( false );
									onChange( { size: val } );
								}
							} }
						/>
					</div>

					{ customMode && (
						<TextControl
							label={ __(
								'Custom size',
								'hm-block-advanced-background'
							) }
							value={ layer.size }
							placeholder="e.g. 50% auto"
							onChange={ ( val ) => onChange( { size: val } ) }
						/>
					) }

					<div style={ { marginTop: '12px' } }>
						<p
							style={ {
								margin: '0 0 4px',
								fontSize: '11px',
								fontWeight: 500,
								textTransform: 'uppercase',
								color: '#1e1e1e',
							} }
						>
							{ __( 'Position', 'hm-block-advanced-background' ) }
						</p>
						<div
							style={ {
								display: 'flex',
								gap: '8px',
								alignItems: 'flex-start',
							} }
						>
							<SelectControl
								label={ __(
									'X',
									'hm-block-advanced-background'
								) }
								value={ layer.positionXSide || 'left' }
								options={ [
									{
										label: __(
											'Left',
											'hm-block-advanced-background'
										),
										value: 'left',
									},
									{
										label: __(
											'Center',
											'hm-block-advanced-background'
										),
										value: 'center',
									},
									{
										label: __(
											'Right',
											'hm-block-advanced-background'
										),
										value: 'right',
									},
								] }
								onChange={ ( val ) =>
									onChange( { positionXSide: val } )
								}
								style={ { minWidth: '80px' } }
							/>
							<UnitControl
								label={ __(
									'Offset',
									'hm-block-advanced-background'
								) }
								value={ layer.positionX || '' }
								units={ POSITION_UNITS }
								onChange={ ( val ) =>
									onChange( { positionX: val } )
								}
							/>
						</div>
						<div
							style={ {
								display: 'flex',
								gap: '8px',
								alignItems: 'flex-start',
								marginTop: '8px',
							} }
						>
							<SelectControl
								label={ __(
									'Y',
									'hm-block-advanced-background'
								) }
								value={ layer.positionYSide || 'top' }
								options={ [
									{
										label: __(
											'Top',
											'hm-block-advanced-background'
										),
										value: 'top',
									},
									{
										label: __(
											'Center',
											'hm-block-advanced-background'
										),
										value: 'center',
									},
									{
										label: __(
											'Bottom',
											'hm-block-advanced-background'
										),
										value: 'bottom',
									},
								] }
								onChange={ ( val ) =>
									onChange( { positionYSide: val } )
								}
								style={ { minWidth: '80px' } }
							/>
							<UnitControl
								label={ __(
									'Offset',
									'hm-block-advanced-background'
								) }
								value={ layer.positionY || '' }
								units={ POSITION_UNITS }
								onChange={ ( val ) =>
									onChange( { positionY: val } )
								}
							/>
						</div>
					</div>

					<div style={ { marginTop: '12px' } }>
						<SelectControl
							label={ __(
								'Repeat',
								'hm-block-advanced-background'
							) }
							value={ layer.repeat || 'no-repeat' }
							options={ REPEAT_OPTIONS }
							onChange={ ( val ) => onChange( { repeat: val } ) }
						/>
					</div>

					<div style={ { marginTop: '4px' } }>
						<ToggleControl
							label={ __(
								'Fixed (parallax)',
								'hm-block-advanced-background'
							) }
							checked={ !! layer.fixed }
							onChange={ ( val ) => onChange( { fixed: val } ) }
						/>
					</div>
				</>
			) }

			{ ! url && (
				<p
					style={ {
						marginTop: '8px',
						color: '#757575',
						fontSize: '12px',
					} }
				>
					{ __(
						'Select an image to enable background controls.',
						'hm-block-advanced-background'
					) }
				</p>
			) }
		</PanelBody>
	);
}

// ── Preview CSS ───────────────────────────────────────────────────────────────

function resolvePositionValue( side, offset ) {
	if ( ! offset ) {
		return side === 'center' ? '50%' : side;
	}
	if ( side === 'center' ) {
		return `calc(50% + ${ offset })`;
	}
	if ( side === 'left' || side === 'top' ) {
		return offset;
	}
	return `calc(100% - ${ offset })`; // right / bottom
}

function buildPreviewCss( layers ) {
	if ( ! layers.length ) {
		return '';
	}
	const images = layers.map( ( l ) => `url('${ l.url }')` ).join( ', ' );
	const sizes = layers.map( ( l ) => l.size || 'auto' ).join( ', ' );
	const positions = layers
		.map( ( l ) => {
			const x = resolvePositionValue(
				l.positionXSide || 'left',
				l.positionX || ''
			);
			const y = resolvePositionValue(
				l.positionYSide || 'top',
				l.positionY || ''
			);
			return `${ x } ${ y }`;
		} )
		.join( ', ' );
	const repeats = layers.map( ( l ) => l.repeat || 'no-repeat' ).join( ', ' );
	const attachments = layers
		.map( ( l ) => ( l.fixed ? 'fixed' : 'scroll' ) )
		.join( ', ' );

	return [
		`background-image:${ images }`,
		`background-size:${ sizes }`,
		`background-position:${ positions }`,
		`background-repeat:${ repeats }`,
		`background-attachment:${ attachments }`,
	].join( ';' );
}

// ── Attribute registration ────────────────────────────────────────────────────

addFilter(
	'blocks.registerBlockType',
	'hm-block-advanced-background/attributes',
	( settings, name ) => {
		if ( name !== 'core/group' ) {
			return settings;
		}
		return {
			...settings,
			attributes: {
				...settings.attributes,
				backgrounds: { type: 'array', default: [] },
				backdropBlur: { type: 'number', default: 0 },
			},
		};
	}
);

// ── Editor controls HOC ───────────────────────────────────────────────────────

const withAdvancedBackgroundControls = createHigherOrderComponent(
	( BlockEdit ) => {
		return ( props ) => {
			if ( props.name !== 'core/group' ) {
				return <BlockEdit { ...props } />;
			}

			const { attributes, setAttributes, clientId } = props;
			const { backgrounds = [] } = attributes;
			const blur = attributes.backdropBlur ?? 0;

			const activeLayers = backgrounds
				.filter( ( l ) => l.image?.url )
				.map( ( l ) => ( { ...l, url: l.image.url } ) );
			const previewCss = buildPreviewCss( activeLayers );

			const updateLayer = ( index, changes ) => {
				setAttributes( {
					backgrounds: backgrounds.map( ( layer, i ) =>
						i === index ? { ...layer, ...changes } : layer
					),
				} );
			};

			const addLayer = () => {
				setAttributes( {
					backgrounds: [ ...backgrounds, { ...DEFAULT_BG } ],
				} );
			};

			const removeLayer = ( index ) => {
				setAttributes( {
					backgrounds: backgrounds.filter( ( _, i ) => i !== index ),
				} );
			};

			return (
				<>
					<BlockEdit { ...props } />

					{ previewCss && (
						<style>
							{ `.editor-styles-wrapper [data-block="${ clientId }"]{ ${ previewCss } }` }
						</style>
					) }

					{ blur > 0 && (
						<style data-block={ clientId }>{ `
							[data-block="${ clientId }"] {
								backdrop-filter: blur(${ blur }px);
								-webkit-backdrop-filter: blur(${ blur }px);
							}
						` }</style>
					) }

					<InspectorControls group="styles">
						{ backgrounds.map( ( layer, index ) => (
							<BackgroundPanel
								key={ index }
								index={ index }
								layer={ layer }
								onChange={ ( changes ) =>
									updateLayer( index, changes )
								}
								onRemove={ () => removeLayer( index ) }
							/>
						) ) }
						<div style={ { padding: '0 16px 16px' } }>
							<Button
								variant="secondary"
								onClick={ addLayer }
								style={ { width: '100%' } }
							>
								{ __(
									'Add Background Layer',
									'hm-block-advanced-background'
								) }
							</Button>
						</div>
						<PanelBody
							title={ __(
								'Backdrop blur',
								'hm-block-advanced-background'
							) }
							initialOpen={ false }
						>
							<RangeControl
								label={ __(
									'Blur amount (px)',
									'hm-block-advanced-background'
								) }
								value={ blur }
								onChange={ ( value ) =>
									setAttributes( {
										backdropBlur: value ?? 0,
									} )
								}
								min={ 0 }
								max={ 100 }
								allowReset
								resetFallbackValue={ 0 }
							/>
						</PanelBody>
					</InspectorControls>
				</>
			);
		};
	},
	'withAdvancedBackgroundControls'
);

addFilter(
	'editor.BlockEdit',
	'hm-block-advanced-background/controls',
	withAdvancedBackgroundControls
);
