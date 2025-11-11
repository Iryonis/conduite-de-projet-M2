import { Routes } from '@angular/router';
import { HomeComponent } from './pages/home/home.component';
import { LoginComponent } from './pages/login/login.component';
import { RegisterComponent } from './pages/register/register.component';
import { DashboardComponent } from './pages/dashboard/dashboard.component';
import { CreateProjectComponent } from './pages/create-project/createproject.component';
import { NotFoundComponent } from './pages/not-found/not-found.component';
import { authGuard } from './guards/auth.guard';
import { guestGuard } from './guards/guest.guard'; // facultatif mais utile
import { HomeRedirectGuard } from './guards/home_redirect.guard';

export const routes: Routes = [
  { path: '', component: HomeComponent, canActivate: [HomeRedirectGuard] },

  //  Pages publiques
  { path: 'login', component: LoginComponent, canActivate: [guestGuard] },
  { path: 'register', component: RegisterComponent, canActivate: [guestGuard] },

  //  Page protégée
  { path: 'dashboard', component: DashboardComponent, canActivate: [authGuard] },
  { path: 'create-project', component: CreateProjectComponent, canActivate: [authGuard] },

  //  Page 404
  { path: '**', component: NotFoundComponent },
];
