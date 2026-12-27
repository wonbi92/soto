const svg = (body: string, box = '0 0 24 24'): string => `<svg viewBox="${box}" aria-hidden="true">${body}</svg>`;

/** One glyph per luck, so orbs differ by shape as well as colour. */
export const KIND_ICONS: readonly string[] = [
  svg('<path d="M12 20.500S3.500 15 3.500 8.900A4.500 4.500 0 0 1 12 6.700a4.500 4.500 0 0 1 8.500 2.200c0 6.100-8.500 11.600-8.500 11.600z"/>'),
  svg('<path fill-rule="evenodd" d="M12 2.500a9.500 9.500 0 1 0 0 19 9.500 9.500 0 0 0 0-19zM8.300 8.300h7.400v7.400H8.300z"/>'),
  svg('<path d="M2.500 5.200c3.300-1.300 6.500-1 8.700.9v13.700c-2.200-1.800-5.400-2.100-8.700-.8zM21.500 5.200c-3.300-1.300-6.500-1-8.700.9v13.700c2.200-1.800 5.400-2.100 8.700-.8z"/>'),
  svg('<path d="M21 3C10 3 3.500 7.500 3.500 14.500c0 1.700.4 3.200 1.200 4.600C7 13.500 11 10 16 8.200 11.500 11.300 8.500 15 7 20.300 15.500 22.500 21 15.500 21 3z"/>'),
  svg('<path d="M12 2l9 3.200v6.300c0 5.300-4 9-9 10.500-5-1.500-9-5.200-9-10.500V5.200z"/>'),
];

export const GATE = svg(
  '<path d="M2 22 40 6l38 16-3 7H5z" fill="#1d5f51"/><path d="M2 22 40 6l38 16-1.500 3.500H3.500z" fill="#57b8a2"/>' +
    '<path d="M10 29h60v55H10z" fill="#174a40"/><path d="M8 29h9v55H8zM63 29h9v55h-9z" fill="#2c8a75"/>' +
    '<g class="leaf left"><path d="M17 33h22.500v51H17z" fill="#2c8a75"/><circle cx="35" cy="58" r="2.600" fill="#f2bd3b"/></g>' +
    '<g class="leaf right"><path d="M40.500 33H63v51H40.500z" fill="#2c8a75"/><circle cx="45" cy="58" r="2.600" fill="#f2bd3b"/></g>' +
    '<path d="M24 38h9v15h-9zM47 38h9v15h-9z" fill="#f2bd3b"/><path d="M26.500 42h4M28.500 41v9M49.500 42h4M51.500 41v9" stroke="#a8241c" stroke-width="1.500"/>',
  '0 0 80 84',
);

export const spiritSvg = (leader: boolean): string =>
  svg(
    (leader ? '<path d="M24 14c-3-9 3-13 8-13s11 4 8 13z" fill="#39435f"/>' : '') +
      '<path class="skin" d="M32 8C17 8 9 20 9 35c0 12-3 18-6 23 6 1 10-1 13-4 2 5 6 8 10 9 2-2 4-4 6-7 2 3 4 5 6 7 4-1 8-4 10-9 3 3 7 5 13 4-3-5-6-11-6-23C55 20 47 8 32 8z"/>' +
      (leader
        ? '<path d="M17 24l11 5M47 24l-11 5" stroke="#1c2333" stroke-width="3.500" stroke-linecap="round"/><circle cx="23.500" cy="33" r="4" fill="#cf3a30"/><circle cx="40.500" cy="33" r="4" fill="#cf3a30"/>'
        : '<ellipse cx="24" cy="30" rx="3.200" ry="5" fill="#1c2333"/><ellipse cx="40" cy="30" rx="3.200" ry="5" fill="#1c2333"/>') +
      '<path class="mouth" d="M27 43q5 5 10 0" fill="none" stroke="#1c2333" stroke-width="3" stroke-linecap="round"/>',
    '0 0 64 66',
  );

export const SPEAKER = svg('<path d="M4 9v6h4l5 4.500v-15L8 9z"/><path d="M16 8.500a5 5 0 0 1 0 7M18.500 6a8.500 8.500 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>');
export const MUTED = svg('<path d="M4 9v6h4l5 4.500v-15L8 9z"/><path d="M16.500 9.500l5 5M21.500 9.500l-5 5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>');
export const ROOSTER = svg(
  '<circle cx="60" cy="60" r="46" fill="#f2bd3b"/><path d="M30 92c-10-18-6-38 6-52 1 14 8 20 18 20 6-8 6-18 6-26 0-10 7-17 16-17s15 6 16 14l8 5-8 5c0 30-10 51-34 51z" fill="#fff8e6"/>' +
    '<path d="M63 21c-3-7 1-12 5-11 1-5 8-5 9 0 5-2 9 3 6 9-5-3-14-3-20 2zM84 45c6 2 7 9 2 13-5-3-6-8-2-13z" fill="#cf3a30"/><circle cx="79" cy="31" r="3" fill="#1c2333"/><path d="M92 31l8 5-8 5z" fill="#ef8b2c"/><path d="M20 98h80" stroke="#2c8a75" stroke-width="7" stroke-linecap="round"/>',
  '0 0 120 120',
);
/** One tile of the spirit's path. */
export const FOOT = svg('<ellipse cx="12" cy="6" rx="11" ry="5"/>', '0 0 24 12');
