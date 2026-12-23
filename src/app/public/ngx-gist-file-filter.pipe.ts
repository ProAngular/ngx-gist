import { Pipe, PipeTransform } from '@angular/core';

import { isNonEmptyString, isStringArray } from './ngx-gist.utilities';

/** Keeps only the files that the `displayOnlyFileNames` input asks for. */
@Pipe({ name: 'gistFileFilter' })
export class GistFileFilterPipe implements PipeTransform {
  public transform<T extends { filename: string }>(
    files: null | readonly T[],
    displayOnlyFileNames?: null | readonly string[] | string,
  ): readonly T[] {
    if (!files) {
      return [];
    }

    if (isNonEmptyString(displayOnlyFileNames)) {
      return files.filter(
        ({ filename }: T): boolean => displayOnlyFileNames === filename,
      );
    }

    if (isStringArray(displayOnlyFileNames)) {
      return files.filter(({ filename }: T): boolean =>
        displayOnlyFileNames.includes(filename),
      );
    }

    return files;
  }
}
