<?php

/**
 * Render the tab block.
 *
 * @param array     $attributes Block attributes.
 * @param string    $content Block content.
 * @param WP_Block  $block Block instance.
 *
 * @package         PDM Blocks
 */

if (! defined('ABSPATH')) {
    exit; // Exit if accessed directly.
}

require_once dirname(__DIR__, 2) . '/includes/blocks/tabs/helpers.php';

$ids = pdm_tabs_get_tab_ids($attributes);

$wrapper_attributes = get_block_wrapper_attributes([
    // The panel and the tab button must not share an id: `-panel` pairs with the
    // button's `-tab` id (or its custom anchor) so aria-controls/aria-labelledby resolve correctly.
    'id' => esc_attr($ids['panelId']),
    'class' => esc_attr('pdm-tab-content'),
    'role' => "tabpanel",
    'tabindex' => "0",
    'data-wp-bind--hidden' => "!state.isActive",
    'aria-labelledby' => esc_attr($ids['buttonId'])
]);
?>
<div <?php echo wp_kses_data($wrapper_attributes); ?>>
    <?php echo $content; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped
    ?>
</div>