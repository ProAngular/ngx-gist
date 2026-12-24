import {
  DOCUMENT,
  Injectable,
  Signal,
  WritableSignal,
  inject,
  signal,
} from '@angular/core';

import hljs, { HLJSApi } from 'highlight.js';

/** Adds the line numbers library to `highlight.js`, once for the whole page. */
@Injectable({ providedIn: 'root' }) // Must be a singleton
export class NgxGistLineNumbersService {
  private readonly document: Document = inject(DOCUMENT);

  private readonly hasLoaded: WritableSignal<boolean> = signal<boolean>(false);

  /** Turns true once the library had its chance to load, also when it failed. */
  public readonly isReady: Signal<boolean> = this.hasLoaded.asReadonly();

  /**
   * Splits highlighted code into lines that each have complete tags. The list is
   * empty when there is nothing to number, which is when the library isn't
   * loaded or the code has fewer than two lines.
   */
  public getLines(highlightedContent: string): string[] {
    // The library can't handle an empty string.
    if (!highlightedContent) {
      return [];
    }

    const template: HTMLTemplateElement =
      this.document.createElement('template');
    template.innerHTML =
      this.document.defaultView?.hljs?.lineNumbersValue?.(highlightedContent) ??
      '';

    return [...template.content.querySelectorAll('.hljs-ln-code')].map(
      (cell: Element): string => cell.innerHTML,
    );
  }

  public async load(): Promise<void> {
    if (this.hasLoaded()) {
      return;
    }

    try {
      const view: null | Window = this.document.defaultView;

      if (!view) {
        throw new Error(
          'Unable to access default view to apply "highlight.js" package.',
        );
      }

      if (typeof view.hljs?.initLineNumbersOnLoad === 'function') {
        return;
      }

      // The library adds its functions to `window.hljs` while it is imported, so
      // that has to be there first.
      view.hljs = hljs;
      // It has no types. `as const` keeps TypeScript from looking for them.
      await import('highlightjs-line-numbers.js' as const);
      view.hljs.initLineNumbersOnLoad?.();
    } catch (error: unknown) {
      console.error(error);
    } finally {
      this.hasLoaded.set(true);
    }
  }
}

interface HljsLineNumbersOptions {
  singleLine?: boolean;
  startFrom?: number;
}

declare global {
  interface Window {
    hljs?: HLJSApi & {
      initLineNumbersOnLoad?: (options?: HljsLineNumbersOptions) => void;
      lineNumbersBlock?: (
        value: Element,
        options?: HljsLineNumbersOptions,
      ) => void;
      lineNumbersValue?: (
        value: string,
        options?: HljsLineNumbersOptions,
      ) => string;
    };
  }
}
