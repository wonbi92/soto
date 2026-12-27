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

export function button(spec: string, label: Child, onclick: () => void, props?: Record<string, unknown>): HTMLButtonElement {
  return h(`button.${spec}`, { type: 'button', onclick, ...props }, label) as HTMLButtonElement;
}
