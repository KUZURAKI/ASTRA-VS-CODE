export const observeVisibility = (
  element: Element,
  onChange: (visible: boolean) => void,
) => {
  let intersects = typeof IntersectionObserver === "undefined";
  let visible: boolean | undefined;
  let observing = true;
  const update = () => {
    if (!observing) return;
    const next = intersects && !document.hidden;
    if (next === visible) return;
    visible = next;
    onChange(visible);
  };
  const observer = intersects ? null : new IntersectionObserver(([entry]) => {
    intersects = entry.isIntersecting;
    update();
  });
  observer?.observe(element);
  document.addEventListener("visibilitychange", update);
  update();
  return () => {
    observing = false;
    observer?.disconnect();
    document.removeEventListener("visibilitychange", update);
  };
};
