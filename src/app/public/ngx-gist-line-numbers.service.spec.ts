import { DOCUMENT } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import hljs from 'highlight.js';
import type { MockInstance } from 'vitest';

import { NgxGistLineNumbersService } from './ngx-gist-line-numbers.service';

function setup(): NgxGistLineNumbersService {
  onTestFinished((): void => {
    delete window.hljs;
  });

  return TestBed.inject(NgxGistLineNumbersService);
}

describe('NgxGistLineNumbersService', (): void => {
  it('adds the line numbers to highlight.js', async (): Promise<void> => {
    const service: NgxGistLineNumbersService = setup();

    await service.load();

    expect(window.hljs).toBe(hljs);
    expect(window.hljs?.lineNumbersValue?.('one\ntwo')).toContain('hljs-ln');
  });

  it('splits highlighted code into lines with complete tags', async (): Promise<void> => {
    const service: NgxGistLineNumbersService = setup();
    await service.load();

    expect(
      service.getLines(
        '<span class="hljs-comment">/* one\n\ntwo */</span>\nlet a = 1 &lt; 2;\n',
      ),
    ).toEqual([
      // The library wraps the first line twice, which looks the same.
      '<span class="hljs-comment"><span class="hljs-comment">/* one</span></span>',
      '<span class="hljs-comment"> </span>',
      '<span class="hljs-comment">two */</span>',
      'let a = 1 &lt; 2;',
    ]);
  });

  it.each(['', 'let one = 1;'])(
    'has no lines to number for %j',
    async (code: string): Promise<void> => {
      const service: NgxGistLineNumbersService = setup();
      await service.load();

      expect(service.getLines(code)).toEqual([]);
    },
  );

  it('has no lines to number without the library', (): void => {
    expect(setup().getLines('one\ntwo')).toEqual([]);
  });

  it('keeps a library that the page already has', async (): Promise<void> => {
    const service: NgxGistLineNumbersService = setup();
    const library: Window['hljs'] = {
      ...hljs,
      initLineNumbersOnLoad: vi.fn<() => void>(),
    };
    window.hljs = library;

    await service.load();

    expect(window.hljs).toBe(library);
    expect(library.initLineNumbersOnLoad).not.toHaveBeenCalled();
  });

  it('loads the library only once', async (): Promise<void> => {
    const service: NgxGistLineNumbersService = setup();
    await service.load();
    delete window.hljs;

    await service.load();

    expect(window.hljs).toBeUndefined();
  });

  it('reports a document without a window', async (): Promise<void> => {
    const report: MockInstance<typeof console.error> = vi
      .spyOn(console, 'error')
      .mockReturnValue(undefined);
    onTestFinished((): void => {
      report.mockRestore();
    });
    TestBed.configureTestingModule({
      providers: [{ provide: DOCUMENT, useValue: { defaultView: null } }],
    });

    await setup().load();

    expect(report).toHaveBeenCalledExactlyOnceWith(
      new Error(
        'Unable to access default view to apply "highlight.js" package.',
      ),
    );
  });
});
