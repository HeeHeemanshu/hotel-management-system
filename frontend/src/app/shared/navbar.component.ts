import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { LoadingService } from '../core/services/loading.service';

@Component({
  selector: 'app-navbar',
  imports: [RouterLink, RouterLinkActive],
  template: `
    <nav class="app-nav">
      <div class="app-nav-inner">
        <a class="brand" routerLink="/dashboard">
          <span class="brand-mark">GM</span>
          <span>
            Grand Meridian
            <small>Front desk operations</small>
          </span>
        </a>
        <div class="nav-links">
          <a class="nav-link" routerLink="/dashboard" routerLinkActive="active">Dashboard</a>
          <a class="nav-link" routerLink="/reservations" routerLinkActive="active">Reservations</a>
          <a class="nav-link" routerLink="/guests" routerLinkActive="active">Guests</a>
          <a class="nav-link" routerLink="/rooms" routerLinkActive="active">Rooms</a>
          <a class="nav-link" routerLink="/room-types" routerLinkActive="active">Room types</a>
          <a class="nav-link" routerLink="/housekeeping" routerLinkActive="active">Housekeeping</a>
        </div>
      </div>
      @if (loading.isLoading()) {
        <div class="loading-bar"></div>
      }
    </nav>
  `,
})
export class NavbarComponent {
  protected readonly loading = inject(LoadingService);
}
