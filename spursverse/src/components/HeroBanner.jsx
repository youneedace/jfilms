import React from 'react';
import { Zap, PlayCircle } from 'lucide-react';
import FiestaLogo from './FiestaLogo';

export default function HeroBanner({ onCtaClick, nextGameTime }) {
  return (
    <div style={bannerStyle} className="glass-card">
      <div style={glowLeftStyle}></div>
      <div style={glowRightStyle}></div>
      
      <div className="hero-grid">
        <div style={contentStyle}>
          <div style={badgeStyle}>
            <span style={dotStyle}></span>
            <span>FIESTA STATE OF MIND</span>
          </div>
          
          <h1 style={titleStyle}>
            Welcome to <span className="text-fiesta-gradient">SpursVerse</span>
          </h1>
          
          <p style={subtitleStyle}>
            The #1 online destination for San Antonio Spurs fans. Track games live, claim local specials (like free tacos!), participate in predictions, and connect with the silver & black community.
          </p>

          <div style={actionRowStyle}>
            <button className="btn-fiesta" onClick={onCtaClick}>
              <Zap size={16} /> Join Live Discussion
            </button>
            <div style={gameCountdownStyle}>
              <PlayCircle size={16} color="var(--fiesta-teal)" />
              <span style={countdownTextStyle}>Next Game: {nextGameTime || "Tonight 7:30 PM"}</span>
            </div>
          </div>
        </div>

        <div className="hero-logo-wrapper">
          <FiestaLogo />
        </div>
      </div>
    </div>
  );
}


const bannerStyle = {
  position: 'relative',
  padding: '40px 32px',
  borderRadius: '20px',
  overflow: 'hidden',
  display: 'flex',
  flexDirection: 'column',
  justifyContent: 'center',
  minHeight: '260px',
  border: '1px solid rgba(255, 255, 255, 0.08)'
};

const glowLeftStyle = {
  position: 'absolute',
  top: '-50px',
  left: '-50px',
  width: '200px',
  height: '200px',
  borderRadius: '50%',
  background: 'rgba(239, 66, 111, 0.15)',
  filter: 'blur(60px)',
  pointerEvents: 'none'
};

const glowRightStyle = {
  position: 'absolute',
  bottom: '-50px',
  right: '-50px',
  width: '200px',
  height: '200px',
  borderRadius: '50%',
  background: 'rgba(0, 178, 169, 0.15)',
  filter: 'blur(60px)',
  pointerEvents: 'none'
};

const contentStyle = {
  position: 'relative',
  zIndex: 2,
  maxWidth: '650px',
  display: 'flex',
  flexDirection: 'column',
  gap: '12px'
};

const badgeStyle = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: '6px',
  background: 'rgba(255, 255, 255, 0.05)',
  border: '1px solid rgba(255, 255, 255, 0.1)',
  borderRadius: '9999px',
  padding: '6px 14px',
  fontSize: '0.75rem',
  fontWeight: '700',
  letterSpacing: '0.05em',
  width: 'fit-content',
  color: 'var(--fiesta-text-primary)'
};

const dotStyle = {
  width: '6px',
  height: '6px',
  background: 'var(--fiesta-pink)',
  borderRadius: '50%'
};

const titleStyle = {
  fontSize: '2.5rem',
  lineHeight: '1.1',
  fontWeight: '900',
  fontFamily: 'var(--font-display)',
  letterSpacing: '-0.03em'
};

const subtitleStyle = {
  fontSize: '0.95rem',
  color: 'var(--fiesta-text-secondary)',
  lineHeight: '1.5'
};

const actionRowStyle = {
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: '16px',
  marginTop: '10px'
};

const gameCountdownStyle = {
  display: 'flex',
  alignItems: 'center',
  gap: '8px',
  background: 'rgba(0, 178, 169, 0.05)',
  border: '1px solid rgba(0, 178, 169, 0.15)',
  padding: '8px 16px',
  borderRadius: '9999px'
};

const countdownTextStyle = {
  fontSize: '0.85rem',
  fontWeight: '700',
  color: 'var(--fiesta-text-primary)',
  fontFamily: 'var(--font-display)'
};
