import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import {
  expectAccessibleNames,
  getHost,
  getText,
  queryElement,
  settle,
  stubResizeObserver,
} from 'src/app/testing';

import { AppComponent } from './app.component';
import { appConfig } from './app.config';

async function setup(): Promise<HTMLElement> {
  stubResizeObserver();
  TestBed.configureTestingModule({
    // The real providers, but no request leaves the test.
    providers: [...appConfig.providers, provideHttpClientTesting()],
  });
  const fixture: ComponentFixture<AppComponent> =
    TestBed.createComponent(AppComponent);
  await settle(fixture);

  return getHost(fixture);
}

describe('AppComponent', (): void => {
  it('shows the examples between the header and the footer', async (): Promise<void> => {
    const host: HTMLElement = await setup();

    expect(
      [...host.children].map((element: Element): string => element.tagName),
    ).toEqual(['NGX-HEADER', 'NGX-BODY', 'NGX-FOOTER']);
    expect(getText(queryElement(host, 'ngx-body > h2', HTMLElement))).toBe(
      '@proangular/ngx-gist',
    );
    expect(
      queryElement(host, 'ngx-body > ngx-example', HTMLElement),
    ).toBeTruthy();
    expectAccessibleNames(host);
  });
});
