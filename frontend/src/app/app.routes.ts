import { Routes } from '@angular/router';
import { HomeComponent } from './pages/home/home.component';
import { LoginComponent } from './pages/login/login.component';
import { RegisterComponent } from './pages/register/register.component';
import { DashboardComponent } from './pages/dashboard/dashboard.component';
import { ProjectFormComponent } from './pages/project-form/project-form.component';
import { NotFoundComponent } from './pages/not-found/not-found.component';
import { ProjectDashboardComponent } from './pages/project_dashboard/project_dashboard.component';
import { IssuesTasksListComponent } from './pages/issues-tasks-list/issues-tasks-list.component';
import { IssueFormComponent } from './pages/issue-form/issue-form.component';
import { IssueDetailComponent } from './pages/issue-detail/issue-detail.component';
import { TaskFormComponent } from './pages/task-form/task-form.component';
import { TaskDetailComponent } from './pages/task-detail/task-detail.component';
import { ReleaseListComponent } from './pages/release-list/release-list.component';
import { ReleaseFormComponent } from './pages/release-form/release-form.component';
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
    component: ProjectFormComponent,
    canActivate: [authGuard],
  },
  { path: 'project-parameter/new', component: ProjectFormComponent, canActivate: [authGuard] },
  { path: 'project/:id', component: ProjectDashboardComponent, canActivate: [authGuard] },

  // Routes pour les issues et tâches
  {
    path: 'project/:projectId/issues',
    component: IssuesTasksListComponent,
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
  {
    path: 'project/:projectId/tasks/new',
    component: TaskFormComponent,
    canActivate: [authGuard],
  },
  {
    path: 'project/:projectId/issues/:issueId/tasks/new',
    component: TaskFormComponent,
    canActivate: [authGuard],
  },
  {
    path: 'project/:projectId/issues/:issueId/tasks/:taskId',
    component: TaskDetailComponent,
    canActivate: [authGuard],
  },
  {
    path: 'project/:projectId/issues/:issueId/tasks/:taskId/edit',
    component: TaskFormComponent,
    canActivate: [authGuard],
  },

  // Routes pour les releases
  {
    path: 'project/:projectId/releases',
    component: ReleaseListComponent,
    canActivate: [authGuard],
  },
  {
    path: 'project/:projectId/releases/new',
    component: ReleaseFormComponent,
    canActivate: [authGuard],
  },
  {
    path: 'project/:projectId/releases/:releaseId/edit',
    component: ReleaseFormComponent,
    canActivate: [authGuard],
  },

  //  Page 404
  { path: '**', component: NotFoundComponent },
];
