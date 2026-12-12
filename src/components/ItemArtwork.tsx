import React from 'react';

interface ItemArtworkProps {
  itemId: number;
  customImageUrl?: string;
  alt: string;
  className?: string;
}

const INK = '#2E2520';

/**
 * Handcrafted, cozy 2D storybook-illustrated SVG artwork for ALL 70 Niyyah items
 * (35 Furniture items + 35 Clothing & Accessories items), with consistent warm palette
 * and dark-umber outlines matching the generated companion illustrations.
 * Automatically renders user-generated 1K/2K/4K Gemini Nano Banana 3 artwork when available.
 */
export const ItemArtwork: React.FC<ItemArtworkProps> = ({
  itemId,
  customImageUrl,
  alt,
  className = 'w-20 h-20',
}) => {
  if (customImageUrl) {
    return (
      <img
        src={customImageUrl}
        alt={alt}
        referrerPolicy="no-referrer"
        className={`${className} object-cover rounded-xl`}
      />
    );
  }

  return (
    <svg
      viewBox="0 0 100 100"
      className={className}
      role="img"
      aria-label={alt}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id={`warmWood-${itemId}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#DEB27D" />
          <stop offset="100%" stopColor="#B8824B" />
        </linearGradient>
        <linearGradient id={`goldGlow-${itemId}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FCE08B" />
          <stop offset="100%" stopColor="#D69A2D" />
        </linearGradient>
      </defs>
      {renderItemSvg(itemId)}
    </svg>
  );
};

function renderItemSvg(id: number): React.ReactNode {
  switch (id) {
    // 1. Minimalist Oak Study Desk
    case 1:
      return (
        <g stroke={INK} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <rect x="12" y="34" width="76" height="10" rx="3" fill="#D9A874" />
          <rect x="18" y="44" width="7" height="40" rx="2" fill="#B8834F" />
          <rect x="75" y="44" width="7" height="40" rx="2" fill="#B8834F" />
          <rect x="52" y="44" width="23" height="16" rx="2" fill="#C99660" />
          <circle cx="63.5" cy="52" r="2" fill={INK} />
          <rect x="22" y="26" width="18" height="8" rx="1.5" fill="#4A7C75" />
          <rect x="26" y="21" width="12" height="5" rx="1" fill="#E3B35C" />
        </g>
      );
    // 2. Ergonomic Study & Gaming Chair
    case 2:
      return (
        <g stroke={INK} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <rect x="31" y="14" width="38" height="42" rx="12" fill="#3B5B6E" />
          <rect x="38" y="22" width="24" height="24" rx="6" fill="#527A91" />
          <rect x="27" y="54" width="46" height="11" rx="5" fill="#2F4959" />
          <path d="M25 46V58M75 46V58" strokeWidth="3.2" />
          <line x1="50" y1="65" x2="50" y2="82" strokeWidth="3.5" />
          <path d="M30 85L50 80L70 85" strokeWidth="3" />
          <circle cx="30" cy="86" r="3" fill="#46525C" />
          <circle cx="50" cy="86" r="3" fill="#46525C" />
          <circle cx="70" cy="86" r="3" fill="#46525C" />
        </g>
      );
    // 3. Floating Wooden Bookshelf
    case 3:
      return (
        <g stroke={INK} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <rect x="12" y="64" width="76" height="9" rx="2.5" fill="#C8935B" />
          <rect x="18" y="34" width="11" height="30" rx="1.5" fill="#326E66" />
          <rect x="29" y="40" width="10" height="24" rx="1.5" fill="#D98B48" />
          <rect x="39" y="30" width="12" height="34" rx="1.5" fill="#455D82" />
          <rect x="51" y="38" width="9" height="26" rx="1.5" fill="#B5594B" />
          <path d="M64 64L70 36L79 38L73 64Z" fill="#E3BC67" />
        </g>
      );
    // 4. Cozy Bean Bag Chair
    case 4:
      return (
        <g stroke={INK} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M22 78C14 66 20 34 38 28C48 24 62 30 70 42C80 56 84 74 74 82C62 88 30 88 22 78Z" fill="#D58E68" />
          <path d="M34 38C44 46 56 50 68 48" stroke="#F0C0A3" strokeWidth="2.2" />
          <path d="M28 64C42 70 58 70 72 64" stroke="#B66F4B" strokeWidth="2" />
        </g>
      );
    // 5. Warm LED Study Desk Lamp
    case 5:
      return (
        <g stroke={INK} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <ellipse cx="42" cy="84" rx="22" ry="6" fill="#4D5D69" />
          <path d="M38 80L28 48L54 26" strokeWidth="3.2" />
          <circle cx="28" cy="48" r="3.5" fill="#E5B95C" />
          <path d="M48 20L72 34L58 46L44 30Z" fill="#2A6D65" />
          <path d="M58 46L76 66H48L56 46Z" fill="#FBE59B" opacity="0.55" stroke="none" />
          <circle cx="62" cy="39" r="4" fill="#FFE680" />
        </g>
      );
    // 6. Soft Geometric Area Rug
    case 6:
      return (
        <g stroke={INK} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="12" y="28" width="76" height="44" rx="6" fill="#E8DCC8" />
          <rect x="18" y="34" width="64" height="32" rx="3" fill="#2A6F68" />
          <polygon points="50,37 64,50 50,63 36,50" fill="#E6B35C" />
          <polygon points="50,43 57,50 50,57 43,50" fill="#F7F0E4" />
          <path d="M12 34H8M12 42H8M12 50H8M12 58H8M12 66H8M88 34H92M88 42H92M88 50H92M88 58H92M88 66H92" />
        </g>
      );
    // 7. Potted Monstera Indoor Plant
    case 7:
      return (
        <g stroke={INK} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
          <path d="M34 58H66L61 86H39L34 58Z" fill="#C97C56" />
          <rect x="31" y="54" width="38" height="7" rx="2.5" fill="#D98F6A" />
          <path d="M50 54V32M50 50L32 34M50 50L68 34" stroke="#2D6A4F" strokeWidth="2.6" />
          <ellipse cx="50" cy="24" rx="14" ry="12" fill="#40916C" />
          <ellipse cx="29" cy="36" rx="12" ry="9" transform="rotate(-24 29 36)" fill="#52B788" />
          <ellipse cx="71" cy="36" rx="12" ry="9" transform="rotate(24 71 36)" fill="#2D6A4F" />
        </g>
      );
    // 8. Small Desk Succulent Plant
    case 8:
      return (
        <g stroke={INK} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
          <rect x="33" y="56" width="34" height="28" rx="6" fill="#E8DFD3" />
          <line x1="33" y1="68" x2="67" y2="68" stroke="#C59867" />
          <path d="M50 56C40 50 38 34 50 24C62 34 60 50 50 56Z" fill="#52A375" />
          <path d="M46 56C30 56 26 42 36 34C42 42 46 48 46 56Z" fill="#6EC08E" />
          <path d="M54 56C70 56 74 42 64 34C58 42 54 48 54 56Z" fill="#3F8860" />
        </g>
      );
    // 9. Compact Wooden Nightstand
    case 9:
      return (
        <g stroke={INK} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <rect x="22" y="24" width="56" height="48" rx="4" fill="#D4A26A" />
          <rect x="28" y="31" width="44" height="16" rx="2" fill="#E3B986" />
          <rect x="28" y="51" width="44" height="15" rx="2" fill="#E3B986" />
          <circle cx="50" cy="39" r="2.2" fill={INK} />
          <circle cx="50" cy="58.5" r="2.2" fill={INK} />
          <line x1="28" y1="72" x2="25" y2="85" strokeWidth="3.2" />
          <line x1="72" y1="72" x2="75" y2="85" strokeWidth="3.2" />
        </g>
      );
    // 10. Starry Sky Ceiling Projector Lamp
    case 10:
      return (
        <g stroke={INK} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
          <path d="M26 76C26 52 36 42 50 42C64 42 74 52 74 76Z" fill="#2A3959" />
          <rect x="24" y="74" width="52" height="10" rx="4" fill="#E5C07B" />
          <circle cx="42" cy="58" r="2.5" fill="#FFE680" stroke="none" />
          <circle cx="58" cy="54" r="2" fill="#FFE680" stroke="none" />
          <circle cx="52" cy="64" r="1.8" fill="#A6D9F7" stroke="none" />
          <path d="M50 14L52 20L58 22L52 24L50 30L48 24L42 22L48 20Z" fill="#F8D264" />
          <circle cx="28" cy="28" r="3" fill="#F8D264" />
          <circle cx="74" cy="26" r="2.5" fill="#9ED2F6" />
        </g>
      );
    // 11. Framed Pixel-Art Wall Poster
    case 11:
      return (
        <g stroke={INK} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
          <rect x="18" y="14" width="64" height="72" rx="4" fill="#3B332E" />
          <rect x="24" y="20" width="52" height="60" fill="#1F2D42" />
          <rect x="34" y="34" width="8" height="8" fill="#F4C95D" stroke="none" />
          <rect x="42" y="26" width="16" height="8" fill="#52B788" stroke="none" />
          <rect x="34" y="42" width="32" height="16" fill="#4EA8DE" stroke="none" />
          <rect x="42" y="58" width="16" height="8" fill="#E07A5F" stroke="none" />
        </g>
      );
    // 12. Cork Pinboard with Study Notes
    case 12:
      return (
        <g stroke={INK} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
          <rect x="12" y="20" width="76" height="60" rx="4" fill="#B57E4C" />
          <rect x="18" y="26" width="64" height="48" rx="2" fill="#D8A774" />
          <rect x="24" y="32" width="22" height="20" fill="#FFF2A8" />
          <rect x="52" y="34" width="22" height="18" fill="#D5EFEA" />
          <rect x="34" y="52" width="24" height="16" fill="#FCD5CE" />
          <circle cx="35" cy="34" r="2.3" fill="#C94A3E" stroke="none" />
          <circle cx="63" cy="36" r="2.3" fill="#2A6F68" stroke="none" />
          <circle cx="46" cy="54" r="2.3" fill="#3B5B8A" stroke="none" />
        </g>
      );
    // 13. Cozy Single Bed with Navy Quilt
    case 13:
      return (
        <g stroke={INK} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <rect x="14" y="32" width="10" height="48" rx="2.5" fill="#B8834F" />
          <rect x="78" y="50" width="8" height="30" rx="2" fill="#B8834F" />
          <rect x="24" y="54" width="54" height="18" rx="3" fill="#F2ECE1" />
          <rect x="26" y="44" width="18" height="11" rx="4" fill="#FFFFFF" />
          <path d="M40 52H80V74H40V52Z" fill="#274060" />
          <line x1="40" y1="62" x2="80" y2="62" stroke="#4D6D94" />
        </g>
      );
    // 14. Fluffy Cloud Throw Pillow
    case 14:
      return (
        <g stroke={INK} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path
            d="M28 70H72C80 70 86 64 86 56C86 49 80 43 73 43C72 33 63 26 52 26C42 26 34 32 32 41C23 41 16 48 16 56C16 64 21 70 28 70Z"
            fill="#F9F7F2"
          />
          <circle cx="42" cy="52" r="2" fill={INK} stroke="none" />
          <circle cx="58" cy="52" r="2" fill={INK} stroke="none" />
          <path d="M46 57Q50 61 54 57" strokeWidth="2" />
        </g>
      );
    // 15. Modern Standing Floor Lamp
    case 15:
      return (
        <g stroke={INK} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <ellipse cx="50" cy="86" rx="18" ry="5" fill="#4A4E57" />
          <line x1="50" y1="36" x2="50" y2="85" strokeWidth="3.4" />
          <path d="M32 38L39 14H61L68 38Z" fill="#F5E5C0" />
          <path d="M36 38H64L70 52H30L36 38Z" fill="#FDE69E" opacity="0.45" stroke="none" />
        </g>
      );
    // 16. Mini Tabletop Bookshelf Organizer
    case 16:
      return (
        <g stroke={INK} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M16 74H84V44L72 38V74M16 74V40L28 36V74" fill="#D6A46D" />
          <rect x="28" y="34" width="10" height="40" fill="#2A6F68" />
          <rect x="38" y="40" width="10" height="34" fill="#E09F3E" />
          <rect x="48" y="32" width="11" height="42" fill="#3B5B8A" />
          <rect x="59" y="42" width="12" height="32" fill="#C45B4D" />
        </g>
      );
    // 17. Classic Wooden Wall Clock
    case 17:
      return (
        <g stroke={INK} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="50" cy="50" r="34" fill="#B9824D" />
          <circle cx="50" cy="50" r="27" fill="#FBF8F1" />
          <line x1="50" y1="50" x2="50" y2="33" strokeWidth="2.8" />
          <line x1="50" y1="50" x2="64" y2="54" strokeWidth="2.6" />
          <circle cx="50" cy="50" r="3" fill="#B9824D" />
          <circle cx="50" cy="28" r="1.5" fill={INK} stroke="none" />
          <circle cx="72" cy="50" r="1.5" fill={INK} stroke="none" />
          <circle cx="50" cy="72" r="1.5" fill={INK} stroke="none" />
          <circle cx="28" cy="50" r="1.5" fill={INK} stroke="none" />
        </g>
      );
    // 18. Glowing Neon "Focus" Wall Sign
    case 18:
      return (
        <g stroke={INK} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
          <rect x="12" y="28" width="76" height="44" rx="10" fill="#1C2736" />
          <rect x="17" y="33" width="66" height="34" rx="7" stroke="#53D2C4" strokeWidth="2.5" />
          <text
            x="50"
            y="56"
            textAnchor="middle"
            fill="#8CF0E4"
            stroke="none"
            fontSize="18"
            fontWeight="700"
            fontFamily="sans-serif"
          >
            FOCUS
          </text>
        </g>
      );
    // 19. Miniature World Globe on a Brass Stand
    case 19:
      return (
        <g stroke={INK} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="50" cy="42" r="22" fill="#63A8D1" />
          <path d="M40 30C46 32 48 40 42 46C38 50 36 44 36 38Z" fill="#67A876" stroke="none" />
          <path d="M54 28C62 32 66 44 58 50C54 52 50 44 54 36Z" fill="#67A876" stroke="none" />
          <path d="M32 62C46 72 68 62 72 38" stroke="#C99B3E" strokeWidth="3.2" />
          <line x1="50" y1="68" x2="50" y2="82" stroke="#C99B3E" strokeWidth="3.5" />
          <ellipse cx="50" cy="84" rx="16" ry="4.5" fill="#C99B3E" />
        </g>
      );
    // 20. Wooden Storage Chest for Gear
    case 20:
      return (
        <g stroke={INK} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <rect x="16" y="32" width="68" height="48" rx="5" fill="#B57B45" />
          <rect x="16" y="32" width="68" height="16" rx="4" fill="#C98E55" />
          <rect x="26" y="32" width="8" height="48" fill="#5A4638" />
          <rect x="66" y="32" width="8" height="48" fill="#5A4638" />
          <rect x="44" y="43" width="12" height="11" rx="2" fill="#E3B857" />
        </g>
      );
    // 21. Soft Sky-Blue Window Curtains
    case 21:
      return (
        <g stroke={INK} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
          <line x1="12" y1="18" x2="88" y2="18" strokeWidth="3.5" />
          <path d="M18 18H44C42 42 36 52 28 54C36 60 38 74 36 86H18V18Z" fill="#89BFE0" />
          <path d="M82 18H56C58 42 64 52 72 54C64 60 62 74 64 86H82V18Z" fill="#89BFE0" />
          <rect x="18" y="51" width="14" height="5" rx="2" fill="#E3BC67" />
          <rect x="68" y="51" width="14" height="5" rx="2" fill="#E3BC67" />
        </g>
      );
    // 22. Compact Wooden Side Table
    case 22:
      return (
        <g stroke={INK} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <ellipse cx="50" cy="34" rx="30" ry="9" fill="#D9A874" />
          <line x1="34" y1="42" x2="26" y2="82" strokeWidth="3.2" />
          <line x1="66" y1="42" x2="74" y2="82" strokeWidth="3.2" />
          <line x1="50" y1="43" x2="50" y2="80" strokeWidth="3" />
          <line x1="30" y1="66" x2="70" y2="66" strokeWidth="2.4" />
        </g>
      );
    // 23. Ceramic Mug & Coaster Set
    case 23:
      return (
        <g stroke={INK} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <ellipse cx="48" cy="78" rx="26" ry="6" fill="#C48F58" />
          <rect x="28" y="38" width="38" height="36" rx="7" fill="#3B827A" />
          <path d="M66 45H73C78 45 78 65 73 65H66" strokeWidth="3.4" />
          <path d="M38 28C38 22 42 22 42 16M48 30C48 24 52 24 52 18M58 28C58 22 62 22 62 16" stroke="#B8A99A" />
        </g>
      );
    // 24. Sleek Desktop Monitor & Keyboard Setup
    case 24:
      return (
        <g stroke={INK} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
          <rect x="16" y="18" width="68" height="44" rx="5" fill="#2A3544" />
          <rect x="21" y="23" width="58" height="34" rx="2" fill="#4E789C" />
          <line x1="28" y1="33" x2="54" y2="33" stroke="#9EE6DC" strokeWidth="2.4" />
          <line x1="28" y1="41" x2="66" y2="41" stroke="#E5F1FA" strokeWidth="2" />
          <rect x="44" y="62" width="12" height="10" fill="#525D6B" />
          <rect x="34" y="72" width="32" height="5" rx="2" fill="#3A4554" />
          <rect x="22" y="80" width="56" height="8" rx="2.5" fill="#E3E6EA" />
        </g>
      );
    // 25. Hexagon Acoustic Wall Panels
    case 25:
      return (
        <g stroke={INK} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
          <polygon points="36,20 50,28 50,44 36,52 22,44 22,28" fill="#2B6E67" />
          <polygon points="64,20 78,28 78,44 64,52 50,44 50,28" fill="#E3B35C" />
          <polygon points="50,44 64,52 64,68 50,76 36,68 36,52" fill="#465D7E" />
        </g>
      );
    // 26. Hanging Macramé Wall Shelf
    case 26:
      return (
        <g stroke={INK} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="50" cy="14" r="4" fill="#C99660" />
          <line x1="50" y1="18" x2="22" y2="56" />
          <line x1="50" y1="18" x2="78" y2="56" />
          <rect x="16" y="56" width="68" height="9" rx="2.5" fill="#D6A56E" />
          <path d="M24 65V82M34 65V78M50 65V84M66 65V78M76 65V82" stroke="#D8C8B4" strokeWidth="2.4" />
          <rect x="40" y="38" width="20" height="18" rx="3" fill="#6AA884" />
        </g>
      );
    // 27. Small Tabletop Zen Water Fountain
    case 27:
      return (
        <g stroke={INK} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
          <path d="M18 64H82C80 78 68 84 50 84C32 84 20 78 18 64Z" fill="#5D6B73" />
          <ellipse cx="50" cy="64" rx="32" ry="7" fill="#7AC3D8" />
          <rect x="34" y="42" width="32" height="12" rx="5" fill="#7D8C94" />
          <rect x="40" y="26" width="20" height="12" rx="4" fill="#95A4AC" />
          <path d="M50 38V64" stroke="#B6ECFA" strokeWidth="4" />
        </g>
      );
    // 28. Cozy Window Seat Cushion
    case 28:
      return (
        <g stroke={INK} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <rect x="12" y="56" width="76" height="22" rx="8" fill="#5C857A" />
          <rect x="18" y="34" width="24" height="24" rx="6" fill="#E8B86D" />
          <rect x="58" y="36" width="22" height="22" rx="6" fill="#D57D61" />
          <line x1="34" y1="67" x2="66" y2="67" stroke="#3E6158" strokeDasharray="4 4" />
        </g>
      );
    // 29. Tall Wooden Bookcase Full of Books
    case 29:
      return (
        <g stroke={INK} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
          <rect x="20" y="12" width="60" height="76" rx="4" fill="#B9824D" />
          <rect x="25" y="18" width="50" height="18" fill="#8B5E34" />
          <rect x="25" y="41" width="50" height="18" fill="#8B5E34" />
          <rect x="25" y="64" width="50" height="18" fill="#8B5E34" />
          <rect x="28" y="21" width="8" height="15" fill="#3B827A" />
          <rect x="37" y="23" width="9" height="13" fill="#E5B65C" />
          <rect x="47" y="20" width="8" height="16" fill="#C95E4F" />
          <rect x="29" y="44" width="10" height="15" fill="#4A6D94" />
          <rect x="40" y="46" width="8" height="13" fill="#6FA37A" />
          <rect x="52" y="43" width="12" height="16" fill="#E2A45A" />
          <rect x="30" y="67" width="14" height="15" fill="#C76952" />
          <rect x="46" y="69" width="18" height="13" fill="#407E77" />
        </g>
      );
    // 30. Hanging Miniature Solar System Mobile
    case 30:
      return (
        <g stroke={INK} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <line x1="50" y1="10" x2="50" y2="26" />
          <line x1="16" y1="26" x2="84" y2="26" strokeWidth="2.6" />
          <line x1="22" y1="26" x2="22" y2="54" />
          <line x1="50" y1="26" x2="50" y2="48" />
          <line x1="78" y1="26" x2="78" y2="62" />
          <circle cx="50" cy="54" r="11" fill="#F4C14A" />
          <circle cx="22" cy="60" r="7" fill="#5DA2D5" />
          <circle cx="78" cy="68" r="8" fill="#D98B5A" />
          <ellipse cx="78" cy="68" rx="14" ry="3.5" stroke="#E5C878" strokeWidth="2" />
        </g>
      );
    // 31. Framed Watercolor Art Canvas
    case 31:
      return (
        <g stroke={INK} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
          <rect x="16" y="18" width="68" height="64" rx="4" fill="#C99660" />
          <rect x="22" y="24" width="56" height="52" fill="#F8F3E8" />
          <circle cx="62" cy="36" r="8" fill="#F2C063" stroke="none" />
          <path d="M22 64L40 46L54 58L66 48L78 62V76H22V64Z" fill="#5D9A8B" stroke="none" />
          <path d="M22 68L48 56L78 70V76H22V68Z" fill="#356862" stroke="none" />
        </g>
      );
    // 32. Retro Music Player on a Stand
    case 32:
      return (
        <g stroke={INK} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <rect x="20" y="34" width="60" height="32" rx="5" fill="#C98D54" />
          <circle cx="44" cy="50" r="11" fill="#2A2F36" />
          <circle cx="44" cy="50" r="4" fill="#E3A857" />
          <path d="M62 42L70 50" strokeWidth="2.5" />
          <circle cx="70" cy="58" r="3" fill="#E3E6EA" />
          <line x1="28" y1="66" x2="22" y2="86" strokeWidth="3" />
          <line x1="72" y1="66" x2="78" y2="86" strokeWidth="3" />
        </g>
      );
    // 33. Warm Fairy String Lights for the Wall
    case 33:
      return (
        <g stroke={INK} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M10 34Q50 64 90 34" strokeWidth="2.4" />
          <circle cx="22" cy="43" r="5" fill="#FFE082" />
          <circle cx="36" cy="50" r="5.5" fill="#FFD166" />
          <circle cx="50" cy="53" r="6" fill="#FFE082" />
          <circle cx="64" cy="50" r="5.5" fill="#FFD166" />
          <circle cx="78" cy="43" r="5" fill="#FFE082" />
        </g>
      );
    // 34. Sleek Modern Wardrobe Closet
    case 34:
      return (
        <g stroke={INK} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <rect x="20" y="14" width="60" height="72" rx="4" fill="#CFA16C" />
          <line x1="50" y1="14" x2="50" y2="86" />
          <line x1="44" y1="44" x2="44" y2="56" strokeWidth="3" />
          <line x1="56" y1="44" x2="56" y2="56" strokeWidth="3" />
          <line x1="20" y1="74" x2="80" y2="74" />
        </g>
      );
    // 35. Plush Floor Sitting Cushion
    case 35:
      return (
        <g stroke={INK} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <ellipse cx="50" cy="60" rx="34" ry="18" fill="#B56555" />
          <ellipse cx="50" cy="54" rx="34" ry="16" fill="#D5826F" />
          <circle cx="50" cy="54" r="4" fill="#9A4E3E" />
          <path d="M50 38V50M50 58V70M22 54H44M56 54H78" stroke="#A65544" strokeWidth="1.8" />
        </g>
      );

    // B. 35 Clothes & Accessories Items (36–70)
    // 36. Cozy Navy Blue Hoodie
    case 36:
      return (
        <g stroke={INK} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M32 22C38 14 62 14 68 22L86 40L76 52L68 44V82H32V44L24 52L14 40L32 22Z" fill="#2A4263" />
          <rect x="38" y="60" width="24" height="14" rx="4" fill="#3B5982" />
          <line x1="45" y1="28" x2="45" y2="44" stroke="#E8EDF2" strokeWidth="2.4" />
          <line x1="55" y1="28" x2="55" y2="44" stroke="#E8EDF2" strokeWidth="2.4" />
        </g>
      );
    // 37. Classic Denim Jacket
    case 37:
      return (
        <g stroke={INK} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M30 22L42 18L50 28L58 18L70 22L86 42L75 52L68 44V82H32V44L25 52L14 42L30 22Z" fill="#4B729E" />
          <line x1="50" y1="28" x2="50" y2="82" />
          <rect x="36" y="42" width="10" height="10" rx="1.5" fill="#3D5E85" />
          <rect x="54" y="42" width="10" height="10" rx="1.5" fill="#3D5E85" />
        </g>
      );
    // 38. Emerald Green Varsity Jacket
    case 38:
      return (
        <g stroke={INK} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M32 22L14 42L24 52L32 44V22Z" fill="#F2EADF" />
          <path d="M68 22L86 42L76 52L68 44V22Z" fill="#F2EADF" />
          <rect x="32" y="22" width="36" height="60" rx="3" fill="#1F6E54" />
          <line x1="50" y1="22" x2="50" y2="82" stroke="#F2EADF" strokeWidth="2.6" />
          <text x="60" y="46" fill="#F4C95D" stroke="none" fontSize="14" fontWeight="800">N</text>
        </g>
      );
    // 39. Black Techwear Windbreaker
    case 39:
      return (
        <g stroke={INK} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M34 18H66L86 42L75 52L68 44V82H32V44L25 52L14 42L34 18Z" fill="#272D36" />
          <line x1="50" y1="18" x2="50" y2="82" stroke="#53B8AD" strokeWidth="2.4" />
          <line x1="36" y1="54" x2="46" y2="54" stroke="#53B8AD" strokeWidth="2" />
          <line x1="54" y1="54" x2="64" y2="54" stroke="#53B8AD" strokeWidth="2" />
        </g>
      );
    // 40. Striped Cotton T-Shirt
    case 40:
      return (
        <g stroke={INK} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M32 22C38 28 62 28 68 22L84 36L74 48L68 44V80H32V44L26 48L16 36L32 22Z" fill="#F7F3EA" />
          <line x1="32" y1="40" x2="68" y2="40" stroke="#2D6A68" strokeWidth="4" />
          <line x1="32" y1="52" x2="68" y2="52" stroke="#2D6A68" strokeWidth="4" />
          <line x1="32" y1="64" x2="68" y2="64" stroke="#2D6A68" strokeWidth="4" />
        </g>
      );
    // 41. Mustard Yellow Knit Sweater
    case 41:
      return (
        <g stroke={INK} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M32 20H68L86 42L76 52L68 44V82H32V44L24 52L14 42L32 20Z" fill="#D9A036" />
          <path d="M34 42L42 50L50 42L58 50L66 42" stroke="#F4D387" strokeWidth="2.4" />
          <path d="M34 58L42 66L50 58L58 66L66 58" stroke="#F4D387" strokeWidth="2.4" />
        </g>
      );
    // 42. Red & White Sporty Tracksuit Jacket
    case 42:
      return (
        <g stroke={INK} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M32 22H68L86 42L76 52L68 44V82H32V44L24 52L14 42L32 22Z" fill="#C84B42" />
          <rect x="32" y="42" width="36" height="14" fill="#F9F7F2" stroke="none" />
          <line x1="50" y1="22" x2="50" y2="82" />
        </g>
      );
    // 43. Crisp White Button-Up Shirt
    case 43:
      return (
        <g stroke={INK} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M34 20L50 30L66 20L84 40L74 50L68 44V82H32V44L26 50L16 40L34 20Z" fill="#FFFFFF" />
          <line x1="50" y1="30" x2="50" y2="82" />
          <circle cx="50" cy="44" r="1.8" fill={INK} stroke="none" />
          <circle cx="50" cy="56" r="1.8" fill={INK} stroke="none" />
          <circle cx="50" cy="68" r="1.8" fill={INK} stroke="none" />
        </g>
      );
    // 44. Sleeveless Navy Puffer Vest
    case 44:
      return (
        <g stroke={INK} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M34 18H66L72 34V82H28V34L34 18Z" fill="#2A405C" />
          <line x1="28" y1="38" x2="72" y2="38" stroke="#425E82" />
          <line x1="28" y1="54" x2="72" y2="54" stroke="#425E82" />
          <line x1="28" y1="70" x2="72" y2="70" stroke="#425E82" />
          <line x1="50" y1="18" x2="50" y2="82" />
        </g>
      );
    // 45. Comfy Heather-Gray Zip-Up Sweatshirt
    case 45:
      return (
        <g stroke={INK} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M32 22H68L86 42L76 52L68 44V82H32V44L24 52L14 42L32 22Z" fill="#9AA4AE" />
          <line x1="50" y1="22" x2="50" y2="82" stroke="#E8ECF0" strokeWidth="2.6" />
          <rect x="36" y="60" width="10" height="12" rx="2" fill="#848F9A" />
          <rect x="54" y="60" width="10" height="12" rx="2" fill="#848F9A" />
        </g>
      );
    // 46. Casual Dark Blue Jeans
    case 46:
      return (
        <g stroke={INK} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M28 18H72L70 84H54L50 48L46 84H30L28 18Z" fill="#32527B" />
          <line x1="28" y1="28" x2="72" y2="28" stroke="#E0B66B" />
        </g>
      );
    // 47. Olive Green Cargo Pants
    case 47:
      return (
        <g stroke={INK} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M28 18H72L70 84H54L50 48L46 84H30L28 18Z" fill="#5D6F4B" />
          <rect x="26" y="46" width="11" height="14" rx="2" fill="#4D5D3E" />
          <rect x="63" y="46" width="11" height="14" rx="2" fill="#4D5D3E" />
        </g>
      );
    // 48. Black Athletic Joggers
    case 48:
      return (
        <g stroke={INK} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M30 18H70L68 82H55L50 48L45 82H32L30 18Z" fill="#2A3038" />
          <line x1="34" y1="24" x2="34" y2="76" stroke="#E2E6EB" strokeWidth="2.2" />
          <line x1="66" y1="24" x2="66" y2="76" stroke="#E2E6EB" strokeWidth="2.2" />
        </g>
      );
    // 49. Classic Khaki Chinos
    case 49:
      return (
        <g stroke={INK} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M28 18H72L69 84H54L50 48L46 84H31L28 18Z" fill="#CBB084" />
          <line x1="28" y1="27" x2="72" y2="27" stroke="#8C6D46" />
        </g>
      );
    // 50. Sporty Football Shorts
    case 50:
      return (
        <g stroke={INK} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M24 28H76L80 72H55L50 56L45 72H20L24 28Z" fill="#235789" />
          <line x1="24" y1="36" x2="76" y2="36" stroke="#F4F6F8" strokeWidth="3" />
        </g>
      );
    // 51. White High-Top Sneakers
    case 51:
      return (
        <g stroke={INK} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M24 28H46V52L76 58C82 60 84 68 82 74H22V28Z" fill="#F8F7F4" />
          <rect x="22" y="68" width="60" height="8" rx="3" fill="#D9DDD8" />
          <line x1="46" y1="38" x2="54" y2="38" />
          <line x1="46" y1="46" x2="56" y2="46" />
        </g>
      );
    // 52. Neon-Accented Running Shoes
    case 52:
      return (
        <g stroke={INK} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M20 44L42 36L56 50L78 54C84 56 86 66 80 72H20V44Z" fill="#2D3C4E" />
          <path d="M20 66H82L78 75H22Z" fill="#46D6B8" />
          <path d="M34 54L56 48" stroke="#F4D35E" strokeWidth="3" />
        </g>
      );
    // 53. Cozy Fuzzy Indoor Slippers
    case 53:
      return (
        <g stroke={INK} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <ellipse cx="34" cy="54" rx="14" ry="26" fill="#E3C19D" />
          <ellipse cx="66" cy="54" rx="14" ry="26" fill="#E3C19D" />
          <ellipse cx="34" cy="46" rx="10" ry="12" fill="#F7EFE4" />
          <ellipse cx="66" cy="46" rx="10" ry="12" fill="#F7EFE4" />
        </g>
      );
    // 54. Classic Canvas Skate Shoes
    case 54:
      return (
        <g stroke={INK} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M20 46H48L62 56H80C84 56 86 64 82 72H20V46Z" fill="#3D4C5C" />
          <rect x="20" y="66" width="62" height="8" rx="2.5" fill="#F9F7F2" />
          <path d="M30 58Q44 50 58 60" stroke="#F9F7F2" strokeWidth="2.4" />
        </g>
      );
    // 55. Rugged Leather Adventure Boots
    case 55:
      return (
        <g stroke={INK} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M26 24H50V52L76 58C82 60 84 68 80 76H24V24Z" fill="#8C532E" />
          <rect x="24" y="70" width="58" height="8" rx="2" fill="#3D2B22" />
          <rect x="26" y="24" width="24" height="8" rx="2" fill="#C48F58" />
        </g>
      );
    // 56. Stylish Baseball Cap
    case 56:
      return (
        <g stroke={INK} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M22 60C22 38 36 28 52 28C68 28 78 38 78 60H22Z" fill="#2A6F68" />
          <path d="M52 58H88C84 66 68 68 50 64Z" fill="#1F544F" />
          <circle cx="50" cy="26" r="3" fill="#E3B35C" />
        </g>
      );
    // 57. Warm Knitted Beanie Hat
    case 57:
      return (
        <g stroke={INK} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="50" cy="22" r="8" fill="#E3B35C" />
          <path d="M24 62C24 38 35 28 50 28C65 28 76 38 76 62H24Z" fill="#B85C4B" />
          <rect x="20" y="60" width="60" height="16" rx="6" fill="#9E4B3C" />
          <line x1="34" y1="60" x2="34" y2="76" />
          <line x1="50" y1="60" x2="50" y2="76" />
          <line x1="66" y1="60" x2="66" y2="76" />
        </g>
      );
    // 58. Blue-Light Blocking Stylish Glasses
    case 58:
      return (
        <g stroke={INK} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
          <rect x="14" y="38" width="30" height="24" rx="7" fill="#CBEAF7" fillOpacity="0.55" />
          <rect x="56" y="38" width="30" height="24" rx="7" fill="#CBEAF7" fillOpacity="0.55" />
          <path d="M44 48Q50 44 56 48" />
          <line x1="20" y1="45" x2="28" y2="53" stroke="#FFFFFF" strokeWidth="2" />
          <line x1="62" y1="45" x2="70" y2="53" stroke="#FFFFFF" strokeWidth="2" />
        </g>
      );
    // 59. Over-Ear Wireless Studio Headphones
    case 59:
      return (
        <g stroke={INK} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M22 56V46C22 28 34 18 50 18C66 18 78 28 78 46V56" strokeWidth="5" />
          <rect x="14" y="48" width="16" height="30" rx="7" fill="#32506B" />
          <rect x="70" y="48" width="16" height="30" rx="7" fill="#32506B" />
          <rect x="24" y="52" width="6" height="22" rx="3" fill="#E3B35C" />
          <rect x="70" y="52" width="6" height="22" rx="3" fill="#E3B35C" />
        </g>
      );
    // 60. Smart Digital Wristwatch
    case 60:
      return (
        <g stroke={INK} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <rect x="40" y="12" width="20" height="76" rx="6" fill="#3D4C5C" />
          <rect x="30" y="30" width="40" height="40" rx="9" fill="#1F2833" />
          <rect x="35" y="35" width="30" height="30" rx="5" fill="#2A6F68" />
          <text x="50" y="54" textAnchor="middle" fill="#F9F7F2" stroke="none" fontSize="11" fontWeight="700">25:00</text>
        </g>
      );
    // 61. Sleek Canvas Study Backpack
    case 61:
      return (
        <g stroke={INK} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M40 22C40 14 60 14 60 22" strokeWidth="3" />
          <rect x="24" y="22" width="52" height="62" rx="14" fill="#466B66" />
          <rect x="32" y="52" width="36" height="24" rx="6" fill="#C99660" />
          <line x1="36" y1="60" x2="64" y2="60" />
        </g>
      );
    // 62. Cozy Plaid Winter Scarf
    case 62:
      return (
        <g stroke={INK} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
          <rect x="20" y="24" width="60" height="20" rx="8" fill="#B54B43" />
          <rect x="52" y="42" width="20" height="38" rx="4" fill="#B54B43" />
          <line x1="32" y1="24" x2="32" y2="44" stroke="#F0C76E" strokeWidth="2.4" />
          <line x1="50" y1="24" x2="50" y2="44" stroke="#284B63" strokeWidth="2.4" />
          <line x1="52" y1="58" x2="72" y2="58" stroke="#F0C76E" strokeWidth="2.4" />
          <path d="M56 80V86M62 80V86M68 80V86" />
        </g>
      );
    // 63. Fingerless Focus/Gaming Gloves
    case 63:
      return (
        <g stroke={INK} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
          <path d="M26 42H58L66 56L58 62V78H28V42Z" fill="#323C4A" />
          <rect x="26" y="70" width="32" height="10" rx="3" fill="#2A6F68" />
          <line x1="34" y1="32" x2="34" y2="42" strokeWidth="4" />
          <line x1="42" y1="30" x2="42" y2="42" strokeWidth="4" />
          <line x1="50" y1="32" x2="50" y2="42" strokeWidth="4" />
        </g>
      );
    // 64. Minimalist Leather Belt
    case 64:
      return (
        <g stroke={INK} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <ellipse cx="50" cy="52" rx="34" ry="18" fill="#8C532E" />
          <ellipse cx="50" cy="48" rx="26" ry="11" fill="#FAF8F4" />
          <rect x="40" y="62" width="20" height="14" rx="2.5" fill="#E3B35C" />
        </g>
      );
    // 65. Striped Cozy Crew Socks
    case 65:
      return (
        <g stroke={INK} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M30 18H50V56L68 64C74 68 72 78 64 80L30 74V18Z" fill="#F4EDE1" />
          <line x1="30" y1="28" x2="50" y2="28" stroke="#2A6F68" strokeWidth="4" />
          <line x1="30" y1="38" x2="50" y2="38" stroke="#D98B48" strokeWidth="4" />
        </g>
      );
    // 66. Ninja-Style Focus Headband
    case 66:
      return (
        <g stroke={INK} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <rect x="14" y="38" width="62" height="16" rx="6" fill="#343E63" />
          <rect x="34" y="40" width="22" height="12" rx="2" fill="#D0D7E2" />
          <path d="M74 44L88 36L84 48L90 58L74 52Z" fill="#343E63" />
        </g>
      );
    // 67. Elegant Traditional White Thobe
    case 67:
      return (
        <g stroke={INK} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
          <path d="M36 16H64L84 36L74 46L66 40L70 86H30L34 40L26 46L16 36L36 16Z" fill="#FCFBF7" />
          <rect x="44" y="14" width="12" height="7" rx="2" fill="#EFECE3" />
          <line x1="50" y1="21" x2="50" y2="42" stroke="#C9A24E" strokeWidth="2.4" />
        </g>
      );
    // 68. Creative Artist's Apron
    case 68:
      return (
        <g stroke={INK} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
          <path d="M38 28V16H62V28" strokeWidth="2.6" />
          <path d="M32 28H68L74 84H26L32 28Z" fill="#D59A4E" />
          <rect x="36" y="54" width="28" height="18" rx="3" fill="#B87E36" />
          <circle cx="44" cy="42" r="3" fill="#4EA8DE" stroke="none" />
          <circle cx="58" cy="46" r="2.5" fill="#E07A5F" stroke="none" />
        </g>
      );
    // 69. Futuristic Space Helmet (Rare Reward)
    case 69:
      return (
        <g stroke={INK} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="50" cy="48" r="32" fill="#F2F4F8" />
          <path d="M28 46C28 32 38 26 50 26C62 26 72 32 72 46C72 58 62 64 50 64C38 64 28 58 28 46Z" fill="#2A4263" />
          <path d="M36 36C42 32 52 32 58 36" stroke="#8CE8DF" strokeWidth="3" />
          <rect x="30" y="76" width="40" height="8" rx="4" fill="#E3B35C" />
        </g>
      );
    // 70. Golden Champion Cape (Mastery Reward)
    case 70:
    default:
      return (
        <g stroke={INK} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M32 24H68L84 82C66 76 34 76 16 82L32 24Z" fill="#E8B84B" />
          <path d="M38 24H62L72 78C58 74 42 74 28 78L38 24Z" fill="#F5CF6E" />
          <circle cx="34" cy="24" r="5" fill="#2A6F68" />
          <circle cx="66" cy="24" r="5" fill="#2A6F68" />
          <path d="M50 38L53 45L61 46L55 51L57 59L50 55L43 59L45 51L39 46L47 45Z" fill="#FFF4CC" />
        </g>
      );
  }
}
