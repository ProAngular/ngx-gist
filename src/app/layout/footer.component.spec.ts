import { ComponentFixture, TestBed } from '@angular/core/testing';

import {
  expectAccessibleNames,
  getHost,
  getText,
  queryElement,
  settle,
} from 'src/app/testing';

import { FooterComponent } from './footer.component';

async function setup(year: number): Promise<HTMLElement> {
  vi.useFakeTimers({ now: new Date(year, 5, 15), toFake: ['Date'] });
  onTestFinished((): void => {
    vi.useRealTimers();
  });
  const fixture: ComponentFixture<FooterComponent> =
    TestBed.createComponent(FooterComponent);
  await settle(fixture);

  return getHost(fixture);
}

describe('FooterComponent', (): void => {
  it('starts the copyright in 2022', async (): Promise<void> => {
    const host: HTMLElement = await setup(2022);

    expect(getText(queryElement(host, 'p', HTMLElement))).toBe(
      'Copyright © Pro Angular 2022',
    );
  });

  it('ends the copyright in the current year', async (): Promise<void> => {
    const host: HTMLElement = await setup(2031);

    expect(getText(queryElement(host, 'p', HTMLElement))).toBe(
      'Copyright © Pro Angular 2022 - 2031',
    );
    expectAccessibleNames(host);
  });
});
