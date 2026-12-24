import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  TestRequest,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { Component, WritableSignal, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import type { MockInstance } from 'vitest';

import {
  createGistResponse,
  expectAccessibleNames,
  getHost,
  getText,
  queryElement,
  queryElements,
  settle,
  stubResizeObserver,
} from 'src/app/testing';

import { HighlightJsTheme } from './ngx-gist-theme.service';
import { NgxGistComponent } from './ngx-gist.component';
import { NgxGist } from './ngx-gist.model';

const API: string = 'https://api.github.com/gists';
const URL: string = `${API}/abc123`;
const KEY: string = 'gist||abc123';

@Component({
  selector: 'ngx-test-host',
  imports: [NgxGistComponent],
  template: `
    <ngx-gist
      [codeTheme]="codeTheme()"
      [displayOnlyFileNames]="names()"
      [gist]="gist()"
      [gistId]="gistId()"
      [hideGistLink]="hideGistLink()"
      [showLineNumbers]="showLineNumbers()"
      [useCache]="useCache()"
    />
  `,
})
class TestHost {
  public readonly codeTheme: WritableSignal<HighlightJsTheme | undefined> =
    signal<HighlightJsTheme | undefined>(undefined);
  public readonly gist: WritableSignal<NgxGist | undefined> = signal<
    NgxGist | undefined
  >(undefined);
  public readonly gistId: WritableSignal<string | undefined> = signal<
    string | undefined
  >(undefined);
  public readonly hideGistLink: WritableSignal<boolean> =
    signal<boolean>(false);
  public readonly names: WritableSignal<
    readonly string[] | string | undefined
  > = signal<readonly string[] | string | undefined>(undefined);
  public readonly showLineNumbers: WritableSignal<boolean> =
    signal<boolean>(false);
  public readonly useCache: WritableSignal<boolean> = signal<boolean>(true);
}

interface Setup {
  fixture: ComponentFixture<TestHost>;
  host: TestHost;
  http: HttpTestingController;
  root: HTMLElement;
}

/** Without line numbers, because only their own tests need the library. */
function setup(): Setup {
  stubResizeObserver();
  onTestFinished((): void => {
    localStorage.clear();
  });
  TestBed.configureTestingModule({
    providers: [provideHttpClient(), provideHttpClientTesting()],
  });
  const fixture: ComponentFixture<TestHost> = TestBed.createComponent(TestHost);

  return {
    fixture,
    host: fixture.componentInstance,
    http: TestBed.inject(HttpTestingController),
    root: getHost(fixture),
  };
}

function createLocalGist(): NgxGist {
  return NgxGist.create({
    files: [
      { content: 'let first = 1;\nlet second = 2;', filename: 'local.js' },
    ],
  });
}

function storeGist(expiration: number): void {
  localStorage.setItem(
    KEY,
    JSON.stringify({ expiration, value: createGistResponse() }),
  );
}

/** Keeps the report of a request that has to fail out of the test output. */
function silenceErrors(): MockInstance<typeof console.error> {
  const report: MockInstance<typeof console.error> = vi
    .spyOn(console, 'error')
    .mockReturnValue(undefined);
  onTestFinished((): void => {
    report.mockRestore();
  });

  return report;
}

/** Fails the way a browser does that blocks the storage of the page. */
function blockStorage(): void {
  const storage: MockInstance<() => Storage> = vi
    .spyOn(window, 'localStorage', 'get')
    .mockImplementation((): never => {
      throw new DOMException('Access is denied.', 'SecurityError');
    });
  onTestFinished((): void => {
    storage.mockRestore();
  });
}

function getTabs(root: HTMLElement): string[] {
  return queryElements(root, '[role="tab"]', HTMLElement).map(getText);
}

function getLineNumbers(root: HTMLElement): Array<string | undefined> {
  return queryElements(root, 'td.hljs-ln-numbers', HTMLTableCellElement).map(
    (cell: HTMLTableCellElement): string | undefined =>
      cell.dataset['lineNumber'],
  );
}

describe('NgxGistComponent', (): void => {
  it('says that it is loading before there is a gist', async (): Promise<void> => {
    const { fixture, root }: Setup = setup();

    await settle(fixture);

    expect(getText(root)).toBe('Loading Code Snippet...');
    expect(getTabs(root)).toEqual([]);
  });

  it('shows a local gist without any request', async (): Promise<void> => {
    const { fixture, host, http, root }: Setup = setup();
    host.gist.set(createLocalGist());

    await settle(fixture);

    http.verify();
    expect(getTabs(root)).toEqual(['local.js']);
    expect(getText(queryElement(root, 'code', HTMLElement))).toBe(
      'let first = 1; let second = 2;',
    );
    expect(root.querySelector('mat-card-footer')).toBeNull();
  });

  it('fetches a gist, shows a tab for each file and stores it', async (): Promise<void> => {
    const { fixture, host, http, root }: Setup = setup();
    host.gistId.set('abc123');
    await settle(fixture);

    http.expectOne(URL).flush(createGistResponse());
    await settle(fixture);

    expect(getTabs(root)).toEqual(['hello.ts', 'style.css']);
    expect(getText(queryElement(root, 'code', HTMLElement))).toContain('hello');
    expect(
      queryElement(root, 'mat-card-footer a', HTMLAnchorElement).href,
    ).toBe('https://gist.github.com/abc123');
    expectAccessibleNames(root);
    expect(localStorage.getItem(KEY)).not.toBeNull();
  });

  it('shows a stored gist instead of fetching it', async (): Promise<void> => {
    const { fixture, host, http, root }: Setup = setup();
    storeGist(Date.now() + 60_000);
    host.gistId.set('abc123');

    await settle(fixture);

    http.expectNone(URL);
    expect(getTabs(root)).toEqual(['hello.ts', 'style.css']);
  });

  it('neither reads nor stores a gist without the cache', async (): Promise<void> => {
    const { fixture, host, http, root }: Setup = setup();
    host.useCache.set(false);
    host.gistId.set('abc123');
    await settle(fixture);

    http.expectOne(URL).flush(createGistResponse());
    await settle(fixture);

    expect(getTabs(root)).toEqual(['hello.ts', 'style.css']);
    expect(localStorage.getItem(KEY)).toBeNull();
  });

  it('fetches a gist that is stored when the cache is off', async (): Promise<void> => {
    const { fixture, host, http }: Setup = setup();
    storeGist(Date.now() + 60_000);
    host.useCache.set(false);
    host.gistId.set('abc123');

    await settle(fixture);

    expect(http.match(URL)).toHaveLength(1);
  });

  it('keeps the local gist when the fetch fails', async (): Promise<void> => {
    const { fixture, host, http, root }: Setup = setup();
    const report: MockInstance<typeof console.error> = silenceErrors();
    host.gist.set(createLocalGist());
    host.gistId.set('abc123');
    await settle(fixture);

    http
      .expectOne(URL)
      .flush('nope', { status: 500, statusText: 'Server Error' });
    await settle(fixture);

    expect(getTabs(root)).toEqual(['local.js']);
    expect(report).toHaveBeenCalledOnce();
  });

  it('says so when there is nothing to show after a failed fetch', async (): Promise<void> => {
    const { fixture, host, http, root }: Setup = setup();
    silenceErrors();
    host.hideGistLink.set(true);
    host.gistId.set('abc123');
    await settle(fixture);

    http
      .expectOne(URL)
      .flush('nope', { status: 500, statusText: 'Server Error' });
    await settle(fixture);

    expect(getText(root)).toBe('Error loading code...');
  });

  it('shows the latest gist when an older answer comes in late', async (): Promise<void> => {
    const { fixture, host, http, root }: Setup = setup();
    host.gistId.set('older');
    await settle(fixture);
    const older: TestRequest = http.expectOne(`${API}/older`);
    host.gistId.set('abc123');
    await settle(fixture);

    http.expectOne(URL).flush(createGistResponse());
    await settle(fixture);
    if (!older.cancelled) {
      older.flush({ ...createGistResponse('older'), files: {} });
    }
    await settle(fixture);

    expect(getTabs(root)).toEqual(['hello.ts', 'style.css']);
  });

  it('does not keep the previous gist when the next one fails', async (): Promise<void> => {
    const { fixture, host, http, root }: Setup = setup();
    silenceErrors();
    host.gist.set(createLocalGist());
    host.gistId.set('abc123');
    await settle(fixture);
    http.expectOne(URL).flush(createGistResponse());
    await settle(fixture);
    expect(getTabs(root)).toEqual(['hello.ts', 'style.css']);

    host.gistId.set('missing');
    await settle(fixture);
    http
      .expectOne(`${API}/missing`)
      .flush('nope', { status: 404, statusText: 'Not Found' });
    await settle(fixture);

    expect(getTabs(root)).toEqual(['local.js']);
  });

  it('shows a gist when the browser blocks the storage', async (): Promise<void> => {
    const { fixture, host, http, root }: Setup = setup();
    blockStorage();
    host.gistId.set('abc123');
    await settle(fixture);

    http.expectOne(URL).flush(createGistResponse());
    await settle(fixture);

    expect(getTabs(root)).toEqual(['hello.ts', 'style.css']);
  });

  it('stores a gist under the id that was asked for', async (): Promise<void> => {
    const { fixture, host, http }: Setup = setup();
    host.gistId.set('abc123/revision');
    await settle(fixture);

    http.expectOne(`${URL}/revision`).flush(createGistResponse());
    await settle(fixture);

    expect(localStorage.getItem(`${KEY}/revision`)).not.toBeNull();
    expect(localStorage.getItem(KEY)).toBeNull();
  });

  it('shows only the files that are asked for', async (): Promise<void> => {
    const { fixture, host, root }: Setup = setup();
    storeGist(Date.now() + 60_000);
    host.names.set(['style.css']);
    host.gistId.set('abc123');

    await settle(fixture);

    expect(getTabs(root)).toEqual(['style.css']);
  });

  it('hides the link to the gist', async (): Promise<void> => {
    const { fixture, host, root }: Setup = setup();
    storeGist(Date.now() + 60_000);
    host.hideGistLink.set(true);
    host.gistId.set('abc123');

    await settle(fixture);

    expect(getTabs(root)).toEqual(['hello.ts', 'style.css']);
    expect(root.querySelector('mat-card-footer a')).toBeNull();
  });

  it('loads the code theme', async (): Promise<void> => {
    const { fixture, host }: Setup = setup();
    onTestFinished((): void => {
      document.getElementById('hljs-theme-import')?.remove();
    });
    host.codeTheme.set('github');

    await settle(fixture);

    expect(
      queryElement(document.head, '#hljs-theme-import', HTMLLinkElement).href,
    ).toContain('/styles/github.css');
  });

  it('changes the code theme', async (): Promise<void> => {
    const { fixture, host }: Setup = setup();
    onTestFinished((): void => {
      document.getElementById('hljs-theme-import')?.remove();
    });
    host.codeTheme.set('github');
    await settle(fixture);

    host.codeTheme.set('vs2015');
    await settle(fixture);

    expect(
      queryElement(document.head, '#hljs-theme-import', HTMLLinkElement).href,
    ).toContain('/styles/vs2015.css');
  });

  it('numbers the lines of a local gist', async (): Promise<void> => {
    const { fixture, host, root }: Setup = setup();
    onTestFinished((): void => {
      delete window.hljs;
    });
    host.showLineNumbers.set(true);
    host.gist.set(createLocalGist());

    await vi.waitFor(async (): Promise<void> => {
      await settle(fixture);
      expect(getLineNumbers(root)).toEqual(['1', '2']);
    });

    expect(
      queryElements(root, 'td.hljs-ln-code', HTMLTableCellElement).map(getText),
    ).toEqual(['let first = 1;', 'let second = 2;']);
  });

  it('numbers the lines once they are asked for', async (): Promise<void> => {
    const { fixture, host, root }: Setup = setup();
    onTestFinished((): void => {
      delete window.hljs;
    });
    delete window.hljs;
    host.gist.set(createLocalGist());
    await settle(fixture);
    expect(getLineNumbers(root)).toEqual([]);

    host.showLineNumbers.set(true);

    await vi.waitFor(async (): Promise<void> => {
      await settle(fixture);
      expect(getLineNumbers(root)).toEqual(['1', '2']);
    });
  });

  it('takes the line numbers away again', async (): Promise<void> => {
    const { fixture, host, root }: Setup = setup();
    onTestFinished((): void => {
      delete window.hljs;
    });
    host.showLineNumbers.set(true);
    host.gist.set(createLocalGist());
    await vi.waitFor(async (): Promise<void> => {
      await settle(fixture);
      expect(getLineNumbers(root)).toEqual(['1', '2']);
    });

    host.showLineNumbers.set(false);
    await settle(fixture);

    expect(getLineNumbers(root)).toEqual([]);
    expect(getText(queryElement(root, 'code', HTMLElement))).toBe(
      'let first = 1; let second = 2;',
    );
  });
});
