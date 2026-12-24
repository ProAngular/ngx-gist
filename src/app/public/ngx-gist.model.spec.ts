import hljs from 'highlight.js';
import type { MockInstance } from 'vitest';

import { createGistResponse } from 'src/app/testing';

import { NgxGist, gistCodec } from './ngx-gist.model';

/** Returns the highlighted code of a local gist with two files. */
function highlight(languageOverride: string | undefined): string[] {
  return NgxGist.create({
    files: [
      { content: 'const a = 1;', filename: 'a.js' },
      { content: 'let b = 2;', filename: 'b.js' },
    ],
    languageOverride,
  }).highlightedFiles.map(
    ({ highlightedContent }: NgxGist['highlightedFiles'][number]): string =>
      highlightedContent,
  );
}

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

    it('accepts what GitHub leaves empty', (): void => {
      const gist: NgxGist | null = NgxGist.deserialize({
        ...createGistResponse(),
        description: null,
        files: {
          LICENSE: {
            content: 'MIT',
            filename: 'LICENSE',
            language: null,
            raw_url: 'https://gist.githubusercontent.com/raw/abc123/LICENSE',
            size: 3,
            truncated: false,
            type: 'text/plain',
          },
        },
        history: [
          {
            change_status: {},
            committed_at: '2024-01-01T00:00:00Z',
            url: 'https://api.github.com/gists/abc123/1',
            user: null,
            version: '1',
          },
        ],
      });

      expect(gist?.description).toBe('');
      expect(gist?.files['LICENSE']?.language).toBe('');
      expect(gist?.history).toHaveLength(1);
      expect(gist?.highlightedFiles).toHaveLength(1);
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

    it('highlights every file in the language it is told to use', (): void => {
      expect(highlight('plaintext')).toEqual(['const a = 1;', 'let b = 2;']);
    });

    it.each([undefined, '', 'not-a-language'])(
      'guesses the language for %j',
      (languageOverride: string | undefined): void => {
        expect(highlight(languageOverride)).toEqual([
          expect.stringContaining('<span class="hljs-'),
          expect.stringContaining('<span class="hljs-'),
        ]);
      },
    );

    it('guesses the language of a large file from its first part', (): void => {
      const guess: MockInstance<typeof hljs.highlightAuto> = vi.spyOn(
        hljs,
        'highlightAuto',
      );
      onTestFinished((): void => {
        guess.mockRestore();
      });
      const line: string = '{ "name": "value" }\n';

      const gist: NgxGist = NgxGist.create({
        files: [{ content: line.repeat(1000), filename: 'large.json' }],
      });

      expect(guess).toHaveBeenCalledExactlyOnceWith(
        line.repeat(1000).slice(0, 10_000),
      );
      expect(
        gist.highlightedFiles[0]?.highlightedContent.match(
          /<span class="hljs-attr">/g,
        ),
      ).toHaveLength(1000);
    });

    it('leaves a large file plain when no language fits', (): void => {
      const content: string = ' '.repeat(10_001);

      const gist: NgxGist = NgxGist.create({
        files: [{ content, filename: 'spaces.txt' }],
      });

      expect(gist.highlightedFiles[0]?.highlightedContent).toBe(content);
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
