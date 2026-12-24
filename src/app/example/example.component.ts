import { Component } from '@angular/core';

import { NgxGist, NgxGistComponent } from 'src/app/public/public';

/** One example for each way to use the library. */
@Component({
  selector: 'ngx-example',
  templateUrl: './example.component.html',
  imports: [NgxGistComponent],
  styleUrl: './example.component.scss',
})
export class ExampleComponent {
  protected readonly localGistObject: NgxGist = NgxGist.create({
    // Required
    files: [
      {
        content: getTimeSnippet,
        filename: 'get-time.ts',
      },
      {
        content: printHelloWorldSnippet,
        filename: 'print-hello-world.js',
      },
    ],
    // Optional
    created_at: undefined,
    languageOverride: undefined,
  });
}

const getTimeSnippet: string = `
function getTime(): number {
  return new Date().getTime();
}
`.trimStart();

const printHelloWorldSnippet: string = `
function printHelloWorld() {
  console.log('Hello world!');
}
`.trimStart();
