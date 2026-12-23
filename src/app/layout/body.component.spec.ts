import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { getHost, getText, queryElement, settle } from 'src/app/testing';

import { BodyComponent } from './body.component';

@Component({
  selector: 'ngx-body-host',
  imports: [BodyComponent],
  template: '<ngx-body><p>Content</p></ngx-body>',
})
class BodyHost {}

describe('BodyComponent', (): void => {
  it('shows the content between its tags', async (): Promise<void> => {
    const fixture: ComponentFixture<BodyHost> =
      TestBed.createComponent(BodyHost);
    await settle(fixture);

    expect(
      getText(queryElement(getHost(fixture), 'ngx-body > p', HTMLElement)),
    ).toBe('Content');
  });
});
