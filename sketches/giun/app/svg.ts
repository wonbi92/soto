export const svg = (body: string, box = '0 0 24 24', more = ''): string => `<svg viewBox="${box}" aria-hidden="true"${more}>${body}</svg>`;
