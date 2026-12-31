// Keep the reader’s choice in the address only. No storage or cookies.
(() => {
  const root = document.documentElement;
  const view = new URLSearchParams(location.search).get("view");
  const systemDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  root.dataset.mode = view === "night" || (view !== "day" && systemDark) ? "night" : "day";
  root.classList.remove("no-js");
})();
