/* Who is standing beside the name in the header. Everyone is drawn on the logo's own 32-unit
   grid and fills it from top to bottom, so beside the "A" tile they are the same size and
   share its edges. All of them are in the markup and CSS shows the one in season (see
   "Seasons" in globals.css), so the right one is there on the first paint. */
const COAL = '#1f1f1f';

export default function SeasonGuest({ className = '' }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden className={`guest ${className}`} fill="none" strokeLinecap="round" strokeLinejoin="round">
      <g className="guest-snowman">
        <path d="M8 21.4L2.4 16.6M24 21.4L29.6 16.6" stroke="#92643c" strokeWidth="1.8" />
        <g className="snow-edge" fill="#fff" strokeWidth="1.3">
          <circle cx="16" cy="22.4" r="8.9" />
          <circle cx="16" cy="11.8" r="6.8" />
        </g>
        <circle cx="13.3" cy="10.8" r="1.25" fill={COAL} />
        <circle cx="18.7" cy="10.8" r="1.25" fill={COAL} />
        <path d="M15.4 12.4L23.4 14.2L15.4 15.6Z" fill="#f97316" />
        <circle cx="16" cy="23.6" r="1.25" fill={COAL} />
        <circle cx="16" cy="27.8" r="1.25" fill={COAL} />
        <path d="M10.6 17.6Q16 20.6 21.4 17.6M20.2 18.8L21.2 23.8" stroke="#e23b3b" strokeWidth="3.2" />
      </g>
      <g className="hat-winter">
        <path d="M10.8 6.4V.2H21.2V6.4Z" className="fill-hat" />
        <path d="M10.8 4.2H21.2" stroke="#e23b3b" strokeWidth="2" strokeLinecap="butt" />
        <path d="M8.4 6.6H23.6" className="stroke-hat" strokeWidth="2.2" />
      </g>
      <g className="hat-christmas">
        <path d="M9.4 6.6C9.6-1 18.4-1.6 26 4.4C23.4 3.8 22.4 4.8 22.6 6.6Z" fill="#dc2f2f" />
        <path d="M9.4 6.8H22.6" className="stroke-edge" strokeWidth="4.6" />
        <path d="M9.4 6.8H22.6" stroke="#fff" strokeWidth="3.2" />
        <circle cx="26" cy="5.6" r="2.3" className="snow-edge" fill="#fff" strokeWidth=".9" />
      </g>
      <g className="hat-new-year">
        <path d="M10.8 8.8L16 .8L21.2 8.8Q16 6.8 10.8 8.8Z" fill="#f5b638" />
        <path d="M13.2 5.9L18.6 5.3" stroke="#e23b3b" strokeWidth="1.5" />
        <circle cx="16" cy="1.6" r="1.6" fill="#4f7cc4" />
      </g>
      <g className="guest-lunar-new-year">
        <path d="M16 .6V4M16 24V31.4M12.6 24V29.4M19.4 24V29.4" stroke="#d99a2b" strokeWidth="1.4" />
        <ellipse cx="16" cy="14" rx="12.4" ry="9.4" fill="#d92d2d" />
        <ellipse cx="16" cy="14" rx="5.6" ry="9.4" stroke="#f0b94a" strokeWidth="1.2" />
        <path d="M11.8 4.8H20.2M11.8 23.2H20.2" stroke="#f0b94a" strokeWidth="2.8" />
      </g>
      <g className="guest-halloween">
        <path d="M16 8Q15.6 3 19.6 1.6" stroke="#5b7f2b" strokeWidth="3" />
        <ellipse cx="8.2" cy="19.6" rx="7.8" ry="10.6" fill="#e8650f" />
        <ellipse cx="23.8" cy="19.6" rx="7.8" ry="10.6" fill="#e8650f" />
        <ellipse cx="16" cy="19.4" rx="8.4" ry="12.2" fill="#f97e1c" />
        <path d="M7.6 17.8L10.6 12.8L13.6 17.8ZM18.4 17.8L21.4 12.8L24.4 17.8ZM6.4 21.4Q16 25.4 25.6 21.4Q22.8 28.4 16 28.4Q9.2 28.4 6.4 21.4Z" fill={COAL} />
      </g>
      <g className="guest-diwali">
        <g className="flame">
          <path d="M16 .4C20.6 6.2 22.4 9.6 22.4 12.8A6.4 6.4 0 0 1 9.6 12.8C9.6 9.6 11.4 6.2 16 .4Z" fill="#f59e0b" />
          <path d="M16 7.6C18.4 10.6 19.2 12.2 19.2 13.8A3.2 3.2 0 0 1 12.8 13.8C12.8 12.2 13.6 10.6 16 7.6Z" fill="#fef0b8" />
        </g>
        <path d="M.8 20.4Q16 25.4 31.2 20.4Q29.2 31.8 16 31.8Q2.8 31.8 .8 20.4Z" fill="#b9501f" />
        <path d="M6.4 26Q16 29.4 25.6 26" stroke="#f5b638" strokeWidth="1.8" strokeDasharray=".1 3.8" />
      </g>
    </svg>
  );
}
