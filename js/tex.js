// Turns text with $...$ math into HTML. `katex` is passed in so this runs under node:test.

const escapeHtml = (s) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function splitMath(text) {
  const parts = [];
  let math = false;
  let buf = "";
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === "\\" && text[i + 1] === "$") {
      buf += "$";
      i++;
    } else if (c === "$") {
      if (buf) parts.push({ math, text: buf });
      buf = "";
      math = !math;
    } else {
      buf += c;
    }
  }
  if (buf) parts.push({ math, text: buf });
  return parts;
}

export function texToHtml(text, katex) {
  return splitMath(text)
    .map((p) => (p.math && katex
      ? katex.renderToString(p.text, { throwOnError: false })
      : escapeHtml(p.text)))
    .join("");
}
