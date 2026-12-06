import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
  {
    path: 'dashboard',
    loadComponent: () =>
      import('./features/dashboard/dashboard.component').then((m) => m.DashboardComponent),
    title: 'Dashboard | Grand Meridian Hotel',
  },
  {
    path: 'room-types',
    loadComponent: () =>
      import('./features/room-types/room-type-list.component').then((m) => m.RoomTypeListComponent),
    title: 'Room types | Grand Meridian Hotel',
  },
  {
    path: 'room-types/new',
    loadComponent: () =>
      import('./features/room-types/room-type-form.component').then((m) => m.RoomTypeFormComponent),
    title: 'New room type | Grand Meridian Hotel',
  },
  {
    path: 'room-types/:id',
    loadComponent: () =>
      import('./features/room-types/room-type-detail.component').then((m) => m.RoomTypeDetailComponent),
    title: 'Room type | Grand Meridian Hotel',
  },
  {
    path: 'room-types/:id/edit',
    loadComponent: () =>
      import('./features/room-types/room-type-form.component').then((m) => m.RoomTypeFormComponent),
    title: 'Edit room type | Grand Meridian Hotel',
  },
  {
    path: 'rooms',
    loadComponent: () =>
      import('./features/rooms/room-list.component').then((m) => m.RoomListComponent),
    title: 'Rooms | Grand Meridian Hotel',
  },
  {
    path: 'rooms/new',
    loadComponent: () =>
      import('./features/rooms/room-form.component').then((m) => m.RoomFormComponent),
    title: 'New room | Grand Meridian Hotel',
  },
  {
    path: 'rooms/:id',
    loadComponent: () =>
      import('./features/rooms/room-detail.component').then((m) => m.RoomDetailComponent),
    title: 'Room | Grand Meridian Hotel',
  },
  {
    path: 'rooms/:id/edit',
    loadComponent: () =>
      import('./features/rooms/room-form.component').then((m) => m.RoomFormComponent),
    title: 'Edit room | Grand Meridian Hotel',
  },
  {
    path: 'guests',
    loadComponent: () =>
      import('./features/guests/guest-list.component').then((m) => m.GuestListComponent),
    title: 'Guests | Grand Meridian Hotel',
  },
  {
    path: 'guests/new',
    loadComponent: () =>
      import('./features/guests/guest-form.component').then((m) => m.GuestFormComponent),
    title: 'Register guest | Grand Meridian Hotel',
  },
  {
    path: 'guests/:id',
    loadComponent: () =>
      import('./features/guests/guest-detail.component').then((m) => m.GuestDetailComponent),
    title: 'Guest | Grand Meridian Hotel',
  },
  {
    path: 'guests/:id/edit',
    loadComponent: () =>
      import('./features/guests/guest-form.component').then((m) => m.GuestFormComponent),
    title: 'Edit guest | Grand Meridian Hotel',
  },
  {
    path: 'reservations',
    loadComponent: () =>
      import('./features/reservations/reservation-list.component').then(
        (m) => m.ReservationListComponent,
      ),
    title: 'Reservations | Grand Meridian Hotel',
  },
  {
    path: 'reservations/new',
    loadComponent: () =>
      import('./features/reservations/reservation-form.component').then(
        (m) => m.ReservationFormComponent,
      ),
    title: 'New reservation | Grand Meridian Hotel',
  },
  {
    path: 'reservations/:id',
    loadComponent: () =>
      import('./features/reservations/reservation-detail.component').then(
        (m) => m.ReservationDetailComponent,
      ),
    title: 'Reservation | Grand Meridian Hotel',
  },
  {
    path: 'reservations/:id/edit',
    loadComponent: () =>
      import('./features/reservations/reservation-form.component').then(
        (m) => m.ReservationFormComponent,
      ),
    title: 'Modify reservation | Grand Meridian Hotel',
  },
  {
    path: 'housekeeping',
    loadComponent: () =>
      import('./features/housekeeping/housekeeping-board.component').then(
        (m) => m.HousekeepingBoardComponent,
      ),
    title: 'Housekeeping | Grand Meridian Hotel',
  },
  {
    path: 'housekeeping/room-status',
    loadComponent: () =>
      import('./features/housekeeping/room-status.component').then((m) => m.RoomStatusComponent),
    title: 'Room readiness | Grand Meridian Hotel',
  },
  { path: '**', redirectTo: 'dashboard' },
];
