import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { firstValueFrom } from 'rxjs';

import type { MockInstance } from 'vitest';

import { createGistResponse } from 'src/app/testing';

import { NgxGist } from './ngx-gist.model';
import { NgxGistService } from './ngx-gist.service';

const URL: string = 'https://api.github.com/gists/abc123';
const KEY: string = 'gist||abc123';

interface Setup {
  http: HttpTestingController;
  service: NgxGistService;
}

function setup(): Setup {
  onTestFinished((): void => {
    localStorage.clear();
  });
  TestBed.configureTestingModule({
    providers: [
      provideHttpClient(),
      provideHttpClientTesting(),
      NgxGistService,
    ],
  });

  return {
    http: TestBed.inject(HttpTestingController),
    service: TestBed.inject(NgxGistService),
  };
}

describe('NgxGistService', (): void => {
  describe('get', (): void => {
    it('turns the response into a gist', async (): Promise<void> => {
      const { http, service }: Setup = setup();
      const result: Promise<NgxGist | null> = firstValueFrom(
        service.get('abc123'),
      );

      http.expectOne(URL).flush(createGistResponse());

      const gist: NgxGist | null = await result;
      expect(gist).toBeInstanceOf(NgxGist);
      expect(gist?.id).toBe('abc123');
      expect(gist?.created_at).toBeInstanceOf(Date);
    });

    it('reports a failed request and returns null', async (): Promise<void> => {
      const { http, service }: Setup = setup();
      const report: MockInstance<typeof console.error> = vi
        .spyOn(console, 'error')
        .mockReturnValue(undefined);
      onTestFinished((): void => {
        report.mockRestore();
      });
      const result: Promise<NgxGist | null> = firstValueFrom(
        service.get('abc123'),
      );

      http.expectOne(URL).flush('bad', { status: 404, statusText: 'Missing' });

      expect(await result).toBeNull();
      expect(report).toHaveBeenCalledOnce();
    });

    it('returns null when the response is not a gist', async (): Promise<void> => {
      const { http, service }: Setup = setup();
      const result: Promise<NgxGist | null> = firstValueFrom(
        service.get('abc123'),
      );

      http.expectOne(URL).flush({ id: 5 });

      expect(await result).toBeNull();
    });
  });

  describe('cache', (): void => {
    it('returns null when nothing is stored', (): void => {
      expect(setup().service.getFromCache('abc123')).toBeNull();
    });

    it('returns a gist that it stored', (): void => {
      const { service }: Setup = setup();
      service.setToCache(
        'abc123',
        NgxGist.create({ files: [{ content: 'a', filename: 'a.ts' }] }),
        10,
      );

      const gist: NgxGist | null = service.getFromCache('abc123');

      expect(gist).toBeInstanceOf(NgxGist);
      expect(gist?.created_at).toBeInstanceOf(Date);
      expect(gist?.highlightedFiles).toHaveLength(1);
    });

    it('keeps a gist for the given minutes', (): void => {
      const { service }: Setup = setup();
      vi.useFakeTimers({ toFake: ['Date'] });
      onTestFinished((): void => {
        vi.useRealTimers();
      });
      service.setToCache('abc123', NgxGist.create({ files: [] }), 10);

      vi.setSystemTime(Date.now() + 10 * 60_000);
      expect(service.getFromCache('abc123')).not.toBeNull();

      vi.setSystemTime(Date.now() + 1);
      expect(service.getFromCache('abc123')).toBeNull();
    });

    it('removes an expired gist', (): void => {
      const { service }: Setup = setup();
      localStorage.setItem(
        KEY,
        JSON.stringify({
          expiration: Date.now() - 1000,
          value: createGistResponse(),
        }),
      );

      expect(service.getFromCache('abc123')).toBeNull();
      expect(localStorage.getItem(KEY)).toBeNull();
    });

    it('removes a corrupt gist', (): void => {
      const { service }: Setup = setup();
      localStorage.setItem(KEY, '{not json');

      expect(service.getFromCache('abc123')).toBeNull();
      expect(localStorage.getItem(KEY)).toBeNull();
    });
  });
});
