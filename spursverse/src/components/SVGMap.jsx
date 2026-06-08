import React from 'react';

export default function SVGMap({ deals, selectedDeal, onSelectDeal }) {
  return (
    <div style={containerStyle} className="spurs-card">
      <div style={headerStyle}>
        <h3 style={titleStyle}>Interactive Map</h3>
        <p style={subtitleStyle}>Explore fan watch parties and promotions across San Antonio</p>
      </div>

      <div style={mapWrapperStyle}>
        <svg 
          viewBox="0 0 100 100" 
          style={svgStyle}
        >
          {/* Subtle grid pattern background */}
          <defs>
            <pattern id="grid" width="10" height="10" patternUnits="userSpaceOnUse">
              <path d="M 10 0 L 0 0 0 10" fill="none" stroke="rgba(15, 23, 42, 0.04)" strokeWidth="0.5" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#grid)" rx="8" />

          {/* Clean minimal blueprint roads */}
          {/* Loop 1604 */}
          <circle cx="50" cy="50" r="44" fill="none" stroke="var(--border-color)" strokeWidth="0.6" strokeDasharray="2 2" />
          <text x="50" y="8" fill="rgba(15, 23, 42, 0.3)" fontSize="2" textAnchor="middle" fontWeight="600" fontFamily="var(--font-sans)">LOOP 1604</text>

          {/* Loop 410 */}
          <circle cx="50" cy="50" r="24" fill="none" stroke="var(--border-color)" strokeWidth="0.8" />
          <text x="50" y="29" fill="rgba(15, 23, 42, 0.3)" fontSize="2" textAnchor="middle" fontWeight="600" fontFamily="var(--font-sans)">LOOP 410</text>

          {/* Highways */}
          <path d="M 15 15 L 85 85" fill="none" stroke="rgba(15, 23, 42, 0.06)" strokeWidth="0.6" />
          <text x="18" y="15" fill="rgba(15, 23, 42, 0.2)" fontSize="2" transform="rotate(45, 18, 15)" fontWeight="600" fontFamily="var(--font-sans)">I-10</text>

          <path d="M 85 15 L 15 85" fill="none" stroke="rgba(15, 23, 42, 0.06)" strokeWidth="0.6" />
          <text x="82" y="15" fill="rgba(15, 23, 42, 0.2)" fontSize="2" transform="rotate(-45, 82, 15)" fontWeight="600" fontFamily="var(--font-sans)">I-35</text>

          {/* Downtown SA label */}
          <circle cx="45" cy="55" r="5" fill="rgba(46, 196, 199, 0.04)" stroke="rgba(46, 196, 199, 0.2)" strokeWidth="0.4" />
          <text x="45" y="52" fill="var(--text-primary)" fontSize="1.8" textAnchor="middle" fontWeight="600" fontFamily="var(--font-display)">DOWNTOWN</text>

          {/* Frost Bank Center label */}
          <circle cx="68" cy="38" r="3" fill="rgba(255, 77, 141, 0.04)" stroke="rgba(255, 77, 141, 0.2)" strokeWidth="0.4" />
          <text x="68" y="34" fill="var(--text-primary)" fontSize="1.6" textAnchor="middle" fontWeight="600" fontFamily="var(--font-display)">FROST BANK CENTER</text>

          {/* Active markers for local deals */}
          {deals.map((deal) => {
            const isSelected = selectedDeal && selectedDeal.id === deal.id;
            const getColor = () => {
              if (deal.type === 'food') return 'var(--fiesta-orange)';
              if (deal.type === 'bar') return 'var(--fiesta-pink)';
              return 'var(--fiesta-teal)';
            };

            return (
              <g 
                key={deal.id} 
                onClick={() => onSelectDeal(deal)}
                style={{ cursor: 'pointer' }}
              >
                {/* Clean selector animation ring */}
                <circle 
                  cx={deal.lat} 
                  cy={deal.lng} 
                  r={isSelected ? 3 : 1.8} 
                  fill={getColor()} 
                  opacity={isSelected ? 0.35 : 0.15}
                  style={{ transition: 'all 0.2s ease' }}
                >
                  {isSelected && (
                    <animate 
                      attributeName="r" 
                      values="3;5.5;3" 
                      dur="2.5s" 
                      repeatCount="indefinite" 
                    />
                  )}
                </circle>
                
                {/* Center marker dot */}
                <circle 
                  cx={deal.lat} 
                  cy={deal.lng} 
                  r={isSelected ? 1.3 : 0.9} 
                  fill={getColor()} 
                  stroke="#FFFFFF" 
                  strokeWidth="0.25"
                  style={{ transition: 'all 0.2s ease' }}
                />
              </g>
            );
          })}
        </svg>
      </div>

      <div style={legendStyle}>
        <div style={legendItemStyle}>
          <span style={{ ...legendDotStyle, backgroundColor: 'var(--fiesta-orange)' }} />
          <span>Food Deals</span>
        </div>
        <div style={legendItemStyle}>
          <span style={{ ...legendDotStyle, backgroundColor: 'var(--fiesta-pink)' }} />
          <span>Bar Specials</span>
        </div>
        <div style={legendItemStyle}>
          <span style={{ ...legendDotStyle, backgroundColor: 'var(--fiesta-teal)' }} />
          <span>Watch Parties / Shop</span>
        </div>
      </div>
    </div>
  );
}

const containerStyle = {
  display: 'flex',
  flexDirection: 'column',
  gap: '12px',
  marginBottom: 0
};

const headerStyle = {
  display: 'flex',
  flexDirection: 'column',
  gap: '2px'
};

const titleStyle = {
  fontSize: '0.9rem',
  color: 'var(--text-primary)',
  fontFamily: 'var(--font-display)',
  textTransform: 'uppercase',
  letterSpacing: '0.05em'
};

const subtitleStyle = {
  fontSize: '0.78rem',
  color: 'var(--text-secondary)'
};

const mapWrapperStyle = {
  background: '#E2E8F0',
  borderRadius: 'var(--border-radius-sm)',
  border: '1px solid var(--border-color)',
  overflow: 'hidden',
  aspectRatio: '1.6/1',
  position: 'relative'
};

const svgStyle = {
  width: '100%',
  height: '100%'
};

const legendStyle = {
  display: 'flex',
  flexWrap: 'wrap',
  gap: '8px 16px',
  padding: '6px 12px',
  background: 'var(--surface-color)',
  borderRadius: 'var(--border-radius-sm)',
  border: '1px solid var(--border-color)',
  justifyContent: 'center'
};

const legendItemStyle = {
  display: 'flex',
  alignItems: 'center',
  gap: '6px',
  fontSize: '0.72rem',
  color: 'var(--text-secondary)',
  fontWeight: '600'
};

const legendDotStyle = {
  width: '6px',
  height: '6px',
  borderRadius: '50%',
  flexShrink: 0
};
