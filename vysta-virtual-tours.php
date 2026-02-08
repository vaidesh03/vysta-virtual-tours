<?php
/**
 * Plugin Name: Vysta Virtual Tours
 * Description: A production-grade 360° Virtual Tour Builder.
 * Version: 1.0.5
 * Author: Your Name
 */

if ( ! defined( 'ABSPATH' ) ) {
    exit;
}

define( 'VYSTA_PATH', plugin_dir_path( __FILE__ ) );
define( 'VYSTA_URL', plugin_dir_url( __FILE__ ) );
define( 'VYSTA_VERSION', '1.0.5' );

class Vysta_Virtual_Tours {

    public function __construct() {
        // 1. Menu & Scripts
        add_action( 'admin_menu', array( $this, 'add_admin_menu' ) );
        add_action( 'admin_enqueue_scripts', array( $this, 'enqueue_admin_assets' ) );
        
        // 2. Data Handling & CPT
        add_action( 'rest_api_init', array( $this, 'register_rest_routes' ) );
        add_action( 'init', array( $this, 'register_cpt' ) );

        // 3. HIJACK THE EDITOR: Inject our App into the standard "Edit Post" screen
        add_action( 'edit_form_after_title', array( $this, 'render_app_in_editor' ) );
    }

    public function add_admin_menu() {
        // "Vysta Studio" (Main Page)
        add_menu_page(
            'Vysta Studio',
            'Vysta Tours',
            'manage_options',
            'vysta-tours',
            array( $this, 'render_admin_page' ),
            'dashicons-video-alt3',
            20
        );
    }

    public function render_admin_page() {
        echo '<div id="vysta-admin-app"></div>';
    }

    // --- RENDER APP IN "EDIT POST" SCREEN ---
    public function render_app_in_editor( $post ) {
        if ( 'vysta_tour' === $post->post_type ) {
            echo '<div id="vysta-admin-app"></div>';
        }
    }

    public function register_cpt() {
        register_post_type( 'vysta_tour', array(
            'labels' => array(
                'name' => 'All Tours',
                'singular_name' => 'Virtual Tour',
            ),
            'public' => true,
            'show_in_menu' => 'vysta-tours', // Show under "Vysta Tours" menu
            // REMOVE 'editor' so standard text box disappears
            'supports' => array( 'title', 'custom-fields' ), 
        ) );
    }

    public function enqueue_admin_assets( $hook ) {
        global $post;

        // LOAD ON: Our Menu Page OR The "Edit Post" Screen for Vysta Tours
        $is_vysta_page = ( strpos($hook, 'vysta-tours') !== false );
        $is_edit_screen = ( 'post.php' === $hook || 'post-new.php' === $hook ) && 
                          ( isset($post) && 'vysta_tour' === $post->post_type );

        if ( ! $is_vysta_page && ! $is_edit_screen ) {
            return;
        }

        wp_enqueue_media();

        $asset_file = include( VYSTA_PATH . 'build/index.asset.php' );

        wp_enqueue_script(
            'vysta-admin-js',
            VYSTA_URL . 'build/index.js',
            $asset_file['dependencies'],
            VYSTA_VERSION,
            true
        );

        wp_enqueue_style(
            'vysta-admin-css',
            VYSTA_URL . 'build/index.css',
            array(),
            VYSTA_VERSION
        );

        // --- DATA PREPARATION ---
        $initial_data = null;
        $current_post_id = 0;

        if ( $is_edit_screen && $post ) {
            $current_post_id = $post->ID; // Grab the Draft ID
            
            $saved_image = get_post_meta( $post->ID, '_vysta_tour_image', true );
            $saved_hotspots = get_post_meta( $post->ID, '_vysta_tour_hotspots', true );
            
            if ( $saved_image ) {
                $initial_data = array(
                    'image' => $saved_image,
                    'hotspots' => is_array($saved_hotspots) ? $saved_hotspots : array()
                );
            }
        }

        // PASS DATA TO REACT
        wp_localize_script( 'vysta-admin-js', 'vystaSettings', array(
            'root'  => esc_url_raw( rest_url() ),
            'nonce' => wp_create_nonce( 'wp_rest' ),
            'initialData' => $initial_data,
            'postId' => $current_post_id // Important: Pass the ID to React
        ) );
    }

    // --- API ROUTES ---
    public function register_rest_routes() {
        register_rest_route( 'vysta/v1', '/save-tour', array(
            'methods'  => 'POST',
            'callback' => array( $this, 'handle_save_tour' ),
            'permission_callback' => function() { return current_user_can( 'edit_posts' ); }
        ) );
    }

    // --- API HANDLER ---
    public function handle_save_tour( $request ) {
        $params = $request->get_json_params();
        
        $title     = sanitize_text_field( $params['title'] ?? 'Untitled Tour' );
        $image_url = esc_url_raw( $params['image'] );
        $hotspots  = $params['hotspots'];
        
        // Check if Frontend sent an ID
        $tour_id   = isset($params['id']) ? intval($params['id']) : 0;

        $post_args = array(
            'post_title'  => $title,
            'post_type'   => 'vysta_tour',
            'post_status' => 'publish',
        );

        // LOGIC: Update Existing OR Create New
        if ( $tour_id > 0 ) {
            $post_args['ID'] = $tour_id;
            $post_id = wp_update_post( $post_args );
            $message = 'Tour Updated Successfully!';
        } else {
            $post_id = wp_insert_post( $post_args );
            $message = 'Tour Created Successfully!';
        }

        if ( is_wp_error( $post_id ) ) {
            return new WP_Error( 'save_failed', 'Could not save tour', array( 'status' => 500 ) );
        }

        update_post_meta( $post_id, '_vysta_tour_image', $image_url );
        update_post_meta( $post_id, '_vysta_tour_hotspots', $hotspots );

        return rest_ensure_response( array( 
            'success' => true, 
            'id' => $post_id, 
            'message' => $message 
        ) );
    }
}

new Vysta_Virtual_Tours();