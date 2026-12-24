import { ComponentFixture } from '@angular/core/testing';

/**
 * Renders until nothing is left to do. One gist takes a few rounds, because it
 * loads the line numbers, then the gist, then the tabs that show it.
 */
export async function settle(
  fixture: ComponentFixture<unknown>,
): Promise<void> {
  for (let round: number = 0; round < 3; round++) {
    fixture.detectChanges();
    await fixture.whenStable();
  }
}
