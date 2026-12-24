import { GistFileFilterPipe } from './ngx-gist-file-filter.pipe';
import { NgxGist } from './ngx-gist.model';

type NamesInput = Parameters<GistFileFilterPipe['transform']>[1];

/** Filters three files and returns the names of the ones that are left. */
function filterNames(displayOnlyFileNames?: NamesInput): string[] {
  const { highlightedFiles }: NgxGist = NgxGist.create({
    files: [
      { content: 'a', filename: 'a.ts' },
      { content: 'b', filename: 'b.ts' },
      { content: 'c', filename: 'c.ts' },
    ],
  });

  return new GistFileFilterPipe()
    .transform(highlightedFiles, displayOnlyFileNames)
    .map(
      ({ filename }: NgxGist['highlightedFiles'][number]): string => filename,
    );
}

describe('GistFileFilterPipe', (): void => {
  it('returns an empty list without files', (): void => {
    expect(new GistFileFilterPipe().transform(null, 'a.ts')).toEqual([]);
  });

  it.each([undefined, null, '', '   '])(
    'returns every file for %j',
    (names: NamesInput): void => {
      expect(filterNames(names)).toEqual(['a.ts', 'b.ts', 'c.ts']);
    },
  );

  it('filters by one file name', (): void => {
    expect(filterNames('b.ts')).toEqual(['b.ts']);
  });

  it('filters by many file names', (): void => {
    expect(filterNames(['a.ts', 'c.ts'])).toEqual(['a.ts', 'c.ts']);
  });

  it('returns nothing when no file name matches', (): void => {
    expect(filterNames('missing.ts')).toEqual([]);
    expect(filterNames([])).toEqual([]);
  });
});
