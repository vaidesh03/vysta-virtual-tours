import { useEffect } from '@wordpress/element';

const Notification = ({ message, type, onClose }) => {
    // Auto-hide after 4 seconds
    useEffect(() => {
        const timer = setTimeout(() => {
            onClose();
        }, 4000);
        return () => clearTimeout(timer);
    }, [message, onClose]);

    if (!message) return null;

    // Green for success, Red for error
    const bgColor = type === 'error' ? '#d63638' : '#00a32a';

    return (
        <div style={{
            position: 'fixed', // Stays visible even if you scroll
            top: '40px',       // Appears at the TOP (Just below WP Admin bar)
            left: '50%',
            transform: 'translateX(-50%)',
            backgroundColor: bgColor,
            color: '#fff',
            padding: '12px 24px',
            borderRadius: '4px',
            boxShadow: '0 4px 12px rgba(0,0,0,0.2)',
            zIndex: 99999,     // Ensures it sits on top of everything
            fontSize: '14px',
            fontWeight: '500',
            display: 'flex',
            alignItems: 'center',
            gap: '15px',
            minWidth: '300px',
            justifyContent: 'space-between'
        }}>
            <span>{message}</span>
            <button 
                onClick={onClose}
                style={{ 
                    background: 'none', 
                    border: 'none', 
                    color: '#fff', 
                    cursor: 'pointer', 
                    fontSize: '18px',
                    padding: '0',
                    lineHeight: '1'
                }}
            >
                &times;
            </button>
        </div>
    );
};

export default Notification;