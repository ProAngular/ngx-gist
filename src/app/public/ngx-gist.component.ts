import {
  Component,
  InputSignal,
  Signal,
  WritableSignal,
  computed,
  effect,
  inject,
  input,
  linkedSignal,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { MatCardModule } from '@angular/material/card';
import { MatTabsModule } from '@angular/material/tabs';

import { EMPTY, Observable, of, switchMap, tap } from 'rxjs';

import { GistFileFilterPipe } from './ngx-gist-file-filter.pipe';
import { NgxGistLineNumbersService } from './ngx-gist-line-numbers.service';
import {
  HighlightJsTheme,
  NgxGistThemeService,
} from './ngx-gist-theme.service';
import { NgxGist } from './ngx-gist.model';
import { NgxGistService } from './ngx-gist.service';
import { isNonEmptyString } from './ngx-gist.utilities';

/** A highlighted file and its lines, which are empty without line numbers. */
type DisplayedFile = NgxGist['highlightedFiles'][number] & { lines: string[] };

/** Shows the files of a gist, from GitHub or from local code, in tabs. */
@Component({
  selector: 'ngx-gist',
  templateUrl: './ngx-gist.component.html',
  styleUrl: './ngx-gist.component.scss',
  imports: [GistFileFilterPipe, MatCardModule, MatTabsModule],
  providers: [NgxGistLineNumbersService, NgxGistService, NgxGistThemeService],
})
export class NgxGistComponent {
  public constructor() {
    effect((): void => {
      const codeTheme: HighlightJsTheme | undefined = this.codeTheme();

      if (codeTheme) {
        this.ngxGistThemeService.setTheme(codeTheme);
      }
    });

    effect((): void => {
      if (this.showLineNumbers()) {
        void this.ngxGistLineNumbersService.load();
      }
    });

    toObservable(this.gistId)
      .pipe(
        // A new id cancels a request that is still open, so a late answer can't
        // replace the gist that was asked for last.
        switchMap((gistId: string | undefined): Observable<NgxGist | null> => {
          this.displayedGist.set(this.gist());
          this.hasFailed.set(false);

          return isNonEmptyString(gistId) ? this.loadGist(gistId) : EMPTY;
        }),
        takeUntilDestroyed(),
      )
      .subscribe((gist: NgxGist | null): void => {
        if (gist) {
          this.displayedGist.set(gist);
        } else {
          // The local gist stays, if there is one.
          this.hasFailed.set(true);
        }
      });
  }

  private readonly ngxGistLineNumbersService: NgxGistLineNumbersService =
    inject(NgxGistLineNumbersService);

  private readonly ngxGistService: NgxGistService = inject(NgxGistService);
  private readonly ngxGistThemeService: NgxGistThemeService =
    inject(NgxGistThemeService);

  /**
   * The `highlight.js` code theme to use and display.
   *
   * Default: `undefined`
   *
   * Note: Only _one_ theme can be loaded on a single page at a time! The last
   * theme to load will apply to all gists on the page.
   */
  public readonly codeTheme: InputSignal<HighlightJsTheme | undefined> =
    input<HighlightJsTheme>();

  /**
   * Display in the DOM only the selected filename(s) from the gists files array.
   *
   * Default: `undefined`
   *
   * Example: `'my-styles.scss'` or `'super-feature.ts'`
   *
   * Tip: Can be either a string or string array. File names must match exactly,
   * be sure to remove any leading or trailing whitespace in the provided strings.
   */
  public readonly displayOnlyFileNames: InputSignal<
    readonly string[] | string | undefined
  > = input<readonly string[] | string>();

  /**
   * Provide a static gist model here directly which will be displayed if
   * no `gistId` is provided for remote fetching. Also this model will be
   * displayed should a fetch fail when retrieving `gistId`, or overwritten
   * once the pertaining `gistId` data is fetched.
   *
   * Default: `undefined`
   */
  public readonly gist: InputSignal<NgxGist | undefined> = input<NgxGist>();

  /**
   * Provide the GitHub gist id to be fetched and loaded. This can be found in
   * URL of the gists you create. For example the id `TH1515th31DT0C0PY` in:
   * https://gist.github.com/FakeUserName/TH1515th31DT0C0PY
   *
   * Default: `undefined`
   *
   * Tip: Alternatively, provide a value directly in the sibling input `gist`.
   */
  public readonly gistId: InputSignal<string | undefined> = input<string>();

  /**
   * Optionally hide the gist link which opens the gist on GitHub. The gist links
   * automatically display for remote gists, but can be hidden with this feature.
   *
   * Default: `false`
   */
  public readonly hideGistLink: InputSignal<boolean> = input<boolean>(false);

  /**
   * Display or hide the line numbers in your gist code snippets.
   *
   * Default: `true`
   */
  public readonly showLineNumbers: InputSignal<boolean> = input<boolean>(true);

  /**
   * Cache the GitHub gist request in local memory for 24 hours. GitHub has a
   * request limit, so this helps in reducing bandwidth. Loads previously
   * fetched gist content from the users machine on refresh and page re-visits.
   *
   * Default: `true`
   */
  public readonly useCache: InputSignal<boolean> = input<boolean>(true);

  /**
   * The gist currently on display. It starts as the `gist` input, is replaced
   * by the fetched gist once `gistId` resolves, and resets when `gist` changes.
   */
  protected readonly displayedGist: WritableSignal<NgxGist | undefined> =
    linkedSignal<NgxGist | undefined>((): NgxGist | undefined => this.gist());

  /** The files of that gist, split into lines when these get numbers. */
  protected readonly displayedFiles: Signal<DisplayedFile[] | undefined> =
    computed<DisplayedFile[] | undefined>((): DisplayedFile[] | undefined => {
      const isNumbered: boolean = this.showLineNumbers();

      if (isNumbered && !this.ngxGistLineNumbersService.isReady()) {
        // Wait for the library, so the numbers don't appear a moment later.
        return undefined;
      }

      return this.displayedGist()?.highlightedFiles.map(
        (file: NgxGist['highlightedFiles'][number]): DisplayedFile => ({
          ...file,
          lines: isNumbered
            ? this.ngxGistLineNumbersService.getLines(file.highlightedContent)
            : [],
        }),
      );
    });

  /** Whether the last gist could not be fetched. */
  protected readonly hasFailed: WritableSignal<boolean> =
    signal<boolean>(false);

  private loadGist(gistId: string): Observable<NgxGist | null> {
    if (!this.useCache()) {
      return this.ngxGistService.get(gistId);
    }

    const cachedGist: NgxGist | null = this.ngxGistService.getFromCache(gistId);

    if (cachedGist) {
      return of(cachedGist);
    }

    return this.ngxGistService.get(gistId).pipe(
      tap((gist: NgxGist | null): void => {
        if (gist) {
          // The 24 hours were configurable once, but one fixed time keeps the
          // component easy to use.
          this.ngxGistService.setToCache(gistId, gist, 24 * 60);
        }
      }),
    );
  }
}
