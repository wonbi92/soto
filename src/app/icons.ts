const svg = (body: string, box = '0 0 24 24'): string => `<svg viewBox="${box}" aria-hidden="true">${body}</svg>`;

/** One glyph per luck, so orbs differ by shape as well as colour. */
export const KIND_ICONS: readonly string[] = [
  svg('<path d="M12 20.500S3.500 15 3.500 8.900A4.500 4.500 0 0 1 12 6.700a4.500 4.500 0 0 1 8.500 2.200c0 6.100-8.500 11.600-8.500 11.600z"/>'),
  svg('<path fill-rule="evenodd" d="M12 2.500a9.500 9.500 0 1 0 0 19 9.500 9.500 0 0 0 0-19zM8.300 8.300h7.400v7.400H8.300z"/>'),
  svg('<path d="M2.500 5.200c3.300-1.300 6.500-1 8.700.9v13.700c-2.200-1.800-5.400-2.100-8.700-.8zM21.500 5.200c-3.300-1.300-6.500-1-8.700.9v13.700c2.200-1.800 5.400-2.100 8.700-.8z"/>'),
  svg('<path d="M21 3C10 3 3.500 7.500 3.500 14.500c0 1.700.4 3.200 1.200 4.600C7 13.500 11 10 16 8.200 11.500 11.300 8.500 15 7 20.300 15.500 22.500 21 15.500 21 3z"/>'),
  svg('<path d="M12 2l9 3.200v6.300c0 5.300-4 9-9 10.500-5-1.500-9-5.200-9-10.500V5.200z"/>'),
];

/** The gate and the wall it stands in. */
export const GATE = svg(
  '<path d="M-99 26h598v34H-99z" fill="#39435f"/><path d="M-99 22h598v7H-99z" fill="#59637f"/><path d="M-99 40h598M-40 29v11M440 29v11M0 40v20M400 40v20M40 29v11M120 29v11M280 29v11M360 29v11M80 40v20M320 40v20" stroke="#2a3249" stroke-width="2"/>' +
    '<path d="M138 20 200 1l62 19-6 6H144z" fill="#57b8a2"/><path d="M144 26h112v34H144z" fill="#174a40"/>' +
    '<g class="leaf left"><path d="M154 29h45v31h-45z" fill="#2c8a75"/><circle cx="192" cy="45" r="3" fill="#f2bd3b"/></g><g class="leaf right"><path d="M201 29h45v31h-45z" fill="#2c8a75"/><circle cx="208" cy="45" r="3" fill="#f2bd3b"/></g>',
  '0 0 400 60',
);
/** The little spirit on the charm pictures. */
export const GHOST = svg('<path d="M32 6C17 6 9 18 9 33c0 12-3 18-6 23 6 1 10-1 13-4 2 5 6 8 10 9 2-2 4-4 6-7 2 3 4 5 6 7 4-1 8-4 10-9 3 3 7 5 13 4-3-5-6-11-6-23C55 18 47 6 32 6z" fill="#f1f3f9"/><ellipse cx="24" cy="29" rx="3.500" ry="5.500" fill="#1c2333"/><ellipse cx="40" cy="29" rx="3.500" ry="5.500" fill="#1c2333"/>', '0 0 64 64');
export const HAND = svg('<path d="M9 11V4.500a1.700 1.700 0 0 1 3.400 0V10l5.200 1c1.500.3 2.400 1.500 2.200 3l-.8 5c-.3 1.800-1.500 3-3.300 3h-3.500c-1.200 0-2.200-.5-3-1.400L4.600 15.600c-.6-.8-.5-1.800.2-2.400.7-.6 1.700-.5 2.300.1L9 15z" fill="#fff" stroke="#1c2333" stroke-width="1.300"/>');

export const SPEAKER = svg('<path d="M4 9v6h4l5 4.500v-15L8 9z"/><path d="M16 8.500a5 5 0 0 1 0 7M18.500 6a8.500 8.500 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>');
export const MUTED = svg('<path d="M4 9v6h4l5 4.500v-15L8 9z"/><path d="M16.500 9.500l5 5M21.500 9.500l-5 5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>');
export const ROOSTER = svg(
  '<circle cx="60" cy="60" r="46" fill="#f2bd3b"/><path d="M30 92c-10-18-6-38 6-52 1 14 8 20 18 20 6-8 6-18 6-26 0-10 7-17 16-17s15 6 16 14l8 5-8 5c0 30-10 51-34 51z" fill="#fff8e6"/>' +
    '<path d="M63 21c-3-7 1-12 5-11 1-5 8-5 9 0 5-2 9 3 6 9-5-3-14-3-20 2zM84 45c6 2 7 9 2 13-5-3-6-8-2-13z" fill="#cf3a30"/><circle cx="79" cy="31" r="3" fill="#1c2333"/><path d="M92 31l8 5-8 5z" fill="#ef8b2c"/><path d="M20 98h80" stroke="#2c8a75" stroke-width="7" stroke-linecap="round"/>',
  '0 0 120 120',
);
