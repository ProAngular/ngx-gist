/**
 * Material's tabs need a `ResizeObserver`, which jsdom does not have. The end of
 * the test takes it away again.
 */
export function stubResizeObserver(): void {
  onTestFinished((): void => {
    vi.unstubAllGlobals();
  });
  vi.stubGlobal(
    'ResizeObserver',
    class {
      public disconnect(): void {
        // Nothing is ever observed.
      }

      public observe(): void {
        // jsdom has no layout, so no size ever changes.
      }

      public unobserve(): void {
        // Nothing is ever observed.
      }
    },
  );
}
