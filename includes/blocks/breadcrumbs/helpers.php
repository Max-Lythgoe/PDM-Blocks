<?php

/**
 * Helpers for the PDM Breadcrumbs Block fallback trail.
 *
 * Used when Rank Math SEO is not installed, or when Rank Math breadcrumbs
 * are disabled / return no output.
 *
 * @package PDM Blocks
 */

if (! defined('ABSPATH')) {
    exit; // Exit if accessed directly.
}

/**
 * Build the breadcrumb trail for the current request.
 *
 * @return array<int, array{name: string, url: string}>
 */
if (! function_exists('pdm_breadcrumbs_get_trail')) {
    function pdm_breadcrumbs_get_trail(): array
    {
        $items = [
            [
                'name' => __('Home', 'breadcrumbs'),
                'url'  => home_url('/'),
            ],
        ];

        // Front page: just "Home", marked as the current page.
        if (is_front_page()) {
            $items[0]['url'] = '';
            return $items;
        }

        // Blog posts index.
        if (is_home()) {
            $posts_page_id = (int) get_option('page_for_posts');
            $items[] = [
                'name' => $posts_page_id ? get_the_title($posts_page_id) : __('Blog', 'breadcrumbs'),
                'url'  => $posts_page_id ? get_permalink($posts_page_id) : '',
            ];
            pdm_breadcrumbs_add_paged($items);
            return $items;
        }

        // Search results.
        if (is_search()) {
            $items[] = [
                'name' => sprintf(
                    /* translators: %s: search query. */
                    __('Search results for “%s”', 'breadcrumbs'),
                    get_search_query()
                ),
                'url'  => '',
            ];
            pdm_breadcrumbs_add_paged($items);
            return $items;
        }

        // 404.
        if (is_404()) {
            $items[] = [
                'name' => __('404 Not Found', 'breadcrumbs'),
                'url'  => '',
            ];
            return $items;
        }

        // Archives.
        if (is_archive()) {
            if (function_exists('is_shop') && is_shop()) {
                $shop_id = function_exists('wc_get_page_id') ? (int) wc_get_page_id('shop') : 0;
                $items[] = [
                    'name' => $shop_id > 0 ? get_the_title($shop_id) : __('Shop', 'breadcrumbs'),
                    'url'  => $shop_id > 0 ? get_permalink($shop_id) : '',
                ];
                pdm_breadcrumbs_add_paged($items);
                return $items;
            }

            if (is_post_type_archive()) {
                $post_type = get_query_var('post_type');
                $post_type = is_array($post_type) ? reset($post_type) : $post_type;
                $post_type_object = $post_type ? get_post_type_object($post_type) : null;
                $items[] = [
                    'name' => $post_type_object ? $post_type_object->labels->name : wp_strip_all_tags(get_the_archive_title()),
                    'url'  => '',
                ];
                pdm_breadcrumbs_add_paged($items);
                return $items;
            }

            if (is_category() || is_tag() || is_tax()) {
                $term = get_queried_object();
                if ($term instanceof WP_Term) {
                    $ancestors = array_reverse(get_ancestors($term->term_id, $term->taxonomy, 'taxonomy'));
                    foreach ($ancestors as $ancestor_id) {
                        $ancestor = get_term($ancestor_id, $term->taxonomy);
                        if ($ancestor instanceof WP_Term && ! is_wp_error($ancestor)) {
                            $link = get_term_link($ancestor);
                            $items[] = [
                                'name' => $ancestor->name,
                                'url'  => is_wp_error($link) ? '' : $link,
                            ];
                        }
                    }
                    $items[] = [
                        'name' => $term->name,
                        'url'  => '',
                    ];
                }
                pdm_breadcrumbs_add_paged($items);
                return $items;
            }

            if (is_author()) {
                $author = get_queried_object();
                $items[] = [
                    'name' => $author instanceof WP_User ? $author->display_name : wp_strip_all_tags(get_the_archive_title()),
                    'url'  => '',
                ];
                pdm_breadcrumbs_add_paged($items);
                return $items;
            }

            if (is_date()) {
                $year  = (int) get_query_var('year');
                $month = (int) get_query_var('monthnum');
                $day   = (int) get_query_var('day');

                if ($year) {
                    if ($month) {
                        $month_label = date_i18n('F', mktime(0, 0, 0, $month, 1, $year));
                        if ($day) {
                            $items[] = ['name' => (string) $year, 'url' => get_year_link($year)];
                            $items[] = ['name' => $month_label, 'url' => get_month_link($year, $month)];
                            $items[] = ['name' => date_i18n('j F Y', mktime(0, 0, 0, $month, $day, $year)), 'url' => ''];
                        } else {
                            $items[] = ['name' => (string) $year, 'url' => get_year_link($year)];
                            $items[] = ['name' => $month_label, 'url' => ''];
                        }
                    } else {
                        $items[] = ['name' => (string) $year, 'url' => ''];
                    }
                }
                pdm_breadcrumbs_add_paged($items);
                return $items;
            }
        }

        // Singular content.
        if (is_singular()) {
            $post_id         = get_queried_object_id();
            $post_type       = get_post_type($post_id);
            $post_type_object = get_post_type_object($post_type);

            if ('page' === $post_type) {
                // Page hierarchy: root ancestor first.
                foreach (array_reverse(get_post_ancestors($post_id)) as $ancestor_id) {
                    $items[] = [
                        'name' => get_the_title($ancestor_id),
                        'url'  => get_permalink($ancestor_id),
                    ];
                }
            } elseif ('attachment' === $post_type) {
                $parent_id = wp_get_post_parent_id($post_id);
                if ($parent_id) {
                    $items[] = [
                        'name' => get_the_title($parent_id),
                        'url'  => get_permalink($parent_id),
                    ];
                }
            } else {
                // Base crumb: posts page, shop page, or post type archive.
                if ('post' === $post_type) {
                    $posts_page_id = (int) get_option('page_for_posts');
                    if ($posts_page_id) {
                        $items[] = [
                            'name' => get_the_title($posts_page_id),
                            'url'  => get_permalink($posts_page_id),
                        ];
                    }
                } elseif ('product' === $post_type && function_exists('wc_get_page_id')) {
                    $shop_id = (int) wc_get_page_id('shop');
                    if ($shop_id > 0) {
                        $items[] = [
                            'name' => get_the_title($shop_id),
                            'url'  => get_permalink($shop_id),
                        ];
                    }
                } elseif ($post_type_object && ! empty($post_type_object->has_archive)) {
                    $archive_link = get_post_type_archive_link($post_type);
                    if ($archive_link) {
                        $items[] = [
                            'name' => $post_type_object->labels->name,
                            'url'  => $archive_link,
                        ];
                    }
                }

                // Term trail (category hierarchy for posts, product categories, etc.).
                foreach (pdm_breadcrumbs_get_post_term_trail($post_id, $post_type) as $term_item) {
                    $items[] = $term_item;
                }
            }

            $items[] = [
                'name' => get_the_title($post_id),
                'url'  => '',
            ];
            return $items;
        }

        return $items;
    }
}

