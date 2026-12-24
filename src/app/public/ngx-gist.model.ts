import hljs, { AutoHighlightResult } from 'highlight.js';
import * as io from 'io-ts';

import {
  dateCodec,
  decodeValueElseNull,
  isNonEmptyString,
  parsedJsonFromStringCodec,
} from './ngx-gist.utilities';

/**
 * A gist with its files highlighted. Use `NgxGist.create` for local code and
 * `NgxGist.deserialize` for a response from GitHub.
 */
export class NgxGist implements Gist {
  public constructor(args: Gist & Pick<NgxGist, 'languageOverride'>) {
    this.comments = args.comments;
    this.comments_url = args.comments_url;
    this.commits_url = args.commits_url;
    this.created_at = new Date(args.created_at);
    this.description = args.description;
    this.files = args.files;
    this.forks = args.forks;
    this.forks_url = args.forks_url;
    this.git_pull_url = args.git_pull_url;
    this.git_push_url = args.git_push_url;
    this.history = args.history;
    this.html_url = args.html_url;
    this.id = args.id;
    this.node_id = args.node_id;
    this.owner = args.owner;
    this.public = args.public;
    this.truncated = args.truncated;
    this.updated_at = new Date(args.updated_at);
    this.url = args.url;
    this.user = args.user;

    // Additional properties
    this.languageOverride = args.languageOverride;
    this.highlightedFiles = Object.values(this.files).map(
      (file: GistFilesContent): HighlightedFiles[number] => ({
        ...file,
        highlightedContent: highlightContent(
          file.content,
          this.languageOverride,
        ),
      }),
    );
  }

  /** Core gist properties */
  public readonly comments: number;
  public readonly comments_url: string;
  public readonly commits_url: string;
  public readonly created_at: Date;
  public readonly description: string;
  public readonly files: io.TypeOf<typeof gistFilesCodec>;
  public readonly forks: unknown[];
  public readonly forks_url: string;
  public readonly git_pull_url: string;
  public readonly git_push_url: string;
  /** Additional properties */
  public readonly highlightedFiles: HighlightedFiles;
  public readonly history: Array<io.TypeOf<typeof gistHistoryCodec>>;
  public readonly html_url: string;
  public readonly id: string;
  /**
   * The `highlight.js` language of every file, by name or alias. Without one, or
   * with one that `highlight.js` does not know, it guesses the language.
   */
  public readonly languageOverride?: string;
  public readonly node_id: string;
  public readonly owner?: io.TypeOf<typeof gitHubUserCodec>;
  public readonly public: boolean;
  public readonly truncated: boolean;
  public readonly updated_at: Date;

  public readonly url: string;
  public readonly user?: unknown;

  /**
   * Create a local, static gist object. Do not use this for fetched data.
   * Used for creating and displaying local code samples.
   *
   * Use `deserialize` sibling function for remote "unknown" responses.
   *
   * @param args Minimally necessary parameters for displaying local code.
   * @returns A 'partial' model in which unnecessary fields are dummy data.
   */
  public static create(
    args: Partial<Pick<Gist, 'created_at' | 'description'>> &
      Pick<NgxGist, 'languageOverride'> & { files: Files },
  ): NgxGist {
    const files: NgxGist['files'] = args.files.reduce<NgxGist['files']>(
      (
        result: NgxGist['files'],
        { content, filename }: Files[number],
      ): NgxGist['files'] => ({
        ...result,
        [filename]: {
          // Passed in values, use these.
          content,
          filename,
          // Leave these empty, not needed for a local, static model.
          language: '',
          raw_url: '',
          size: 0,
          truncated: false,
          type: '',
        },
      }),
      {},
    );

    return new NgxGist({
      // Properties with settable values. These are the minimum values needed
      // for displaying non "remote".
      created_at: args.created_at ? new Date(args.created_at) : new Date(),
      description: args.description ?? '',
      files,
      languageOverride: args.languageOverride,
      // Empty properties that aren't needed for displaying non "remote" gists
      comments: 0,
      comments_url: '',
      commits_url: '',
      forks: [],
      forks_url: '',
      git_pull_url: '',
      git_push_url: '',
      history: [],
      html_url: '',
      id: '',
      node_id: '',
      owner: undefined,
      public: true,
      truncated: false,
      updated_at: new Date(),
      url: '',
      user: undefined,
    });
  }

