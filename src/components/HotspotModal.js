import { Modal, TextControl, Button } from '@wordpress/components';
import { useState, useEffect } from '@wordpress/element';

const HotspotModal = ({ isOpen, onClose, onSave }) => {
    const [roomName, setRoomName] = useState('');

    if (!isOpen) return null;

    // 1. AUTO-FOCUS: Jump cursor into the text box immediately
    useEffect(() => {
        const timer = setTimeout(() => {
            // Find the input field created by WordPress component
            const input = document.querySelector('.components-text-control__input');
            if (input) input.focus();
        }, 50); // Small delay to allow Modal to render
        return () => clearTimeout(timer);
    }, [isOpen]);

    const handleSave = () => {
        if (roomName.trim()) {
            onSave(roomName);
            setRoomName(''); // Reset
        }
    };

    // 2. ENTER KEY: Save when user hits Enter
    const handleKeyDown = (e) => {
        if (e.key === 'Enter') {
            e.preventDefault(); 
            handleSave();
        }
    };

    return (
        <Modal
            title="Link this Hotspot"
            onRequestClose={onClose}
            shouldCloseOnClickOutside={false}
            style={{ minWidth: '400px', maxWidth: '100%' }}
        >
            <div 
                style={{ padding: '0 10px 20px 10px' }}
                onKeyDown={handleKeyDown} // Listen for key presses
            >
                <p style={{ marginBottom: '15px', color: '#666' }}>
                    Where should the user go when they click this?
                </p>
                
                <TextControl
                    label="Target Room Name"
                    value={roomName}
                    onChange={(value) => setRoomName(value)}
                    placeholder="e.g. Kitchen, Master Bedroom"
                    help="Type name and press Enter."
                />

                <div style={{ marginTop: '20px', display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                    <Button variant="secondary" onClick={onClose}>
                        Cancel
                    </Button>
                    <Button variant="primary" onClick={handleSave}>
                        Create Link
                    </Button>
                </div>
            </div>
        </Modal>
    );
};

export default HotspotModal;