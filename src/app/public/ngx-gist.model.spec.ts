import { createGistResponse } from 'src/app/testing';

import { NgxGist, gistCodec } from './ngx-gist.model';

describe('NgxGist', (): void => {
  describe('deserialize', (): void => {
    it('builds the model from an object', (): void => {
      const gist: NgxGist | null = NgxGist.deserialize(createGistResponse());

      expect(gist).toBeInstanceOf(NgxGist);
      expect(gist?.id).toBe('abc123');
      expect(gist?.created_at.toISOString()).toBe('2024-01-01T00:00:00.000Z');
      expect(gist?.updated_at.toISOString()).toBe('2024-01-02T00:00:00.000Z');
      expect(
        gist?.highlightedFiles.map(
          ({ filename }: NgxGist['highlightedFiles'][number]): string =>
            filename,
        ),
      ).toEqual(['hello.ts', 'style.css']);
      expect(gist?.highlightedFiles[0]?.highlightedContent).toContain('hello');
    });

    it('builds the model from a JSON string', (): void => {
      const gist: NgxGist | null = NgxGist.deserialize(
        JSON.stringify(createGistResponse('xyz')),
      );

      expect(gist?.id).toBe('xyz');
    });

    it('accepts Date instances for the date fields', (): void => {
      const gist: NgxGist | null = NgxGist.deserialize({
        ...createGistResponse(),
        created_at: new Date('2023-05-05T00:00:00.000Z'),
      });

      expect(gist?.created_at.toISOString()).toBe('2023-05-05T00:00:00.000Z');
    });

    it('accepts a gist without an owner', (): void => {
      const gist: NgxGist | null = NgxGist.deserialize(createGistResponse());

      expect(gist).not.toBeNull();
      expect(gist?.owner).toBeUndefined();
    });

    it.each([
      null,
      undefined,
      42,
      '',
      '   ',
      'not json',
      '{"id":1}',
      {},
      { ...createGistResponse(), id: undefined },
      { ...createGistResponse(), comments: 'many' },
      { ...createGistResponse(), created_at: 12345 },
      { ...createGistResponse(), owner: { login: 'only-login' } },
    ])('returns null for invalid input %#', (value: unknown): void => {
      expect(NgxGist.deserialize(value)).toBeNull();
    });
  });

  describe('create', (): void => {
    it('builds a local gist from files', (): void => {
      const gist: NgxGist = NgxGist.create({
        files: [
          { content: 'const a = 1;', filename: 'a.ts' },
          { content: 'p { margin: 0; }', filename: 'b.css' },
        ],
        languageOverride: 'typescript',
      });

      expect(Object.keys(gist.files)).toEqual(['a.ts', 'b.css']);
      expect(gist.highlightedFiles).toHaveLength(2);
      expect(gist.description).toBe('');
      expect(gist.id).toBe('');
      expect(gist.languageOverride).toBe('typescript');
    });

    it('uses the optional description and created date', (): void => {
      const gist: NgxGist = NgxGist.create({
        created_at: new Date('2020-02-02T00:00:00.000Z'),
        description: 'Hello',
        files: [],
      });

      expect(gist.description).toBe('Hello');
      expect(gist.created_at.toISOString()).toBe('2020-02-02T00:00:00.000Z');
    });
  });
});

describe('gistCodec', (): void => {
  it('accepts a response and rejects anything else', (): void => {
    expect(gistCodec.is(createGistResponse())).toBe(true);
    expect(gistCodec.is({ ...createGistResponse(), files: 'x' })).toBe(false);
  });
});
