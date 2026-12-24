import { getText } from './get-text';

describe('getText', (): void => {
  it('puts the text of an element on one line', (): void => {
    const element: HTMLElement = document.createElement('p');
    element.innerHTML = '\n  Hello\n  <b>world</b>  \n';

    expect(getText(element)).toBe('Hello world');
  });
});
