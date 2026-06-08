import React from 'react';

export default function FiestaLogo({ width = "100%", className = "" }) {
  return (
    <div className={className} style={containerStyle}>
      <svg 
        viewBox="0 0 165 36" 
        width={width} 
        xmlns="http://www.w3.org/2000/svg"
        style={{ display: 'block', maxWidth: '100%' }}
      >
        {/* SPURS in bold custom display font */}
        <text 
          x="2" 
          y="25" 
          fill="var(--text-primary)" 
          fontFamily="var(--font-display)" 
          fontSize="22" 
          fontWeight="900" 
          letterSpacing="-0.03em"
        >
          SPURS
        </text>
        
        {/* VERSE in lighter sans-serif style */}
        <text 
          x="77" 
          y="25" 
          fill="var(--text-secondary)" 
          fontFamily="var(--font-sans)" 
          fontSize="21" 
          fontWeight="500" 
          letterSpacing="0.06em"
        >
          VERSE
        </text>

        {/* Clean, minimalist Fiesta stripe underneath */}
        <rect x="2" y="31" width="45" height="3" fill="var(--fiesta-teal)" rx="1" />
        <rect x="49" y="31" width="45" height="3" fill="var(--fiesta-pink)" rx="1" />
        <rect x="96" y="31" width="45" height="3" fill="var(--fiesta-orange)" rx="1" />
      </svg>
    </div>
  );
}

const containerStyle = {
  display: 'flex',
  alignItems: 'center',
  cursor: 'pointer',
  userSelect: 'none'
};
