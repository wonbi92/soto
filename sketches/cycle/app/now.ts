import { piecesOf, tokensOf, YEARS, type Year } from '../core';

/** The old screens know one year only: the first. The pages for the others, and for what is opened, come in the second phase. */
export const YEAR: Year = { id: 'rat', lap: 0 };
export const SPEC = YEARS[YEAR.id];
export const PIECES = piecesOf(YEAR);
export const TOKENS = tokensOf([]);
