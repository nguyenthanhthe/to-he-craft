/** Layered paper cutout shared by the invitation and the last film shot. */
export function CarpPrint({ pigment }: { pigment?: string }) {
  return (
    <svg className="carp-print" viewBox="0 0 360 220" fill="none" aria-hidden="true">
      <g stroke="#79361c" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round">
        <circle cx="186" cy="108" r="91" fill="#ffe8a4" stroke="#ffeec2" strokeWidth="6"/>
        <circle cx="186" cy="108" r="84" stroke="#d99645" strokeDasharray="1 5"/>
        <g fill="#ffefbe" stroke="#ba7837" strokeWidth="1.6">
          <path d="M19 86h91c28 0 27-24 10-22-1-26-39-21-35 1-9-13-28-7-27 7H36q-16 0-17 14Z"/>
          <path d="M248 112h94q-2-15-28-14c2-15-15-19-23-11-7-21-37-16-34 6q-14 0-9 19Z"/>
        </g>
        <g className="paper-fish">
          <path fill="#e9ad50" d="M172 129h6v81h-6z"/>
          <g className="paper-tail" fill="#d44220">
            <path d="M123 119Q72 61 29 104q34 6 39 32-10 14-34 24 44 30 91-25Z"/>
            <path stroke="#ffbf49" d="M53 101q33 5 50 26m-45 34q33-5 45-29"/>
          </g>
          <path fill="#e45422" d="M118 101q19-51 77-25l-1 29m-64 39q4 40 56 31l-4-29"/>
          <path fill={pigment ?? "#f58426"} d="M97 129Q151 56 222 86q34 13 36 43-40 69-161 0Z"/>
          <path fill="#ffcc62" stroke="none" d="M108 133q82 34 141-1-42 54-141 1"/>
          {[0,1,2].map(row => Array.from({length: row === 1 ? 5 : 4}, (_, i) =>
            <path key={i} transform={`translate(${124 + i*16 + (row===1?-8:0)} ${110 + row*13})`}
              d="M0 0q11 7 0 14" stroke="#b3391a" fill="#ffb539"/>))}
          <path fill={pigment ?? "#df3d20"} d="M202 82q-36 35-5 73 40 0 62-27-7-42-57-46Z"/>
          <path fill="#f55625" d="M190 132q-12-15-44 13 24 18 44-13Z"/>
          <circle cx="224" cy="112" r="13" fill="#fff4cc"/>
          <circle cx="227" cy="112" r="8" fill="#331d1b"/>
          <circle cx="230" cy="109" r="3" fill="white" stroke="none"/>
          <path d="M237 131q16 5 25-6m-12 8q21 16 32-5" />
          <path fill="#ffd677" d="M155 88l53-54 68 51q-58 13-121 3Z"/>
          <path d="M174 83l34-49 44 48m-54 0 10-48 15 48" stroke="#c88330" strokeWidth="1.6"/>
          <path d="M157 87q55-6 116-2" stroke="#97551f"/>
          <circle cx="208" cy="34" r="5" fill="#c22b19"/>
        </g>
        <g stroke="#fff2bb" fill="#166662" strokeWidth="3">
          <path d="M22 190q20-37 46-12 24-46 65 5 24-13 47 5 39-44 77-13 32-33 61 7l24 8Z"/>
          <path d="M60 200q17-14 37-6 25-25 50 4 26-18 54 0 20-27 52-6 24-11 41 8Z"/>
        </g>
      </g>
    </svg>
  );
}
