import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  TestRequest,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import {
  expectAccessibleNames,
  getHost,
  getText,
  queryElements,
  settle,
  stubResizeObserver,
} from 'src/app/testing';

import { ExampleComponent } from './example.component';

const URL: string =
  'https://api.github.com/gists/d55ea012b585a16a9970878d90106d74';

interface Setup {
  host: HTMLElement;
  requests: TestRequest[];
}

async function setup(): Promise<Setup> {
  stubResizeObserver();
  onTestFinished((): void => {
    localStorage.clear();
    document.getElementById('hljs-theme-import')?.remove();
  });
  TestBed.configureTestingModule({
    providers: [provideHttpClient(), provideHttpClientTesting()],
  });
  const fixture: ComponentFixture<ExampleComponent> =
    TestBed.createComponent(ExampleComponent);
  const requests: TestRequest[] = [];

  // The examples start to fetch once the line numbers library is there.
  await vi.waitFor(async (): Promise<void> => {
    await settle(fixture);
    requests.push(...TestBed.inject(HttpTestingController).match(URL));
    expect(requests).toHaveLength(6);
  });

  return { host: getHost(fixture), requests };
}

describe('ExampleComponent', (): void => {
  it('fetches the gist of every example but the local one', async (): Promise<void> => {
    const { host }: Setup = await setup();

    expect(queryElements(host, 'ngx-gist', HTMLElement)).toHaveLength(7);
    expect(
      queryElements(host, '[role="tab"]', HTMLElement).map(getText),
    ).toEqual(['get-time.ts', 'print-hello-world.js']);
    expectAccessibleNames(host);
  });
});
