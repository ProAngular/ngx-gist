import { Component } from '@angular/core';

/** Names the owner, and says that Angular is a project of somebody else. */
@Component({
  selector: 'ngx-footer',
  styleUrl: './footer.component.scss',
  templateUrl: './footer.component.html',
})
export class FooterComponent {
  protected readonly currentYear: number = new Date().getFullYear();
}
