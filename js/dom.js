// DOM helpers shared by the views.

export const $ = (id) => document.getElementById(id);

// A row of small-caps choice buttons.
export function choiceButtons(container, options, current, onPick) {
  container.replaceChildren();
  Object.entries(options).forEach(([value, label], i) => {
    if (i) container.append(" · ");
    const b = document.createElement("button");
    b.type = "button";
    b.className = "sc-link choice";
    b.textContent = label;
    b.setAttribute("aria-pressed", String(value === current));
    b.addEventListener("click", () => {
      container.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      onPick(value);
    });
    container.append(b);
  });
}
