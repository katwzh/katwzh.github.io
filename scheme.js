// Cycle through colour schemes; add more names here and a matching
// :root[data-scheme="…"] block in styles.css. The choice is remembered
// across pages (the inline script in each page's <head> applies it early).
const schemes = ["blue", "fig"];
const root = document.documentElement;
const button = document.querySelector(".scheme");

if (!schemes.includes(root.dataset.scheme)) root.dataset.scheme = schemes[0];

function label() {
  const s = root.dataset.scheme;
  button.textContent = `◐ ${s[0].toUpperCase()}${s.slice(1)}`;
}

button.addEventListener("click", () => {
  const next = schemes[(schemes.indexOf(root.dataset.scheme) + 1) % schemes.length];
  root.dataset.scheme = next;
  try { localStorage.setItem("site-scheme", next); } catch (e) {}
  label();
});

label();
