/** Returns the text of an element the way it looks, without the line breaks. */
export function getText(element: Element): string {
  return element.textContent.replace(/\s+/g, ' ').trim();
}
