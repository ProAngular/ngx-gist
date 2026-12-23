function check<T extends Element>(
  element: Element | null,
  selector: string,
  type: new () => T,
): T {
  if (!(element instanceof type)) {
    throw new Error(`No ${type.name} matches "${selector}".`);
  }

  return element;
}

/**
 * Finds an element and checks its type, so a spec needs no cast. It throws when
 * nothing matches, which fails the test at the line that asked for the element.
 */
export function queryElement<T extends Element>(
  root: ParentNode,
  selector: string,
  type: new () => T,
): T {
  return check(root.querySelector(selector), selector, type);
}

/** Finds every match. An empty list is fine, a match of another type is not. */
export function queryElements<T extends Element>(
  root: ParentNode,
  selector: string,
  type: new () => T,
): T[] {
  return [...root.querySelectorAll(selector)].map((element: Element): T =>
    check(element, selector, type),
  );
}
