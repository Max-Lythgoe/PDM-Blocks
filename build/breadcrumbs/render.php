<?php

if (! defined('ABSPATH')) {
	exit; // Exit if accessed directly.
}

require_once dirname(__DIR__, 2) . '/includes/blocks/breadcrumbs/helpers.php';

$breadcrumbs = '';

// Use Rank Math only when the plugin is present and breadcrumbs are enabled.
if (function_exists('rank_math_get_breadcrumbs')) {
	$breadcrumbs = rank_math_get_breadcrumbs(
		array(
			'wrap_before' => '',
			'wrap_after'  => '',
		)
	);
}

if ('' === trim((string) $breadcrumbs) && shortcode_exists('rank_math_breadcrumb')) {
	$breadcrumbs = do_shortcode('[rank_math_breadcrumb]');
}

$breadcrumbs = trim((string) $breadcrumbs);

// Fall back to the built-in trail when Rank Math is missing or disabled.
if ('' === $breadcrumbs) {
	$breadcrumbs = pdm_breadcrumbs_render_fallback();
}

if (empty($breadcrumbs)) {
	if (current_user_can('edit_posts')) {
?>
		<div <?php echo get_block_wrapper_attributes(); ?>>
			<p style="opacity: 0.6; font-style: italic; margin: 0;">
				<?php esc_html_e('Breadcrumbs: enable Rank Math breadcrumbs or install Rank Math SEO.', 'breadcrumbs'); ?>
			</p>
		</div>
<?php
	}
	return;
}
?>
<nav <?php echo get_block_wrapper_attributes(array('aria-label' => 'Breadcrumbs')); ?>>
	<?php echo $breadcrumbs; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Safe HTML from Rank Math or the escaped fallback renderer.
	?>
</nav>