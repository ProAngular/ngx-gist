import { DOCUMENT, Injectable, inject } from '@angular/core';

/** Loads the stylesheet of a `highlight.js` theme, one for the whole page. */
@Injectable({ providedIn: 'root' }) // Must be a singleton
export class NgxGistThemeService {
  private readonly document: Document = inject(DOCUMENT);

  public setTheme(highlightJsTheme: HighlightJsTheme): void {
    const id: string = 'hljs-theme-import';
    const current: HTMLElement | null = this.document.getElementById(id);

    if (current) {
      if (highlightJsTheme === 'default') {
        // Keep the theme that is already in use.
        return;
      }

      current.remove();
    }

    const version: string = '11.11.1'; // Update with version!
    const link: HTMLLinkElement = this.document.createElement('link');
    link.href = `https://unpkg.com/highlight.js@${version}/styles/${highlightJsTheme}.css`;
    link.id = id;
    link.rel = 'stylesheet';
    this.document.head.appendChild(link);
  }
}

/** The names of the themes that `highlight.js` ships. */
export type HighlightJsTheme =
  | 'a11y-dark'
  | 'a11y-light'
  | 'agate'
  | 'an-old-hope'
  | 'androidstudio'
  | 'arduino-light'
  | 'arta'
  | 'ascetic'
  | 'atom-one-dark-reasonable'
  | 'atom-one-dark'
  | 'atom-one-light'
  | 'brown-paper'
  | 'codepen-embed'
  | 'color-brewer'
  | 'dark'
  | 'default'
  | 'devibeans'
  | 'docco'
  | 'far'
  | 'felipec'
  | 'foundation'
  | 'github-dark-dimmed'
  | 'github-dark'
  | 'github'
  | 'gml'
  | 'googlecode'
  | 'gradient-dark'
  | 'gradient-light'
  | 'grayscale'
  | 'hybrid'
  | 'idea'
  | 'intellij-light'
  | 'ir-black'
  | 'isbl-editor-dark'
  | 'isbl-editor-light'
  | 'kimbie-dark'
  | 'kimbie-light'
  | 'lightfair'
  | 'lioshi'
  | 'magula'
  | 'mono-blue'
  | 'monokai-sublime'
  | 'monokai'
  | 'night-owl'
  | 'nnfx-dark'
  | 'nnfx-light'
  | 'nord'
  | 'obsidian'
  | 'panda-syntax-dark'
  | 'panda-syntax-light'
  | 'paraiso-dark'
  | 'paraiso-light'
  | 'pojoaque'
  | 'purebasic'
  | 'qtcreator-dark'
  | 'qtcreator-light'
  | 'rainbow'
  | 'routeros'
  | 'school-book'
  | 'shades-of-purple'
  | 'srcery'
  | 'stackoverflow-dark'
  | 'stackoverflow-light'
  | 'sunburst'
  | 'tokyo-night-dark'
  | 'tokyo-night-light'
  | 'tomorrow-night-blue'
  | 'tomorrow-night-bright'
  | 'vs'
  | 'vs2015'
  | 'xcode'
  | 'xt256';
