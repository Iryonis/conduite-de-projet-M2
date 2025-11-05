import { Routes } from '@angular/router';
import { LoginComponent } from './pages/login/login.component';
import { RegisterComponent } from './pages/register/register.component';
import { DashboardComponent } from './pages/dashboard/dashboard.component';
import { NotFoundComponent } from './pages/not-found/not-found.component';
import { authGuard } from './guards/auth.guard';
import { guestGuard } from './guards/guest.guard'; // facultatif mais utile

export const routes: Routes = [
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },

  //  Pages publiques
  { path: 'login', component: LoginComponent, canActivate: [guestGuard] },
  { path: 'register', component: RegisterComponent, canActivate: [guestGuard] },

  //  Page protégée
  { path: 'dashboard', component: DashboardComponent, canActivate: [authGuard] },

  //  Page 404
  { path: '**', component: NotFoundComponent },
];
