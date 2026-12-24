import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

import {
  BodyComponent,
  FooterComponent,
  HeaderComponent,
} from 'src/app/layout';

import { ExampleComponent } from 'src/app/example/example.component';

/** The demo application, which shows every way to use the library. */
@Component({
  selector: 'ngx-root',
  imports: [
    BodyComponent,
    ExampleComponent,
    FooterComponent,
    HeaderComponent,
    RouterOutlet,
  ],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss',
})
export class AppComponent {}
