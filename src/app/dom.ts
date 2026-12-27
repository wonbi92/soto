type Child = Node | string | number | null | undefined | false;
type Props = Record<string, unknown>;

/** Creates an element: `h('button.big', { onclick, 'aria-label': '…' }, 'text')`. */
export function h<K extends string>(spec: K, props?: Props | null, ...children: Child[]): HTMLElement {
  const [tag, ...classes] = spec.split('.');
  const el = document.createElement(tag || 'div');
  if (classes.length) el.className = classes.join(' ');
  for (const [key, value] of Object.entries(props ?? {})) {
    if (value === undefined || value === null || value === false) continue;
    if (key.startsWith('on')) el.addEventListener(key.slice(2), value as EventListener);
    else if (key === 'style') el.style.cssText = String(value);
    else el.setAttribute(key, value === true ? '' : String(value));
  }
  put(el, ...children);
  return el;
}

/** Appends children, skipping empty ones. */
export function put(el: Element, ...children: Child[]): void {
  for (const c of children) {
    if (c === null || c === undefined || c === false) continue;
    el.append(typeof c === 'number' ? String(c) : c);
  }
}

/** A button. `onclick` never fires while disabled. */
export function button(spec: string, label: Child, onclick: () => void, props?: Props): HTMLButtonElement {
  return h(`button.${spec}`, { type: 'button', onclick, ...props }, label) as HTMLButtonElement;
}

/** Restarts a CSS animation class and removes it when the animation is over. */
export function pulse(el: Element | null | undefined, cls: string, ms = 500): void {
  if (!el) return;
  el.classList.remove(cls);
  void (el as HTMLElement).offsetWidth;
  el.classList.add(cls);
  setTimeout(() => el.classList.remove(cls), ms);
}
