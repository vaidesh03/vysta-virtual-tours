import { Button } from '@wordpress/components';
import { useState } from '@wordpress/element';

const Uploader = ({ onImageSelect }) => {
    
    const openMediaLibrary = () => {
        // Create the media frame
        const frame = wp.media({
            title: 'Select Panorama',
            button: { text: 'Use this Panorama' },
            library: { type: 'image' }, // Only allow images
            multiple: false // One at a time for now
        });

        // When an image is selected, run a callback
        frame.on('select', () => {
            const attachment = frame.state().get('selection').first().toJSON();
            // Send the URL back to the parent component
            onImageSelect(attachment.url, attachment.id);
        });

        // Open the modal
        frame.open();
    };

    return (
        <div className="vysta-uploader" style={{ textAlign: 'center', padding: '40px', border: '2px dashed #ccc', borderRadius: '8px' }}>
            <h2>Start Your Tour</h2>
            <p>Upload a 360° Panorama to begin.</p>
            <Button variant="primary" onClick={openMediaLibrary}>
                Upload Panorama
            </Button>
        </div>
    );
};

export default Uploader;