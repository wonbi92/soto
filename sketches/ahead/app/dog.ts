import { svg } from './svg';

const eye = (x: number, y: number, r: number): string => `<circle cx="${x}" cy="${y}" r="${r}" fill="#221a2c"/><circle cx="${x + r * 0.35}" cy="${y - r * 0.35}" r="${r * 0.35}" fill="#fff"/>`;
/** The shaggy dog on guard, its hair over its eyes. `loud` opens the mouth. */
export const dogFigure = (loud = false): string => svg(`<path d="M82 74c12-4 14-20 8-26-2 8-10 10-14 14z" fill="#d9c09a" stroke="#8a6a48" stroke-width="2.500"/>
    <path d="M22 96c-4-10 0-26 10-32h36c10 6 14 22 10 32l-8-4-6 5-7-5-7 5-7-5-7 5-6-5z" fill="#ecd9b8" stroke="#8a6a48" stroke-width="2.500" stroke-linejoin="round"/>
    <path d="M24 26C10 28 8 50 14 62l7-5 3 7 8-8zM76 26c14 2 16 24 10 36l-7-5-3 7-8-8z" fill="#c9a877" stroke="#8a6a48" stroke-width="2.500" stroke-linejoin="round"/>
    <path d="M50 10C30 8 20 24 22 42l-4 10 8 1 1 11 9-4 5 9 9-6 9 6 5-9 9 4 1-11 8-1-4-10C80 24 70 8 50 10z" fill="#f6e8cc" stroke="#8a6a48" stroke-width="2.500" stroke-linejoin="round"/>
    ${loud ? '<path d="M39 53h22c0 14-5 18-11 18s-11-4-11-18z" fill="#8c2f35"/><path d="M44 63c2-4 10-4 12 0 0 6-3 7-6 7s-6-1-6-7z" fill="#ff8d94"/>' : '<path d="M42 54c3 4 7 4 8 0 1 4 5 4 8 0" fill="none" stroke="#6b4a35" stroke-width="2.500" stroke-linecap="round"/><path d="M46 57c0 8 8 8 8 0z" fill="#ff8d94"/>'}
    ${eye(38, 41, 4)}${eye(62, 41, 4)}<path d="M30 24l5 15 5-12 5 12 5-14 5 14 5-12 5 12 5-15" fill="#f6e8cc" stroke="#c9a877" stroke-width="2.500" stroke-linejoin="round"/>
    <ellipse cx="50" cy="48" rx="6.500" ry="4.500" fill="#2b2030"/>`, '0 0 100 102');
export const PAW = svg('<g fill="currentColor"><ellipse cx="12" cy="16" rx="6" ry="5"/><circle cx="4.500" cy="10" r="2.700"/><circle cx="9.500" cy="5.500" r="2.900"/><circle cx="15" cy="5.500" r="2.900"/><circle cx="19.500" cy="10" r="2.700"/></g>');
