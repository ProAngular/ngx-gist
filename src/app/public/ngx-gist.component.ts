import {
  Component,
  DestroyRef,
  InputSignal,
  OnInit,
  Signal,
  WritableSignal,
  computed,
  inject,
  input,
  linkedSignal,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { MatCardModule } from '@angular/material/card';
import { MatTabsModule } from '@angular/material/tabs';

import { Observable, filter, firstValueFrom } from 'rxjs';

import { GistFileFilterPipe } from './ngx-gist-file-filter.pipe';
import { NgxGistLineNumbersService } from './ngx-gist-line-numbers.service';
import {
  HighlightJsTheme,
  NgxGistThemeService,
} from './ngx-gist-theme.service';
import { NgxGist } from './ngx-gist.model';
import { NgxGistService } from './ngx-gist.service';
import { isNonEmptyValue } from './ngx-gist.utilities';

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
export class NgxGistComponent implements OnInit {
  private readonly destroyRef: DestroyRef = inject(DestroyRef);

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

  private readonly gistId$: Observable<string | undefined> = toObservable(
    this.gistId,
  );
  /** Turns true once the line numbers library had its chance to load. */
  private readonly isReady: WritableSignal<boolean> = signal<boolean>(false);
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
   * Note: Only _one_ theme can be loaded on a single page at a time! The first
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
   * Tip: Can be either a string or string array. File names much match exactly,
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
      const isNumbered: boolean = this.isReady() && this.showLineNumbers();

      return this.displayedGist()?.highlightedFiles.map(
        (file: NgxGist['highlightedFiles'][number]): DisplayedFile => ({
          ...file,
          lines: isNumbered
            ? this.ngxGistLineNumbersService.getLines(file.highlightedContent)
            : [],
        }),
      );
    });

  public ngOnInit(): void {
    // Load theme
    this.setHljsTheme();

    void this.loadGists();
  }

  private async loadGist(gistId: string): Promise<void> {
    if (this.useCache()) {
      const cachedValue: NgxGist | null =
        this.ngxGistService.getFromCache(gistId);
      if (cachedValue) {
        // Value is cached and not previously expired, use it.
        this.displayedGist.set(cachedValue);
        return;
      }
    }

    // Fetch and hydrate model. When the fetch fails the initial gist stays.
    const fetchedGist: NgxGist | null = await firstValueFrom(
      this.ngxGistService.get(gistId),
    );
    if (!fetchedGist) {
      return;
    }
    this.displayedGist.set(fetchedGist);

    if (this.useCache()) {
      // Set value in cache for reuse saving on the amount of HTTP requests.
      // Set refresh time to be a hard coded 24 hours. This was once configurable
      // but I decided against it for simplicities sake on ease of use.
      this.ngxGistService.setToCache(fetchedGist, 1440);
    }
  }

  private async loadGists(): Promise<void> {
    // Load line numbers
    if (this.showLineNumbers()) {
      await this.ngxGistLineNumbersService.load();
    }
    this.isReady.set(true);

    // Load gist(s) async
    this.gistId$
      .pipe(filter(isNonEmptyValue), takeUntilDestroyed(this.destroyRef))
      .subscribe((gistId: string): void => {
        void this.loadGist(gistId);
      });
  }

  private setHljsTheme(): void {
    const codeTheme: HighlightJsTheme | undefined = this.codeTheme();
    if (!codeTheme) {
      return;
    }
    this.ngxGistThemeService.setTheme(codeTheme);
  }
}
