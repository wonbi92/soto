import { piecesOf, tokensOf, YEARS, type Kind, type Piece, type Tool, type Year, type YearSpec } from '../core';

/** The year on screen, for the drawings and the words that depend on it. Every module that reads these sees the year that was set last. */
export let YEAR: Year = { id: 'rat', lap: 0 };
export let SPEC: YearSpec = YEARS[YEAR.id];
export let PIECES: readonly Piece[] = piecesOf(YEAR);
/** What lay in the pouch when the year began. */
export let TOKENS: readonly Kind[] = tokensOf([]);
export function setYear(year: Year, tools: readonly Tool[]): void {
  YEAR = year;
  SPEC = YEARS[year.id];
  PIECES = piecesOf(year);
  TOKENS = tokensOf(tools);
}
