import { queryElement, queryElements } from './query-element';

function setup(): HTMLElement {
  const root: HTMLElement = document.createElement('div');
  root.innerHTML = '<input /><input />';

  return root;
}

describe('queryElement', (): void => {
  it('returns the element with its type', (): void => {
    const input: HTMLInputElement = queryElement(
      setup(),
      'input',
      HTMLInputElement,
    );

    expect(input.tagName).toBe('INPUT');
  });

  it('throws when nothing matches', (): void => {
    expect((): void => {
      queryElement(setup(), 'button', HTMLButtonElement);
    }).toThrow('No HTMLButtonElement matches "button".');
  });

  it('throws when the element has another type', (): void => {
    expect((): void => {
      queryElement(setup(), 'input', HTMLButtonElement);
    }).toThrow('No HTMLButtonElement matches "input".');
  });
});

describe('queryElements', (): void => {
  it('returns every element with its type', (): void => {
    expect(queryElements(setup(), 'input', HTMLInputElement)).toHaveLength(2);
  });

  it('returns an empty list when nothing matches', (): void => {
    expect(queryElements(setup(), 'button', HTMLButtonElement)).toEqual([]);
  });

  it('throws when an element has another type', (): void => {
    expect((): void => {
      queryElements(setup(), 'input', HTMLButtonElement);
    }).toThrow('No HTMLButtonElement matches "input".');
  });
});
