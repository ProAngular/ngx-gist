import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';

import { Observable, catchError, map, of } from 'rxjs';

import * as io from 'io-ts';

import { NgxGist, gistCodec } from './ngx-gist.model';
import {
  decodeValueElseNull,
  isNonEmptyString,
  parsedJsonFromStringCodec,
} from './ngx-gist.utilities';

/** Fetches gists from GitHub and keeps them in the local storage. */
@Injectable()
export class NgxGistService {
  private readonly delimiter: string = '||';

  private readonly httpClient: HttpClient = inject(HttpClient);

  /**
   * Fetch gist data from GitHub.
   *
   * @param gistId GitHub gist id
   * @returns Full gist model, or null when the request or the decoding fails.
   */
  public get(gistId: string): Observable<NgxGist | null> {
    return this.httpClient
      .get<unknown>(`https://api.github.com/gists/${gistId}`)
      .pipe(
        catchError((error: unknown): Observable<null> => {
          console.error(error);

          return of(null);
        }),
        map((response: unknown): NgxGist | null =>
          NgxGist.deserialize(response),
        ),
      );
  }

  public getFromCache(gistId: string): NgxGist | null {
    const key: string = this.getKey(gistId);
    const value: null | string = localStorage.getItem(key);

    if (!isNonEmptyString(value)) {
      // Doesn't exist in memory
      return null;
    }

    const storedGist: null | StoredGist = decodeValueElseNull(
      storedGistFromJsonStringCodec,
    )(value);

    // Remove a value that is corrupt or has since expired.
    if (!storedGist || Date.now() > storedGist.expiration) {
      localStorage.removeItem(key);

      return null;
    }

    return new NgxGist(storedGist.value);
  }

  public setToCache(gist: NgxGist, expiresInMinutes: number): void {
    const value: StoredGist = {
      expiration: Date.now() + expiresInMinutes * 60_000,
      value: gist,
    };

    localStorage.setItem(this.getKey(gist.id), JSON.stringify(value));
  }

  private getKey(gistId: string): string {
    return `gist${this.delimiter}${gistId}`;
  }
}

const storedGistCodec = io.readonly(
  io.type({
    expiration: io.number,
    value: gistCodec,
  }),
  'StoredGist',
);

const storedGistFromJsonStringCodec = parsedJsonFromStringCodec.pipe(
  storedGistCodec,
  'StoredGistFromJsonString',
);

type StoredGist = io.TypeOf<typeof storedGistCodec>;
