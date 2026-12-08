// The preloader gates the hero's entrance animations. Components subscribe here
// instead of to the preloader directly, so they also work when it is skipped.

const EVENT = "hz:ready";

export function markReady() {
  document.documentElement.classList.add("is-ready");
  window.dispatchEvent(new Event(EVENT));
}

export function onReady(cb: () => void) {
  if (document.documentElement.classList.contains("is-ready")) {
    cb();
    return () => {};
  }
  window.addEventListener(EVENT, cb, { once: true });
  return () => window.removeEventListener(EVENT, cb);
}
