(() => {
  const initialize = () => {
    const panel = document.querySelector("[data-screen=\"pattern-editor\"] .properties");
    if (!panel) return;

    panel.classList.add("properties-masonry");
    let frame = 0;
    const groups = () => Array.from(panel.children).filter(element => element.classList.contains("prop-group"));

    const layout = () => {
      frame = 0;
      const items = groups();
      if (window.innerWidth < 761) {
        panel.style.removeProperty("grid-template-columns");
        panel.style.removeProperty("grid-auto-rows");
        panel.style.removeProperty("grid-auto-flow");
        items.forEach(item => {
          ["grid-column", "grid-row", "margin-bottom", "height", "align-self"].forEach(property => item.style.removeProperty(property));
        });
        return;
      }

      const columns = window.innerWidth <= 1080 ? 2 : 3;
      panel.style.gridTemplateColumns = `repeat(${columns}, minmax(0, 1fr))`;
      panel.style.gridAutoRows = "1px";
      panel.style.gridAutoFlow = "row";
      items.forEach(item => {
        item.style.gridColumn = "auto";
        item.style.gridRow = "auto";
        item.style.height = "max-content";
        item.style.alignSelf = "start";
        item.style.marginBottom = "12px";
      });

      const heights = items.map(item => item.getBoundingClientRect().height + 12);
      const bottoms = Array(columns).fill(0);
      items.forEach((item, index) => {
        let column = 0;
        for (let candidate = 1; candidate < columns; candidate++) {
          if (bottoms[candidate] < bottoms[column]) column = candidate;
        }
        const row = Math.ceil(bottoms[column]);
        const span = Math.max(1, Math.ceil(heights[index]));
        item.style.gridColumn = String(column + 1);
        item.style.gridRow = `${row + 1} / span ${span}`;
        bottoms[column] = row + span;
      });
    };

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(layout);
    };

    window.addEventListener("resize", schedule, { passive: true });
    const observer = new MutationObserver(schedule);
    observer.observe(panel, { childList: true, characterData: true, subtree: true });
    schedule();
  };

  document.addEventListener("DOMContentLoaded", initialize, { once: true });
  if (document.readyState === "complete") initialize();
})();