import { ComponentFixture, TestBed } from '@angular/core/testing';

import {
  expectAccessibleNames,
  getHost,
  queryElements,
  settle,
} from 'src/app/testing';

import { HeaderComponent } from './header.component';

async function setup(): Promise<HTMLElement> {
  const fixture: ComponentFixture<HeaderComponent> =
    TestBed.createComponent(HeaderComponent);
  await settle(fixture);

  return getHost(fixture);
}

describe('HeaderComponent', (): void => {
  it('links to the website and to the repository', async (): Promise<void> => {
    const host: HTMLElement = await setup();

    expect(
      queryElements(host, 'a', HTMLAnchorElement).map(
        (link: HTMLAnchorElement): string => link.href,
      ),
    ).toEqual([
      'https://www.proangular.com/',
      'https://github.com/ProAngular/ngx-gist',
    ]);
    expectAccessibleNames(host);
  });
});
