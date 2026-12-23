import { expectAccessibleNames } from './expect-accessible-names';

function setup(html: string): HTMLElement {
  const root: HTMLElement = document.createElement('div');
  root.innerHTML = html;
  document.body.append(root);
  onTestFinished((): void => {
    root.remove();
  });

  return root;
}

describe('expectAccessibleNames', (): void => {
  it('accepts controls with a name', (): void => {
    const root: HTMLElement = setup(
      '<label for="a">City</label><input id="a"><button>Save</button>',
    );

    expect((): void => {
      expectAccessibleNames(root);
    }).not.toThrow();
  });

  it.each([
    '<input>',
    '<button></button>',
    '<a href="/"></a>',
    '<div role="tab"></div>',
  ])('rejects %s', (html: string): void => {
    const root: HTMLElement = setup(html);

    expect((): void => {
      expectAccessibleNames(root);
    }).toThrow('controls without an accessible name');
  });
});
