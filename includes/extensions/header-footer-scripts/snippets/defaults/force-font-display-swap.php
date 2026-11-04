<?php

/**
 * Snippet Name: Force Font Display Swap
 * Description: Forces all fonts to use font-display: swap for better performance
 * Category: Performance
 */

add_filter('wp_theme_json_data_theme', 'force_swap_font_display_theme_json');
add_filter('wp_theme_json_data_user', 'force_swap_font_display_theme_json');

function force_swap_font_display_theme_json($theme_json)
{
    $data = $theme_json->get_data();

    if (! empty($data['settings']['typography']['fontFamilies'])) {
        foreach ($data['settings']['typography']['fontFamilies'] as $origin => $families) {
            foreach ($families as $index => $family) {
                if (! empty($family['fontFace'])) {
                    foreach ($family['fontFace'] as $face_index => $face) {
                        $data['settings']['typography']['fontFamilies'][$origin][$index]['fontFace'][$face_index]['fontDisplay'] = 'swap';
                    }
                }
            }
        }
        return $theme_json->update_with($data);
    }

    return $theme_json;
}