  /**
   * Deserialize and decode fetched/unknown data into the full model.
   *
   * @param value Unknown value, but expects a full model either by object or JSON string.
   * @returns Either the full model or null if deserialization fails.
   */
  public static deserialize(value: unknown): NgxGist | null {
    const decoded: Gist | null =
      // Decode as object or continue
      decodeValueElseNull(gistCodec)(value) ??
      // Decode as string or return null
      (isNonEmptyString(value)
        ? decodeValueElseNull(gistFromJsonStringCodec)(value)
        : null);

    return decoded ? new NgxGist(decoded) : null;
  }
}

type Files = Array<Pick<GistFilesContent, 'content' | 'filename'>>;

type HighlightedFiles = Array<GistFilesContent & HighlightedContent>;

interface HighlightedContent {
  highlightedContent: string;
}

/**
 * `highlight.js` guesses a language by trying every one it has on the code. That
 * takes seconds for a large file, so only the first characters are used for it.
 */
const GUESS_LENGTH: number = 10_000;

function highlightContent(content: string, languageOverride?: string): string {
  // An unknown language would throw, so that one is guessed too.
  if (languageOverride && hljs.getLanguage(languageOverride)) {
    return hljs.highlight(content, { language: languageOverride }).value;
  }

  const guess: AutoHighlightResult = hljs.highlightAuto(
    content.slice(0, GUESS_LENGTH),
  );

  return content.length > GUESS_LENGTH
    ? hljs.highlight(content, { language: guess.language ?? 'plaintext' }).value
    : guess.value;
}

/** GitHub sends `null` for a text that is empty. The model has `''` instead. */
const gitHubTextCodec = new io.Type<string, string, unknown>(
  'GitHubText',
  (value: unknown): value is string => io.string.is(value),
  (value: unknown, context: io.Context): io.Validation<string> =>
    value === null ? io.success('') : io.string.validate(value, context),
  io.identity,
);

const gitHubUserCodec = io.readonly(
  io.type({
    avatar_url: io.string,
    events_url: io.string,
    followers_url: io.string,
    following_url: io.string,
    gists_url: io.string,
    gravatar_id: gitHubTextCodec,
    html_url: io.string,
    id: io.number,
    login: io.string,
    node_id: io.string,
    organizations_url: io.string,
    received_events_url: io.string,
    repos_url: io.string,
    site_admin: io.boolean,
    starred_url: io.string,
    subscriptions_url: io.string,
    type: io.string,
    url: io.string,
  }),
  'GitHubUser',
);

const gistHistoryChangeStatusCodec = io.readonly(
  // GitHub leaves the numbers out when it can't tell them.
  io.partial({
    additions: io.number,
    deletions: io.number,
    total: io.number,
  }),
  'GistChangeStatus',
);

const gistHistoryCodec = io.readonly(
  io.type({
    change_status: gistHistoryChangeStatusCodec,
    committed_at: io.union([dateCodec, io.string]),
    url: io.string,
    user: io.union([gitHubUserCodec, io.null]),
    version: io.string,
  }),
  'GistHistory',
);

const gistFilesContentCodec = io.type({
  content: io.string,
  filename: io.string,
  language: gitHubTextCodec,
  raw_url: io.string,
  size: io.number,
  truncated: io.boolean,
  type: io.string,
});
type GistFilesContent = io.TypeOf<typeof gistFilesContentCodec>;

const gistFilesCodec = io.record(io.string, gistFilesContentCodec);

/**
 * Decodes a gist the way GitHub returns it. Use `decode` for a response, because
 * it also turns a language or a description that is `null` into an empty text.
 */
export const gistCodec = io.readonly(
  io.intersection([
    io.type({
      comments: io.number,
      comments_url: io.string,
      commits_url: io.string,
      created_at: io.union([dateCodec, io.string]),
      description: gitHubTextCodec,
      files: gistFilesCodec,
      forks: io.UnknownArray,
      forks_url: io.string,
      git_pull_url: io.string,
      git_push_url: io.string,
      history: io.array(gistHistoryCodec),
      html_url: io.string,
      id: io.string,
      node_id: io.string,
      public: io.boolean,
      truncated: io.boolean,
      updated_at: io.union([dateCodec, io.string]),
      url: io.string,
    }),
    io.partial({
      owner: io.union([gitHubUserCodec, io.undefined]),
      user: io.union([io.unknown, io.null, io.undefined]),
    }),
  ]),
  'Gist',
);

const gistFromJsonStringCodec = parsedJsonFromStringCodec.pipe(
  gistCodec,
  'GistFromJsonString',
);

/**
 * Official Gist object
 * https://docs.github.com/en/rest/gists
 */
type Gist = io.TypeOf<typeof gistCodec>;
