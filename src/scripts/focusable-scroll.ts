/**
 * Tabelle e blocchi di codice più larghi dello schermo scorrono in orizzontale: con la sola
 * tastiera si raggiungono solo se hanno il focus. Lo riceve soltanto chi scorre davvero.
 */
const SELECTOR = 'main table, main pre, main .katex-display';

const update = () => {
  const targets = [...document.querySelectorAll<HTMLElement>(SELECTOR)].flatMap((el) => (el.parentElement ? [el, el.parentElement] : [el]));
  const scrolling = new Set(
    targets.filter((el) => el.scrollWidth > el.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(el).overflowX)),
  );
  for (const el of new Set(targets)) {
    if (scrolling.has(el) && !el.hasAttribute('tabindex')) {
      el.tabIndex = 0;
      el.dataset.scrollFocus = '';
    } else if (!scrolling.has(el) && 'scrollFocus' in el.dataset) {
      el.removeAttribute('tabindex');
      delete el.dataset.scrollFocus;
    }
  }
};

let timer: number | undefined;
addEventListener('resize', () => {
  clearTimeout(timer);
  timer = window.setTimeout(update, 200);
});
if (document.readyState === 'complete') update();
else addEventListener('load', update);

export {};
