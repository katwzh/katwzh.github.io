// Menu panels that drop down from the top.
// Click a menu item to drop its panel in; click it again, click the name, or press Esc to send it back up.
// Switching items sends the open panel up while the new one drops over it.
// The open panel is kept in the URL hash (#projects etc.), so links and back/forward work.
const panels = [...document.querySelectorAll(".panel")];
const links = [...document.querySelectorAll(".menu a")];

function show(id, { instant = false } = {}) {
  for (const p of panels) {
    if (instant) p.style.transition = "none";
    p.classList.toggle("open", p.id === id);
    p.setAttribute("aria-hidden", p.id === id ? "false" : "true");
    if (instant) { p.offsetHeight; p.style.transition = ""; }
  }
  for (const a of links) {
    a.setAttribute("aria-current", a.getAttribute("href") === `#${id}` ? "true" : "false");
    a.setAttribute("aria-expanded", a.getAttribute("href") === `#${id}` ? "true" : "false");
  }
  const open = panels.find((p) => p.id === id);
  if (open) open.scrollTop = 0;
}

function current() {
  const id = location.hash.slice(1);
  return panels.some((p) => p.id === id) ? id : "";
}

function go(id) {
  history.pushState(null, "", id ? `#${id}` : location.pathname + location.search);
  show(id);
}

for (const a of links) {
  a.addEventListener("click", (e) => {
    e.preventDefault();
    const id = a.getAttribute("href").slice(1);
    go(current() === id ? "" : id);
  });
}

document.querySelector("[data-close]")?.addEventListener("click", (e) => {
  e.preventDefault();
  if (current()) go("");
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && current()) go("");
});

window.addEventListener("popstate", () => show(current()));

// arriving on index.html#experience opens that panel without the drop
show(current(), { instant: true });

// Experience: "All" shows every role, "Tech" shows only roles marked data-tech.
const filterButtons = [...document.querySelectorAll(".filter button")];
const roles = [...document.querySelectorAll(".roles > li")];
for (const button of filterButtons) {
  button.addEventListener("click", () => {
    const techOnly = button.dataset.filter === "tech";
    for (const b of filterButtons) b.setAttribute("aria-pressed", String(b === button));
    for (const role of roles) role.hidden = techOnly && !role.hasAttribute("data-tech");
  });
}

// Demo toggles (videos and screenshots): slide open and closed, swap the label while open
// (data-open-label), and pause a video when it is hidden.
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
for (const d of document.querySelectorAll(".demo-toggle")) {
  const summary = d.querySelector("summary");
  const closedLabel = summary.textContent;
  let anim = null;

  d.addEventListener("toggle", () => {
    summary.textContent = d.open ? summary.dataset.openLabel || closedLabel : closedLabel;
    if (!d.open) d.querySelector("video")?.pause();
  });

  // Animate the <details> height between just the summary and its full height.
  summary.addEventListener("click", (e) => {
    if (reduceMotion.matches) return; // let it open and close instantly
    e.preventDefault();
    const closing = d.open && !d.classList.contains("closing");
    const start = d.offsetHeight;
    anim?.cancel();
    d.style.overflow = "hidden";
    if (closing) {
      d.classList.add("closing");
      const end = summary.offsetHeight;
      anim = d.animate({ height: [start + "px", end + "px"] }, { duration: 400, easing: "cubic-bezier(.65,0,.35,1)" });
      anim.onfinish = () => { d.open = false; d.classList.remove("closing"); done(); };
    } else {
      d.classList.remove("closing");
      d.open = true;
      const end = d.scrollHeight;
      anim = d.animate({ height: [start + "px", end + "px"] }, { duration: 400, easing: "cubic-bezier(.65,0,.35,1)" });
      anim.onfinish = done;
    }
  });

  function done() { anim = null; d.style.overflow = ""; }
}