/**
 * Resolve the taxonomy term trail for a post.
 *
 * Prefers hierarchical taxonomies (categories / product categories) and
 * includes ancestor terms, root first.
 *
 * @param int    $post_id   Post ID.
 * @param string $post_type Post type slug.
 * @return array<int, array{name: string, url: string}>
 */
if (! function_exists('pdm_breadcrumbs_get_post_term_trail')) {
    function pdm_breadcrumbs_get_post_term_trail(int $post_id, string $post_type): array
    {
        $taxonomies = get_object_taxonomies($post_type, 'objects');
        if (empty($taxonomies)) {
            return [];
        }

        // Hierarchical taxonomies first.
        usort($taxonomies, static function ($a, $b) {
            $a_hierarchical = ! empty($a->hierarchical);
            $b_hierarchical = ! empty($b->hierarchical);

            if ($a_hierarchical === $b_hierarchical) {
                return 0;
            }

            return $b_hierarchical ? 1 : -1;
        });

        foreach ($taxonomies as $taxonomy) {
            if (empty($taxonomy->public)) {
                continue;
            }

            $terms = get_the_terms($post_id, $taxonomy->name);
            if (empty($terms) || is_wp_error($terms)) {
                continue;
            }

            if (! empty($taxonomy->hierarchical)) {
                // Pick the deepest assigned term so the full path is shown.
                usort($terms, static function ($a, $b) {
                    return count(get_ancestors($b->term_id, $b->taxonomy, 'taxonomy'))
                        <=> count(get_ancestors($a->term_id, $a->taxonomy, 'taxonomy'));
                });

                $term  = $terms[0];
                $trail = [];

                foreach (array_reverse(get_ancestors($term->term_id, $term->taxonomy, 'taxonomy')) as $ancestor_id) {
                    $ancestor = get_term($ancestor_id, $term->taxonomy);
                    if ($ancestor instanceof WP_Term && ! is_wp_error($ancestor)) {
                        $link = get_term_link($ancestor);
                        $trail[] = [
                            'name' => $ancestor->name,
                            'url'  => is_wp_error($link) ? '' : $link,
                        ];
                    }
                }

                $link = get_term_link($term);
                $trail[] = [
                    'name' => $term->name,
                    'url'  => is_wp_error($link) ? '' : $link,
                ];
                return $trail;
            }

            // Flat taxonomy (e.g. tag): use the first term for context.
            $term = $terms[0];
            $link = get_term_link($term);
            return [
                [
                    'name' => $term->name,
                    'url'  => is_wp_error($link) ? '' : $link,
                ],
            ];
        }

        return [];
    }
}

