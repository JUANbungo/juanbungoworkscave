/*
 * globals.d.ts — DOM surface used by the app that lib.dom types too narrowly
 * for the legacy lookup-by-id patterns (getElementById(...).value etc.).
 */

interface Element {
  dataset: DOMStringMap;
  src: string;
  onerror: any;
}

interface HTMLElement {
  value: any;
  src: string;
  files: FileList | null;
  checked: boolean;
  href: string;
  options: any;
  selectedIndex: number;
}

interface Window {
  webkitAudioContext: typeof AudioContext;
}
