// Type definitions for apt.js 2.0
// Apt collections are array-like: every native Array method works on them.

export interface AptCollection<T extends Element = HTMLElement> extends Array<T> {
  /** Calls fn for each element; returns the collection. */
  each(fn: (el: T, index: number, all: AptCollection<T>) => void, thisArg?: unknown): this;
  /** Sets innerHTML on every element, or gets the first element's innerHTML. */
  html(html: string | number): this;
  html(): string;
  /** Adds one or more space-separated class names. */
  addClass(names: string): this;
  /** Removes one or more space-separated class names. */
  removeClass(names: string): this;
  /** Sets one CSS property, keeping the other inline styles. */
  css(property: string, value: string): this;
  /** Appends a node, or the first element of a collection, to every element. */
  append(child: Node | AptCollection<Element>): this;
  /** Adds an event listener to every element. */
  on(type: string, listener: EventListenerOrEventListenerObject): this;
  /** Removes an event listener from every element. */
  off(type: string, listener: EventListenerOrEventListenerObject): this;
}

/** XMLHttpRequest returned by $.ajax(url) with no callback: awaitable, resolves with the text. */
export interface AptRequest extends XMLHttpRequest, PromiseLike<string> {
  /** Parses the response as JSON. */
  parse(): any;
}

/** Promise from $.src() with no callback: resolves true when every file loaded. */
export interface AptSourcing extends Promise<boolean> {
  src: AptStatic['src'];
}

export interface AptStatic {
  /** Selects elements (CSS selector), wraps a node, or creates elements from an HTML string. */
  <T extends Element = HTMLElement>(selector: string, context?: string | Element): AptCollection<T>;
  <T extends Element>(node: T): AptCollection<T>;
  /** Runs fn once the DOM is ready. */
  (fn: () => void): void;

  /** The prototype of every collection: add methods here to extend Apt. */
  fn: AptCollection<Element> & Record<string, any>;
  /** 'Array', 'Object', 'String', …, or '$' for Apt collections. */
  type(value: unknown): string;
  w: Window;
  d: Document;

  /** GET url and call back with (text, ok, xhr). With a method, the request is opened but not sent. */
  ajax(url: string, callback: ((text: string, ok: boolean, xhr: XMLHttpRequest & { parse(): any }) => void) | null, method?: string): XMLHttpRequest & { parse(): any };
  /** GET url; await the result for the response text (rejects with the XHR on an HTTP error). */
  ajax(url: string): AptRequest;

  /** Loads CSS and JS files asynchronously, then calls back with true when all loaded. */
  src(...filesThenCallback: [...files: string[], callback: (ok: boolean) => void]): AptStatic;
  /** Loads CSS and JS files asynchronously; resolves true when all loaded. */
  src(...files: string[]): AptSourcing;
}

declare const Apt: AptStatic;
export default Apt;
export { Apt as $ };

declare global {
  const Apt: AptStatic;
  const $: AptStatic;
}
