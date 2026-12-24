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

  const host: HTMLElement = getHost(fixture);

  // The local example shows its files once the line numbers library is there.
  await vi.waitFor(async (): Promise<void> => {
    await settle(fixture);
    expect(host.querySelector('[role="tab"]')).not.toBeNull();
  });

  return {
    host,
    requests: TestBed.inject(HttpTestingController).match(URL),
  };
}

describe('ExampleComponent', (): void => {
  it('fetches the gist of every example but the local one', async (): Promise<void> => {
    const { host, requests }: Setup = await setup();

    expect(queryElements(host, 'ngx-gist', HTMLElement)).toHaveLength(7);
    expect(requests).toHaveLength(6);
    expect(
      queryElements(host, '[role="tab"]', HTMLElement).map(getText),
    ).toEqual(['get-time.ts', 'print-hello-world.js']);
    expectAccessibleNames(host);
  });
});