/**
 * Append a "Page N" crumb for paginated archives.
 *
 * @param array $items Trail items (passed by reference).
 * @return void
 */
if (! function_exists('pdm_breadcrumbs_add_paged')) {
    function pdm_breadcrumbs_add_paged(array &$items): void
    {
        $paged = (int) get_query_var('paged');
        if ($paged > 1) {
            $items[] = [
                'name' => sprintf(
                    /* translators: %d: page number. */
                    __('Page %d', 'breadcrumbs'),
                    $paged
                ),
                'url'  => '',
            ];
        }
    }
}

/**
 * Render the fallback breadcrumbs markup.
 *
 * @return string Escaped HTML breadcrumb trail (empty when no items).
 */
if (! function_exists('pdm_breadcrumbs_render_fallback')) {
    function pdm_breadcrumbs_render_fallback(): string
    {
        $items = pdm_breadcrumbs_get_trail();
        if (empty($items)) {
            return '';
        }

        $last_index = count($items) - 1;
        $output     = '<ol class="pdm-breadcrumbs__list" itemscope itemtype="https://schema.org/BreadcrumbList">';

        foreach ($items as $index => $item) {
            $name = isset($item['name']) ? (string) $item['name'] : '';
            $url  = isset($item['url']) ? (string) $item['url'] : '';
            if ('' === $name) {
                continue;
            }

            $is_last = ($index === $last_index);

            $output .= '<li class="pdm-breadcrumbs__item" itemprop="itemListElement" itemscope itemtype="https://schema.org/ListItem">';
            $output .= '<meta itemprop="position" content="' . esc_attr((string) ($index + 1)) . '" />';

            if ('' !== $url && ! $is_last) {
                $output .= sprintf(
                    '<a class="pdm-breadcrumbs__link" itemprop="item" href="%1$s"><span itemprop="name">%2$s</span></a>',
                    esc_url($url),
                    esc_html($name)
                );
            } else {
                $output .= sprintf(
                    '<span class="pdm-breadcrumbs__current" itemprop="name"%1$s>%2$s</span>',
                    $is_last ? ' aria-current="page"' : '',
                    esc_html($name)
                );
            }

            $output .= '</li>';

            if (! $is_last) {
                $output .= '<li class="pdm-breadcrumbs__separator" aria-hidden="true">/</li>';
            }
        }

        $output .= '</ol>';

        return $output;
    }
}
