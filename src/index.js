import { createRoot, useState, useRef, useEffect } from '@wordpress/element';
import { Button, Spinner } from '@wordpress/components';
import Uploader from './components/Uploader';
import VystaViewer from './components/Viewer';
import HotspotModal from './components/HotspotModal';
import Notification from './components/Notification';
import { detectObjects } from './utils/ai-service';

const VystaApp = () => {
    // --- STATE ---
    const [panoUrl, setPanoUrl] = useState(null);
    const [hotspots, setHotspots] = useState([]);
    
    // Track if user has unsaved changes
    const [isDirty, setIsDirty] = useState(false);

    // Initialize ID from PHP settings
    const [currentTourId, setCurrentTourId] = useState(vystaSettings.postId || null);
    
    const [isModalOpen, setModalOpen] = useState(false);
    const [tempClickData, setTempClickData] = useState(null);
    const [isScanning, setIsScanning] = useState(false);
    const hiddenImageRef = useRef(null);
    const [notification, setNotification] = useState(null);

    // --- INITIALIZATION ---
    useEffect(() => {
        if (vystaSettings.initialData) {
            setPanoUrl(vystaSettings.initialData.image);
            setHotspots(vystaSettings.initialData.hotspots);
        }
    }, []);

    // --- SAFETY NET: Warn user before leaving if unsaved ---
    useEffect(() => {
        const handleBeforeUnload = (e) => {
            if (isDirty) {
                e.preventDefault();
                e.returnValue = 'You have unsaved changes. Are you sure you want to leave?';
            }
        };
        window.addEventListener('beforeunload', handleBeforeUnload);
        return () => window.removeEventListener('beforeunload', handleBeforeUnload);
    }, [isDirty]);

    const showNotify = (msg, type = 'success') => {
        setNotification({ message: msg, type: type });
    };

    // --- ACTIONS ---

    const handleImageSelect = (url) => {
        setPanoUrl(url);
        setIsDirty(true); // Mark as modified
    };

    const handleMapClick = (data) => {
        if (data.rightclick) return;
        setTempClickData({ yaw: data.yaw, pitch: data.pitch });
        setModalOpen(true);
    };

    const handleModalSave = (name) => {
        if (tempClickData && name) {
            const newSpot = {
                id: 'spot-' + Date.now(),
                yaw: tempClickData.yaw,
                pitch: tempClickData.pitch,
                tooltip: name,
                type: 'manual'
            };
            setHotspots([...hotspots, newSpot]);
            setIsDirty(true); // Mark as modified
            showNotify(`Linked to: ${name}`);
        }
        setModalOpen(false);
    };

    const runAIScan = async () => {
        if (!hiddenImageRef.current) return;
        setIsScanning(true);
        
        try {
            const foundObjects = await detectObjects(hiddenImageRef.current);

            if (foundObjects.length === 0) {
                showNotify("AI Analysis complete: No new objects detected.", "error");
            } else {
                const aiHotspots = foundObjects.map((obj, index) => ({
                    id: 'ai-' + Date.now() + index,
                    yaw: obj.yaw,
                    pitch: obj.pitch,
                    tooltip: `✨ Suggested: ${obj.class}`,
                    type: 'ai'
                }));

                setHotspots((prev) => [
                    ...prev.filter(spot => spot.type !== 'ai'), 
                    ...aiHotspots
                ]);
                setIsDirty(true); // Mark as modified
                showNotify(`Success! AI found ${aiHotspots.length} objects.`);
            }
        } catch (error) {
            console.error(error);
            showNotify("AI Failed to load.", "error");
        }
        setIsScanning(false);
    };

    const saveTour = async () => {
        if (!panoUrl) {
            showNotify("Please upload an image first.", "error");
            return;
        }

        setIsScanning(true);
        
        try {
            // Grab the real title from the WordPress title box
            const titleInput = document.getElementById('title');
            const realTitle = titleInput ? titleInput.value : "My Virtual Tour";

            const tourData = {
                id: currentTourId,
                title: realTitle || "Untitled Tour",
                image: panoUrl,
                hotspots: hotspots
            };

            const response = await fetch(vystaSettings.root + 'vysta/v1/save-tour', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-WP-Nonce': vystaSettings.nonce
                },
                body: JSON.stringify(tourData)
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || "Server Error");
            }

            setCurrentTourId(result.id);
            setIsDirty(false); // <--- Reset dirty state (Saved!)
            showNotify(result.message, "success");

        } catch (err) {
            console.error(err);
            showNotify("Save Failed: " + err.message, "error");
        } finally {
            setIsScanning(false);
        }
    };

    return (
        <div className="wrap">
            <h1 className="wp-heading-inline">Vysta Studio</h1>
            <hr className="wp-header-end" />

            {/* Warning Message if Unsaved */}
            {isDirty && (
                <div style={{ 
                    background: '#fff8e5', 
                    borderLeft: '4px solid #f0b849', 
                    padding: '10px 15px', 
                    marginBottom: '20px',
                    color: '#8a6d3b',
                    boxShadow: '0 1px 1px rgba(0,0,0,0.04)'
                }}>
                    <strong>⚠️ Unsaved Changes:</strong> You have unsaved work. Please click <strong>"Update Tour"</strong> before leaving.
                </div>
            )}

            {notification && (
                <Notification 
                    message={notification.message} 
                    type={notification.type} 
                    onClose={() => setNotification(null)} 
                />
            )}

            {panoUrl && (
                <img 
                    ref={hiddenImageRef} 
                    src={panoUrl} 
                    style={{ display: 'none' }} 
                    crossOrigin="anonymous" 
                    alt="hidden-source"
                />
            )}

            <div style={{ marginTop: '20px', background: '#fff', padding: '0', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
                {!panoUrl ? (
                    <div style={{ padding: '40px' }}><Uploader onImageSelect={handleImageSelect} /></div>
                ) : (
                    <div className="vysta-editor-ui">
                        <div style={{ padding: '15px', borderBottom: '1px solid #ddd', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#f0f0f1' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                                <Button 
                                    isPrimary 
                                    isBusy={isScanning} 
                                    onClick={runAIScan}
                                    disabled={isScanning}
                                >
                                    {isScanning ? 'Scanning...' : '✨ AI Auto-Detect'}
                                </Button>
                                {isScanning && <Spinner />}
                                <span style={{ color: '#666', fontSize: '12px' }}>{hotspots.length} spots</span>
                            </div>
                            
                            <div style={{ display: 'flex', gap: '10px' }}>
                                <Button isSecondary onClick={() => setPanoUrl(null)}>Change Image</Button>
                                <Button isPrimary onClick={saveTour}>
                                    {currentTourId ? 'Update Tour' : 'Save Tour'}
                                </Button>
                            </div>
                        </div>

                        <div style={{ position: 'relative' }}>
                            <VystaViewer image={panoUrl} markers={hotspots} onMapClick={handleMapClick} />
                        </div>

                        {isModalOpen && (
                            <HotspotModal 
                                isOpen={isModalOpen} 
                                onClose={() => setModalOpen(false)} 
                                onSave={handleModalSave} 
                            />
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};

document.addEventListener('DOMContentLoaded', () => {
    const container = document.getElementById('vysta-admin-app');
    if (container) {
        createRoot(container).render(<VystaApp />);
    }
});