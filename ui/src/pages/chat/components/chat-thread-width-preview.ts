/**
 * Live reading-column width while the composer width edge is dragged.
 *
 * The `.chat` or `.new-session-page` root publishes the width through the inherited
 * `--chat-thread-max-width`. Changing it there restyles every element in the pane,
 * including the whole transcript. During a drag, the width goes only to the elements
 * whose own rules read it. The saved width reaches the root on release.
 *
 * Keep THREAD_WIDTH_HOSTS in sync with `var(--chat-thread-max-width)` consumers inside
 * the root. A missing host keeps its old width until release.
 */
// Small subtrees get the variable itself, so their own rules and mode overrides
// (for example `max-width: none` on mobile or in the topbar) still decide.
// The composer shell also has an inline ColumnCap that reads the variable.
const THREAD_WIDTH_HOSTS = [
  ".agent-chat__composer-shell",
  ".new-session-page__blocked-submit",
  ".chat-footer__context",
  ".chat-composer-neighbor-card",
  ".chat-error",
  ".creation-composer__loading",
  ".new-session-page__incognito-notice",
  ".new-session-page__triggers",
].join(", ");
// The transcript column holds every message. A variable there would restyle them all,
// so it gets the non-inherited `max-width` its only rule computes (composer-surface.css).
const THREAD_COLUMNS = ".chat-thread-inner";
const ROOTS = ".chat, .new-session-page";

export type ChatThreadWidthPreview = {
  apply(width: number): void;
  clear(): void;
};

export function createChatThreadWidthPreview(root: HTMLElement): ChatThreadWidthPreview {
  // A nested `.chat` declares its own width; the root's variable does not reach it.
  const scope = root.closest(ROOTS);
  const owned = (selector: string) =>
    [...root.querySelectorAll<HTMLElement>(selector)].filter(
      (element) => element.closest(ROOTS) === scope,
    );
  const hosts = owned(THREAD_WIDTH_HOSTS);
  const columns = owned(THREAD_COLUMNS);
  const written = new Map<HTMLElement, string>();
  const write = (element: HTMLElement, property: string, value: string) => {
    element.style.setProperty(property, value);
    written.set(element, property);
  };
  return {
    apply(width) {
      const px = `${width}px`;
      for (const host of hosts) {
        write(host, "--chat-thread-max-width", px);
      }
      for (const column of columns) {
        write(column, "max-width", px);
      }
    },
    clear() {
      for (const [element, property] of written) {
        element.style.removeProperty(property);
      }
      written.clear();
    },
  };
}
