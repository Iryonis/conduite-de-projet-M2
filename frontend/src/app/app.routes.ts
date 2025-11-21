import { Routes } from '@angular/router';
import { HomeComponent } from './pages/home/home.component';
import { LoginComponent } from './pages/login/login.component';
import { RegisterComponent } from './pages/register/register.component';
import { DashboardComponent } from './pages/dashboard/dashboard.component';
import { ProjectParameterComponent } from './pages/project-parameter/project_parameter.component';
import { NotFoundComponent } from './pages/not-found/not-found.component';
import { ProjectDashboardComponent } from './pages/project_dashboard/project_dashboard.component';
import { IssuesListComponent } from './pages/issues-list/issues-list.component';
import { IssueFormComponent } from './pages/issue-form/issue-form.component';
import { IssueDetailComponent } from './pages/issue-detail/issue-detail.component';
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
  {
    path: 'project-parameter/:id/edit',
    component: ProjectParameterComponent,
    canActivate: [authGuard],
  },
  { path: 'project-parameter/new', component: ProjectParameterComponent, canActivate: [authGuard] },
  { path: 'project/:id', component: ProjectDashboardComponent, canActivate: [authGuard] },

  // Routes pour les issues
  {
    path: 'project/:projectId/issues',
    component: IssuesListComponent,
    canActivate: [authGuard],
  },
  {
    path: 'project/:projectId/issues/new',
    component: IssueFormComponent,
    canActivate: [authGuard],
  },
  {
    path: 'project/:projectId/issues/:issueId',
    component: IssueDetailComponent,
    canActivate: [authGuard],
  },
  {
    path: 'project/:projectId/issues/:issueId/edit',
    component: IssueFormComponent,
    canActivate: [authGuard],
  },

  //  Page 404
  { path: '**', component: NotFoundComponent },
];
