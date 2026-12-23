import { TestBed } from '@angular/core/testing';

import { queryElements } from 'src/app/testing';

import { NgxGistThemeService } from './ngx-gist-theme.service';

/** Returns the addresses of the theme stylesheets on the page. */
function getThemes(): string[] {
  return queryElements(
    document.head,
    '#hljs-theme-import',
    HTMLLinkElement,
  ).map((link: HTMLLinkElement): string => link.href);
}

function setup(): NgxGistThemeService {
  onTestFinished((): void => {
    document.getElementById('hljs-theme-import')?.remove();
  });

  return TestBed.inject(NgxGistThemeService);
}

describe('NgxGistThemeService', (): void => {
  it('loads the stylesheet of the theme', (): void => {
    setup().setTheme('github');

    expect(getThemes()).toEqual([
      'https://unpkg.com/highlight.js@11.11.1/styles/github.css',
    ]);
  });

  it('replaces the theme that was in use', (): void => {
    const service: NgxGistThemeService = setup();
    service.setTheme('github');

    service.setTheme('vs2015');

    expect(getThemes()).toEqual([
      'https://unpkg.com/highlight.js@11.11.1/styles/vs2015.css',
    ]);
  });

  it('uses the default theme only when there is no other one', (): void => {
    const service: NgxGistThemeService = setup();

    service.setTheme('default');

    expect(getThemes()).toEqual([
      'https://unpkg.com/highlight.js@11.11.1/styles/default.css',
    ]);

    service.setTheme('github');
    service.setTheme('default');

    expect(getThemes()).toEqual([
      'https://unpkg.com/highlight.js@11.11.1/styles/github.css',
    ]);
  });
});
