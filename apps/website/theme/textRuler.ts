// A faster ruler for the charts' axis labels.
//
// Recharts sizes every axis label by writing it into one hidden <span id="recharts_measurement_span">
// and reading the span's box. Each read forces the browser to bring styles up to date, and on this
// site a change anywhere in the DOM dirties the styles of the whole document: the design system's
// CSS has `:has()` rules with a wide tail (`group-has-*`, `:has(> x) > *`), which Chromium answers
// with a full recalculation. On the home page that is about 90 labels at 10 ms each: a second of
// frozen page before the first frame.
//
// This file puts the span in place before Recharts looks for it and answers the two things
// Recharts asks of it, the text and the box, from a canvas instead: same font, same numbers
// (label positions were compared and are identical), no DOM change and no forced style pass.
// If Recharts ever stops using the span, this does nothing and the charts measure as before.
const SPAN_ID = 'recharts_measurement_span';

function install() {
  if (document.getElementById(SPAN_ID)) return;
  const ctx = document.createElement('canvas').getContext('2d');
  const real = Object.getOwnPropertyDescriptor(Node.prototype, 'textContent');
  if (!ctx || !real?.set) return;
  // oxlint-disable-next-line typescript/unbound-method -- always invoked as setRealText.call(span, …)
  const setRealText = real.set;

  const span = document.createElement('span');
  span.id = SPAN_ID;
  span.setAttribute('aria-hidden', 'true');
  span.style.cssText = 'position:absolute;top:-20000px;left:0;white-space:pre';
  document.body.appendChild(span);

  // One font lookup per label style (Recharts uses two or three), not one per label.
  const fonts = new Map<string, string>();
  const measureOnPage = Element.prototype.getBoundingClientRect.bind(span);
  let text = '';

  Object.defineProperty(span, 'textContent', {
    configurable: true,
    get: () => text,
    // Recharts writes a string; null clears, as the native setter does.
    set: (value: string | number | null) => {
      text = String(value ?? '');
    },
  });
  span.getBoundingClientRect = () => {
    // A canvas knows nothing of letter spacing or case changes: such a label goes the long way.
    if (span.style.letterSpacing || span.style.textTransform) {
      setRealText.call(span, text);
      const box = measureOnPage();
      setRealText.call(span, '');
      return box;
    }
    const key = span.style.cssText;
    let font = fonts.get(key);
    if (!font) {
      const style = getComputedStyle(span);
      font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      fonts.set(key, font);
    }
    ctx.font = font;
    const metrics = ctx.measureText(text);
    return new DOMRect(
      0,
      0,
      metrics.width,
      metrics.fontBoundingBoxAscent + metrics.fontBoundingBoxDescent,
    );
  };
}

if (typeof document !== 'undefined') {
  if (document.body) install();
  else document.addEventListener('DOMContentLoaded', install, { once: true });
}
