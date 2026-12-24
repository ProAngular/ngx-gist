import { Component } from '@angular/core';
import { MatToolbarModule } from '@angular/material/toolbar';

/** Links to the website and to the repository. */
@Component({
  selector: 'ngx-header',
  imports: [MatToolbarModule],
  styleUrl: './header.component.scss',
  templateUrl: './header.component.html',
})
export class HeaderComponent {}
