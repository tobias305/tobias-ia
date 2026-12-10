let shell: HTMLElement | undefined;

export function publishShellElement(element: HTMLElement): void {
  shell = element;
}

export function readShellSidebarWidth(): number {
  return shell?.isConnected
    ? Number.parseFloat(getComputedStyle(shell).getPropertyValue("--shell-nav-width")) || 0
    : 0;
}
