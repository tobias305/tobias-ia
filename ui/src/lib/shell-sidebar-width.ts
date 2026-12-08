let shell: HTMLElement | undefined;

/** The shell view publishes its element so owners outside its tree can read its geometry. */
export function publishShellElement(element: HTMLElement): void {
  shell = element;
}

/**
 * The width the shell reserves for its sidebar, as its CSS resolves it, or 0
 * before the shell mounts. Reads computed style, so call it before writing styles.
 */
export function readShellSidebarWidth(): number {
  return shell?.isConnected
    ? Number.parseFloat(getComputedStyle(shell).getPropertyValue("--shell-nav-width")) || 0
    : 0;
}
