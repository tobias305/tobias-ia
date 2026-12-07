/**
 * Live sidebar width while the divider is dragged.
 *
 * `.shell` publishes the width through inherited custom properties. Changing one of
 * them restyles every element in the shell, which costs most of a frame on a long
 * chat. During a drag, the width goes only to the elements that read it while the
 * sidebar is expanded. `.shell` receives the new width once, on release.
 *
 * Keep NAV_WIDTH_HOSTS in sync with `var(--shell-nav-width)` consumers that are
 * visible while the sidebar is expanded. A missing host lags until release.
 */
const NAV_WIDTH_HOSTS = [
  "openclaw-terminal-panel",
  "openclaw-browser-panel",
  "openclaw-desktop-panel",
  ".assistant-panel",
  "openclaw-toast-host",
  ".refresh-notice",
].join(", ");

export type ShellNavWidthPreview = {
  apply(width: number): void;
  clear(): void;
};

export function createShellNavWidthPreview(shell: HTMLElement): ShellNavWidthPreview {
  const nav = shell.querySelector<HTMLElement>(":scope > .shell-nav");
  const content = shell.querySelector<HTMLElement>(":scope > .content");
  const hosts = [...document.querySelectorAll<HTMLElement>(NAV_WIDTH_HOSTS)];
  // Native macOS history controls follow the content column (layout.css).
  const titlebar = document.querySelector<HTMLElement>("openclaw-macos-titlebar-controls");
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
    apply(width) {
      const px = `${width}px`;
      // `.content` spans every column and insets itself with a border, so the grid
      // column moves only the sidebar and the notice row.
      write(shell, "grid-template-columns", `${px} minmax(0, 1fr)`);
      if (nav) {
        write(nav, "width", px);
      }
      if (content) {
        write(content, "border-inline-start-width", px);
      }
      for (const host of hosts) {
        write(host, "--shell-nav-width", px);
      }
      if (titlebar) {
        write(
          titlebar,
          "--shell-native-titlebar-controls-left",
          `calc(${px} + var(--shell-content-leading-inset))`,
        );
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
