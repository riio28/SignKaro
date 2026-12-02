import React, { useState } from 'react';

export const PixieCompanion: React.FC = () => {
  const [open, setOpen] = useState(false);

  return (
    <div className="sb-pixie" aria-label="Pixie accessibility companion">
      {open && (
        <div className="sb-pixie__bubble" role="status">
          <strong>Hi, I’m Pixie ✨</strong>
          I’m your SignKaro companion. Choose Translate to turn speech or text into sign,
          Live Call to communicate in a room, or Learn to practise signs with your camera.
          Your 3D signing character remains the main sign interpreter.
        </div>
      )}
      <button
        type="button"
        className="sb-pixie__toggle"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-label={open ? 'Close Pixie help' : 'Open Pixie help'}
        title="Meet Pixie"
      >
        <svg className="sb-pixie__svg" viewBox="0 0 72 72" role="img" aria-label="Pixie, a friendly lavender companion">
          <path className="sb-pixie__spark" d="M12 17l2-5 2 5 5 2-5 2-2 5-2-5-5-2z" fill="#b59bdc"/>
          <path d="M54 10l1.5-3 1.5 3 3 1.5-3 1.5-1.5 3-1.5-3-3-1.5z" fill="#e7a9c2"/>
          <ellipse cx="36" cy="63" rx="19" ry="4" fill="#b9acd0" opacity=".35"/>
          <path d="M18 34c0-15 8-24 19-24 12 0 20 10 18 25l-3 17H22z" fill="#8d78b8"/>
          <path d="M20 32c1-13 8-20 17-20 10 0 17 8 17 20-5-4-9-8-12-13-5 7-12 11-22 13z" fill="#6e5a96"/>
          <ellipse cx="36" cy="37" rx="16" ry="18" fill="#f7d9c9"/>
          <path d="M24 34q4-4 8 0M41 34q4-4 8 0" fill="none" stroke="#59476e" strokeWidth="2" strokeLinecap="round"/>
          <ellipse cx="30" cy="39" rx="2" ry="2.8" fill="#493b60"/>
          <ellipse cx="43" cy="39" rx="2" ry="2.8" fill="#493b60"/>
          <path d="M34 47q3 3 6 0" fill="none" stroke="#b56f83" strokeWidth="1.8" strokeLinecap="round"/>
          <ellipse cx="25" cy="44" rx="3" ry="1.8" fill="#e9a7ad" opacity=".65"/>
          <ellipse cx="47" cy="44" rx="3" ry="1.8" fill="#e9a7ad" opacity=".65"/>
          <path d="M25 54q11-7 22 0l5 8H20z" fill="#d7c9f1"/>
          <path d="M25 58q-8-4-10-10" fill="none" stroke="#f2c9b9" strokeWidth="5" strokeLinecap="round"/>
          <g className="sb-pixie__hand">
            <path d="M51 55q6-5 7-12l1-8q.5-3 2.5-2.5t1.5 3l-.5 6 2-7q1-3 3-2t1 4l-2 9q-1 8-8 12z" fill="#f4cdbd" stroke="#dba99c" strokeWidth="1"/>
            <path d="M60 42l-1 4" stroke="#dba99c" strokeWidth="1" strokeLinecap="round"/>
          </g>
          <path d="M10 49l1.5-3 1.5 3 3 1.5-3 1.5-1.5 3-1.5-3-3-1.5z" fill="#9ec8e9"/>
        </svg>
      </button>
    </div>
  );
};
