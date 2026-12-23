import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { getHost } from './get-host';

@Component({ selector: 'ngx-example-host', template: '' })
class Example {}

describe('getHost', (): void => {
  it('returns the host element of the component', (): void => {
    const fixture: ComponentFixture<Example> = TestBed.createComponent(Example);

    expect(getHost(fixture)).toBeInstanceOf(HTMLElement);
  });

  it('throws when the host is not an HTML element', (): void => {
    const fixture: ComponentFixture<Example> = TestBed.createComponent(Example);
    fixture.nativeElement = document.createTextNode('');

    expect((): void => {
      getHost(fixture);
    }).toThrow('The host of this fixture is not an HTML element.');
  });
});
