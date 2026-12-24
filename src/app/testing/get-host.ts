import { ComponentFixture } from '@angular/core/testing';

/** Returns a fixture's host element, which Angular types as `any`. */
export function getHost(fixture: ComponentFixture<unknown>): HTMLElement {
  const host: unknown = fixture.nativeElement;

  if (!(host instanceof HTMLElement)) {
    throw new Error('The host of this fixture is not an HTML element.');
  }

  return host;
}
