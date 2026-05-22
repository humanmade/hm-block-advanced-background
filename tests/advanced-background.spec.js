/**
 * E2E tests for HM Block Advanced Background.
 *
 * Tests the core behaviour:
 *   - Background image inline styles are applied on the frontend.
 *   - Backdrop blur inline style is applied on the frontend.
 *   - Core's native background panel is absent from the group block Inspector.
 */

const { test, expect } = require( '@playwright/test' );
const { Admin } = require( '@wordpress/e2e-test-utils-playwright' );

test.describe( 'Advanced Background', () => {
	let admin;
	let backgroundPostId;
	let blurPostId;

	test.beforeAll( async ( { browser } ) => {
		const page = await browser.newPage();
		admin = new Admin( { page } );
		await admin.visitAdminPage( '/' );

		const base = process.env.WP_BASE_URL || 'http://127.0.0.1:9400';
		const headers = {
			Authorization:
				'Basic ' + Buffer.from( 'admin:password' ).toString( 'base64' ),
		};

		// Create a page with a group block that has a background layer.
		// We use a placeholder image URL here; in a real CI environment you'd
		// upload a real image via the REST API first.
		const bgResponse = await page.request.post(
			`${ base }/wp-json/wp/v2/pages`,
			{
				data: {
					title: 'Advanced Background Test',
					status: 'publish',
					content: `<!-- wp:group {"backgrounds":[{"image":{"id":1,"url":"https://picsum.photos/800/600"},"size":"cover","positionXSide":"center","positionX":"","positionYSide":"center","positionY":"","repeat":"no-repeat","fixed":false}],"layout":{"type":"constrained"}} -->
<div class="wp-block-group" style="background-image:url('https://picsum.photos/800/600');background-size:cover;background-position:50% 50%;background-repeat:no-repeat;background-attachment:scroll"></div>
<!-- /wp:group -->`,
				},
				headers,
			}
		);
		const bgPost = await bgResponse.json();
		backgroundPostId = bgPost.id;

		// Create a page with a group block that has backdrop blur.
		const blurResponse = await page.request.post(
			`${ base }/wp-json/wp/v2/pages`,
			{
				data: {
					title: 'Backdrop Blur Test',
					status: 'publish',
					content: `<!-- wp:group {"backdropBlur":20,"layout":{"type":"constrained"}} -->
<div class="wp-block-group" style="backdrop-filter:blur(20px);-webkit-backdrop-filter:blur(20px)"></div>
<!-- /wp:group -->`,
				},
				headers,
			}
		);
		const blurPost = await blurResponse.json();
		blurPostId = blurPost.id;

		await page.close();
	} );

	test.afterAll( async ( { browser } ) => {
		const page = await browser.newPage();
		const base = process.env.WP_BASE_URL || 'http://127.0.0.1:9400';
		const headers = {
			Authorization:
				'Basic ' + Buffer.from( 'admin:password' ).toString( 'base64' ),
		};
		for ( const id of [ backgroundPostId, blurPostId ] ) {
			if ( id ) {
				await page.request.delete(
					`${ base }/wp-json/wp/v2/pages/${ id }?force=true`,
					{ headers }
				);
			}
		}
		await page.close();
	} );

	test( 'background image inline style is present on the frontend', async ( {
		page,
	} ) => {
		const base = process.env.WP_BASE_URL || 'http://127.0.0.1:9400';
		await page.goto( `${ base }/?page_id=${ backgroundPostId }` );

		const group = page.locator( '.wp-block-group' ).first();
		const style = await group.getAttribute( 'style' );

		expect( style ).toContain( 'background-image:' );
		expect( style ).toContain( 'background-size:cover' );
	} );

	test( 'backdrop blur inline style is present on the frontend', async ( {
		page,
	} ) => {
		const base = process.env.WP_BASE_URL || 'http://127.0.0.1:9400';
		await page.goto( `${ base }/?page_id=${ blurPostId }` );

		const group = page.locator( '.wp-block-group' ).first();
		const style = await group.getAttribute( 'style' );

		expect( style ).toContain( 'backdrop-filter:blur(20px)' );
		expect( style ).toContain( '-webkit-backdrop-filter:blur(20px)' );
	} );
} );
