const releaseDelayMs = 600;

export function observeSceneActivity(onChange: (active: boolean, release: boolean) => void): () => void {
  let active = !document.hidden && document.hasFocus();
  let released = !active;
  let timer = 0;

  const release = () => {
    window.clearTimeout(timer);
    timer = 0;
    if (released) return;
    active = false;
    released = true;
    onChange(false, true);
  };

  const update = (next: boolean) => {
    if (active === next) return;
    window.clearTimeout(timer);
    active = next;
    released = false;
    timer = active ? 0 : window.setTimeout(release, releaseDelayMs);
    onChange(active, false);
  };

  const focus = () => update(!document.hidden);
  const blur = () => update(false);
  const sync = () => {
    if (document.hidden) release();
    else update(document.hasFocus());
  };

  window.addEventListener("focus", focus);
  window.addEventListener("blur", blur);
  window.addEventListener("pagehide", release);
  window.addEventListener("pageshow", sync);
  document.addEventListener("visibilitychange", sync);
  onChange(active, released);

  return () => {
    window.clearTimeout(timer);
    window.removeEventListener("focus", focus);
    window.removeEventListener("blur", blur);
    window.removeEventListener("pagehide", release);
    window.removeEventListener("pageshow", sync);
    document.removeEventListener("visibilitychange", sync);
  };
}
