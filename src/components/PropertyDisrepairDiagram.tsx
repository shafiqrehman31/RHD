import React from 'react';

interface PropertyDisrepairDiagramProps {
  dark?: boolean;
}

export const PropertyDisrepairDiagram: React.FC<PropertyDisrepairDiagramProps> = ({ dark = false }) => {
  const strokeMain = dark ? '#E2E8F0' : '#2E2B8C';
  const strokeSub = dark ? 'rgba(255,255,255,0.22)' : 'rgba(46,43,140,0.18)';
  const fillCard = dark ? 'rgba(255,255,255,0.06)' : '#F8FAFC';
  const textMain = dark ? '#FFFFFF' : '#0F172A';
  const textMuted = dark ? '#CBD5E1' : '#475569';

  return (
    <div className="w-full">
      <svg
        viewBox="0 0 640 380"
        className="w-full h-auto select-none"
        role="img"
        aria-label="Architectural cross-section showing Section 11 landlord repair obligations: roof and guttering, damp and mould walls, central heating, electrical installations, and structural brickwork"
      >
        {/* Background structural grid lines */}
        <line x1="24" y1="332" x2="616" y2="332" stroke={strokeSub} strokeWidth="1.5" />
        <line x1="80" y1="48" x2="80" y2="332" stroke={strokeSub} strokeWidth="1" strokeDasharray="4 4" />
        <line x1="560" y1="48" x2="560" y2="332" stroke={strokeSub} strokeWidth="1" strokeDasharray="4 4" />

        {/* Architectural House Frame */}
        <polygon
          points="150,152 320,56 490,152"
          fill={fillCard}
          stroke={strokeMain}
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        {/* Chimney (matching RHD green accent motif) */}
        <rect x="200" y="74" width="24" height="44" rx="2" fill="#679917" />
        {/* Main Property Walls */}
        <rect
          x="170"
          y="152"
          width="300"
          height="180"
          fill={fillCard}
          stroke={strokeMain}
          strokeWidth="2.5"
        />
        {/* Floor Divider */}
        <line x1="170" y1="242" x2="470" y2="242" stroke={strokeMain} strokeWidth="1.5" strokeOpacity="0.4" />
        {/* Center Room Divider */}
        <line x1="320" y1="152" x2="320" y2="332" stroke={strokeMain} strokeWidth="1.5" strokeOpacity="0.4" />

        {/* Window Upper Left (Damp/Mould Zone) */}
        <rect x="204" y="176" width="54" height="44" rx="2" fill="none" stroke={strokeMain} strokeWidth="1.75" />
        <line x1="231" y1="176" x2="231" y2="220" stroke={strokeMain} strokeWidth="1.2" />
        <line x1="204" y1="198" x2="258" y2="198" stroke={strokeMain} strokeWidth="1.2" />

        {/* Radiator Lower Left (Heating Zone) */}
        <rect x="204" y="274" width="64" height="34" rx="3" fill="none" stroke="#679917" strokeWidth="2" />
        <line x1="216" y1="274" x2="216" y2="308" stroke="#679917" strokeWidth="1.5" />
        <line x1="228" y1="274" x2="228" y2="308" stroke="#679917" strokeWidth="1.5" />
        <line x1="240" y1="274" x2="240" y2="308" stroke="#679917" strokeWidth="1.5" />
        <line x1="252" y1="274" x2="252" y2="308" stroke="#679917" strokeWidth="1.5" />

        {/* Electrics / Consumer Unit Upper Right */}
        <rect x="364" y="180" width="46" height="36" rx="3" fill="none" stroke={strokeMain} strokeWidth="1.75" />
        <path d="M390 187 L382 199 H390 L385 210 L396 196 H388 Z" fill="#679917" />

        {/* Structural Door / Brickwork Lower Right */}
        <rect x="358" y="262" width="44" height="70" rx="2" fill="none" stroke={strokeMain} strokeWidth="1.75" />
        <circle cx="394" cy="298" r="2.5" fill="#679917" />

        {/* Callout 1: Roof & Active Leaks (Top Right) */}
        <line x1="395" y1="98" x2="500" y2="74" stroke="#679917" strokeWidth="1.5" />
        <circle cx="395" cy="98" r="4" fill="#679917" />
        <text x="508" y="68" fill={textMain} fontSize="13" fontWeight="600" fontFamily="Poppins, sans-serif">
          Roof &amp; Active Leaks
        </text>
        <text x="508" y="85" fill={textMuted} fontSize="11" fontFamily="Poppins, sans-serif">
          Sec. 11(1)(a) Exterior
        </text>

        {/* Callout 2: Damp & Mould (Mid Left) */}
        <line x1="186" y1="194" x2="112" y2="176" stroke="#679917" strokeWidth="1.5" />
        <circle cx="186" cy="194" r="4" fill="#679917" />
        <text x="16" y="168" fill={textMain} fontSize="13" fontWeight="600" fontFamily="Poppins, sans-serif">
          Damp &amp; Mould
        </text>
        <text x="16" y="185" fill={textMuted} fontSize="11" fontFamily="Poppins, sans-serif">
          Plaster &amp; Weatherproof
        </text>

        {/* Callout 3: Heating & Boiler (Lower Left) */}
        <line x1="204" y1="291" x2="112" y2="291" stroke="#679917" strokeWidth="1.5" />
        <circle cx="204" cy="291" r="4" fill="#679917" />
        <text x="16" y="284" fill={textMain} fontSize="13" fontWeight="600" fontFamily="Poppins, sans-serif">
          Heating &amp; Water
        </text>
        <text x="16" y="301" fill={textMuted} fontSize="11" fontFamily="Poppins, sans-serif">
          Sec. 11(1)(c) Duty
        </text>

        {/* Callout 4: Electrics & Structure (Right) */}
        <line x1="410" y1="198" x2="500" y2="198" stroke="#679917" strokeWidth="1.5" />
        <circle cx="410" cy="198" r="4" fill="#679917" />
        <text x="508" y="192" fill={textMain} fontSize="13" fontWeight="600" fontFamily="Poppins, sans-serif">
          Faulty Electrics
        </text>
        <text x="508" y="209" fill={textMuted} fontSize="11" fontFamily="Poppins, sans-serif">
          Sec. 11(1)(b) Wiring
        </text>

        {/* Callout 5: Structural Brickwork (Lower Right) */}
        <line x1="470" y1="292" x2="500" y2="292" stroke="#679917" strokeWidth="1.5" />
        <circle cx="470" cy="292" r="4" fill="#679917" />
        <text x="508" y="286" fill={textMain} fontSize="13" fontWeight="600" fontFamily="Poppins, sans-serif">
          Structural Integrity
        </text>
        <text x="508" y="303" fill={textMuted} fontSize="11" fontFamily="Poppins, sans-serif">
          Walls, Frames &amp; Floors
        </text>
      </svg>
    </div>
  );
};
