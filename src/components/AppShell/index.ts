/* Public API of the app shell. The header, the tray and its row primitives are
 * internal — nothing outside this folder should mount them directly, because
 * the shell owns the open/close state that ties them together. */
export { AppShell } from "./AppShell";
