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

let fired = 0;
/**
 * A button that answers when the finger leaves it. It does not wait for `click`, which the browser can swallow
 * right after a drag whose own element was redrawn; `click` still serves the keyboard.
 */
export function button(spec: string, label: Child, act: () => void, props?: Record<string, unknown>): HTMLButtonElement {
  let down = false;
  const el = h(`button.${spec}`, {
    type: 'button',
    onpointerdown: () => (down = true),
    onpointerleave: () => (down = false),
    onpointercancel: () => (down = false),
    onpointerup: () => {
      if (!down || el.disabled) return;
      down = false;
      fired = performance.now();
      act();
    },
    onclick: () => performance.now() - fired > 600 && act(),
    ...props,
  }, label) as HTMLButtonElement;
  return el;
}
