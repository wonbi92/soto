// Placeholder: proves the engine and content bundle together. The real UI replaces this file.
import { CONTENT, NIGHTS } from '../content';
import { createGame } from '../core';

const state = createGame(NIGHTS[0], {}, CONTENT);
document.querySelector('#app')!.textContent = `${state.night.name} · ${state.rules.rows}×${state.rules.cols}`;
