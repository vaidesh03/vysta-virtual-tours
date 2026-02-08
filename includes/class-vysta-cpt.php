<?php
if ( ! defined( 'ABSPATH' ) ) { exit; }

class Vysta_CPT {

    public static function init() {
        add_action( 'init', array( __CLASS__, 'register_post_type' ) );
    }

    public static function register_post_type() {
        $labels = array(
            'name'               => 'Virtual Tours',
            'singular_name'      => 'Virtual Tour',
            'menu_name'          => 'Vysta Tours',
            'add_new'            => 'Add New Tour',
            'add_new_item'       => 'Add New Virtual Tour',
            'edit_item'          => 'Edit Tour',
            'new_item'           => 'New Tour',
            'view_item'          => 'View Tour',
            'search_items'       => 'Search Tours',
            'not_found'          => 'No tours found',
            'not_found_in_trash' => 'No tours found in Trash',
        );

        $args = array(
            'labels'              => $labels,
            'public'              => true,
            'show_ui'             => true, // We show it in menu
            'show_in_menu'        => false, // We hide it from sidebar (we use our custom React menu)
            'capability_type'     => 'post',
            'hierarchical'        => false,
            'supports'            => array( 'title', 'author', 'thumbnail' ), // No 'editor' because we use React
            'rewrite'             => array( 'slug' => 'tour' ),
            'show_in_rest'        => true, // Crucial for React API
        );

        register_post_type( 'vysta_tour', $args );
    }
}

Vysta_CPT::init();