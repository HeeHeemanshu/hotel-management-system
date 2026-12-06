import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { NavbarComponent } from './shared/navbar.component';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, NavbarComponent],
  template: `
    <app-navbar />
    <main class="page-shell">
      <router-outlet />
    </main>
    <footer class="app-footer">
      <span>Grand Meridian Hotel &middot; Front desk &amp; housekeeping operations</span>
    </footer>
  `,
})
export class App {}
