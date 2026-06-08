import React, { useEffect } from 'react';
import { Award, Zap, Bell, CheckCircle } from 'lucide-react';

export default function Toast({ toasts, removeToast }) {
  return (
    <div style={containerStyle}>
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} onDismiss={() => removeToast(toast.id)} />
      ))}
    </div>
  );
}

function ToastItem({ toast, onDismiss }) {
  useEffect(() => {
    const timer = setTimeout(() => {
      onDismiss();
    }, 4000);
    return () => clearTimeout(timer);
  }, [onDismiss]);

  const getIcon = () => {
    switch (toast.type) {
      case 'points':
        return <Zap size={18} color="#FF8200" />;
      case 'achievement':
        return <Award size={18} color="#EF426F" />;
      case 'success':
        return <CheckCircle size={18} color="#00B2A9" />;
      default:
        return <Bell size={18} color="#8A8D8F" />;
    }
  };

  const getBorderColor = () => {
    switch (toast.type) {
      case 'points':
        return 'var(--fiesta-orange)';
      case 'achievement':
        return 'var(--fiesta-pink)';
      case 'success':
        return 'var(--fiesta-teal)';
      default:
        return 'var(--fiesta-border)';
    }
  };

  return (
    <div 
      className="animate-slide-in-right" 
      style={{
        ...toastStyle,
        borderLeft: `4px solid ${getBorderColor()}`
      }}
      onClick={onDismiss}
    >
      <div style={iconContainerStyle}>
        {getIcon()}
      </div>
      <div style={contentStyle}>
        <div style={titleStyle}>{toast.title}</div>
        <div style={messageStyle}>{toast.message}</div>
      </div>
    </div>
  );
}

const containerStyle = {
  position: 'fixed',
  top: '20px',
  right: '20px',
  zIndex: 9999,
  display: 'flex',
  flexDirection: 'column',
  gap: '12px',
  pointerEvents: 'none',
  maxWidth: '350px',
  width: 'calc(100vw - 40px)'
};

const toastStyle = {
  display: 'flex',
  alignItems: 'center',
  background: 'rgba(18, 19, 24, 0.95)',
  backdropFilter: 'blur(16px)',
  border: '1px solid rgba(255, 255, 255, 0.08)',
  boxShadow: '0 10px 30px rgba(0, 0, 0, 0.5), 0 0 10px rgba(0, 178, 169, 0.1)',
  padding: '14px 18px',
  borderRadius: '12px',
  cursor: 'pointer',
  pointerEvents: 'auto',
  width: '100%',
  transition: 'all 0.3s ease'
};

const iconContainerStyle = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  marginRight: '12px',
  background: 'rgba(255, 255, 255, 0.03)',
  padding: '8px',
  borderRadius: '50%'
};

const contentStyle = {
  display: 'flex',
  flexDirection: 'column',
  gap: '2px'
};

const titleStyle = {
  fontFamily: 'var(--font-display)',
  fontWeight: '700',
  fontSize: '0.9rem',
  color: 'var(--fiesta-text-primary)'
};

const messageStyle = {
  fontSize: '0.8rem',
  color: 'var(--fiesta-text-secondary)',
  lineHeight: '1.2'
};
