type Child = Node | string | number | null | undefined | false;

/** Creates an element: `h('button.big', { onclick, 'aria-label': '…' }, 'text')`. */
export function h(spec: string, props?: Record<string, unknown> | null, ...children: Child[]): HTMLElement {
  const [tag, ...classes] = spec.split('.');
  const el = document.createElement(tag || 'div');
  if (classes.length) el.className = classes.join(' ');
  for (const [key, value] of Object.entries(props ?? {})) {
    if (value === undefined || value === null || value === false) continue;
    if (key.startsWith('on')) el.addEventListener(key.slice(2), value as EventListener);
    else if (key === 'style') el.style.cssText = String(value);
    else if (key === 'svg') el.innerHTML = String(value); // only our own constants from icons.ts
    else el.setAttribute(key, value === true ? '' : String(value));
  }
  for (const c of children) if (c !== null && c !== undefined && c !== false) el.append(typeof c === 'number' ? String(c) : c);
  return el;
}

/** Acts as the finger lifts: some browsers send no click for a tap that follows a drag. */
export function button(spec: string, label: Child, act: () => void, props?: Record<string, unknown>): HTMLButtonElement {
  let down = false;
  const el = h(`button.${spec}`, { type: 'button', ...props }, label) as HTMLButtonElement;
  el.addEventListener('pointerdown', () => { down = true; });
  el.addEventListener('pointerleave', () => { down = false; });
  el.addEventListener('pointerup', () => { if (down) act(); down = false; });
  el.addEventListener('click', (e) => { if (e.detail === 0) act(); }); // the keyboard
  return el;
}
