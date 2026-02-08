import { useEffect, useRef } from '@wordpress/element';
import { Viewer } from '@photo-sphere-viewer/core';
import { MarkersPlugin } from '@photo-sphere-viewer/markers-plugin';
import '@photo-sphere-viewer/core/index.css';
import '@photo-sphere-viewer/markers-plugin/index.css';

const VystaViewer = ({ image, markers, onMapClick }) => {
    const viewerContainer = useRef(null);
    const viewerInstance = useRef(null);
    const markersPlugin = useRef(null);

    // --- NEW: Define TWO colors (Red for humans, Green for AI) ---
    const redPin = '<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><circle cx="50" cy="50" r="40" fill="rgba(214, 54, 56, 0.9)" stroke="white" stroke-width="5"/><circle cx="50" cy="50" r="10" fill="white"/></svg>';
    
    const greenPin = '<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><circle cx="50" cy="50" r="40" fill="rgba(0, 163, 42, 0.9)" stroke="white" stroke-width="5"/><circle cx="50" cy="50" r="10" fill="white"/></svg>';

    useEffect(() => {
        if (!viewerContainer.current) return;

        viewerInstance.current = new Viewer({
            container: viewerContainer.current,
            panorama: image,
            plugins: [
                [MarkersPlugin, {}]
            ],
            navbar: ['zoom', 'move', 'caption', 'fullscreen'],
            defaultZoomLvl: 50,
        });

        markersPlugin.current = viewerInstance.current.getPlugin(MarkersPlugin);

        viewerInstance.current.addEventListener('click', ({ data }) => {
            if (onMapClick) {
                onMapClick(data);
            }
        });

        return () => {
            if (viewerInstance.current) {
                viewerInstance.current.destroy();
            }
        };
    }, [image]);

    // --- UPDATE MARKERS ---
    useEffect(() => {
        if (!markersPlugin.current || !markers) return;
        
        markersPlugin.current.clearMarkers();
        
        markers.forEach((marker) => {
            // Logic: Is this an AI spot? Use Green. Manual? Use Red.
            const icon = marker.type === 'ai' ? greenPin : redPin;

            markersPlugin.current.addMarker({
                id: marker.id,
                position: { yaw: marker.yaw, pitch: marker.pitch },
                html: icon, 
                size: { width: 40, height: 40 },
                anchor: 'center center',
                tooltip: marker.tooltip,
            });
        });

    }, [markers]);

    return (
        <div 
            ref={viewerContainer} 
            className="vysta-viewer-container" 
            style={{ width: '100%', height: '600px', borderRadius: '8px', overflow: 'hidden' }} 
        />
    );
};

export default VystaViewer;