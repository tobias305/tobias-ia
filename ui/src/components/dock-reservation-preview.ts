/**
 * Live dock reservation while a dock divider is dragged.
 *
 * Docks publish their reserved edges as `--oc-<prefix>-reserve-*` on <html>. Changing
 * one of these inherited custom properties restyles every element on the page. During
 * a drag, the live value goes only to the elements whose own rules read it, through
 * non-inherited properties or a custom property on a small host. <html> receives the
 * value once, when the drag ends (dock-layout.ts endResize).
 *
 * Keep the tables below in sync with the CSS consumers. A missing consumer lags until
 * release.
 */
export type DockReservationSide = "bottom" | "right";

// `.shell` sums these into --shell-dock-reserve-* (layout.css). Custom properties are
// resolved where they are declared, so a descendant cannot change the sum by setting an
// `--oc-*` property: readers below `.shell` get the sum itself.
const SHELL_RESERVE_PREFIXES = ["terminal", "browser", "link-reader", "assistant"];

// Panels whose own position rules read other docks' `--oc-*` properties directly.
const PANEL_READERS: ReadonlyArray<{ selector: string; reads: readonly string[] }> = [
  // browser-panel.css
  { selector: "openclaw-browser-panel", reads: ["terminal"] },
  // desktop-panel.css
  { selector: "openclaw-desktop-panel", reads: ["terminal", "browser"] },
  // link-reader-panel.css
  { selector: "openclaw-link-reader-panel", reads: ["terminal", "browser", "desktop"] },
  // assistant-panel.css
  { selector: ".assistant-panel", reads: ["terminal", "browser", "link-reader"] },
];

// Hosts below `.shell` whose own rules read var(--shell-dock-reserve-right):
// the top-center toast lane (components.css) and the refresh notice (sidebar-update-card.css).
const SHELL_RESERVE_RIGHT_HOSTS = "openclaw-toast-host, .refresh-notice";

export type DockReservationPreview = {
  apply(side: DockReservationSide, px: number): void;
  clear(): void;
};

export function createDockReservationPreview(prefix: string): DockReservationPreview {
  const root = document.documentElement.style;
  const panels = PANEL_READERS.filter(({ reads }) => reads.includes(prefix)).flatMap(
    ({ selector }) => [...document.querySelectorAll<HTMLElement>(selector)],
  );
  const shell = SHELL_RESERVE_PREFIXES.includes(prefix)
    ? document.querySelector<HTMLElement>(".shell")
    : null;
  const content = shell?.querySelector<HTMLElement>(":scope > .content");
  const readOnlyNotice = shell?.querySelector<HTMLElement>(".shell-config-read-only");
  const rightHosts = shell
    ? [...shell.querySelectorAll<HTMLElement>(SHELL_RESERVE_RIGHT_HOSTS)]
    : [];
  // Other docks do not move during this drag; their committed values stay on <html>.
  const shellTotal = (side: DockReservationSide, px: number) =>
    SHELL_RESERVE_PREFIXES.reduce(
      (sum, name) =>
        sum +
        (name === prefix
          ? px
          : Number.parseFloat(root.getPropertyValue(`--oc-${name}-reserve-${side}`)) || 0),
      0,
    );
  const written = new Map<HTMLElement, Set<string>>();
  const write = (element: HTMLElement, property: string, value: string) => {
    element.style.setProperty(property, value);
    let properties = written.get(element);
    if (!properties) {
      properties = new Set();
      written.set(element, properties);
    }
    properties.add(property);
  };
  return {
    apply(side, px) {
      for (const panel of panels) {
        write(panel, `--oc-${prefix}-reserve-${side}`, `${px}px`);
      }
      if (!shell) {
        return;
      }
      const total = `${shellTotal(side, px)}px`;
      if (content) {
        write(content, side === "bottom" ? "margin-bottom" : "margin-right", total);
      }
      if (side === "right") {
        if (readOnlyNotice) {
          write(readOnlyNotice, "margin-right", total);
        }
        for (const host of rightHosts) {
          write(host, "--shell-dock-reserve-right", total);
        }
      }
    },
    clear() {
      for (const [element, properties] of written) {
        for (const property of properties) {
          element.style.removeProperty(property);
        }
      }
      written.clear();
    },
  };
}
