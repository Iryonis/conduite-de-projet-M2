import { Component, inject, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { ProjectService, Project } from '../../services/project.service';
import { CommonModule } from '@angular/common';

@Component({
  standalone: true,
  selector: 'app-project-dashboard',
  imports: [CommonModule],
  template: `
    <div class="min-h-screen bg-gray-50">
      <main class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        @if (loading) {
          <div class="flex justify-center items-center h-64">
            <div class="text-lg text-gray-600">Chargement...</div>
          </div>
        } @else if (error) {
          <div class="p-4 bg-red-50 border border-red-200 rounded-lg">
            <p class="text-red-800">{{ error }}</p>
            <button (click)="goBack()" class="mt-2 btn btn-ghost text-sm">
              Retour au dashboard
            </button>
          </div>
        } @else if (project) {
          <!-- Header du projet -->
          <div class="mb-6 sm:mb-8">
            <div class="flex items-center gap-3 mb-4">
              <button
                (click)="goBack()"
                class="p-2 hover:bg-gray-100 rounded-lg transition-colors cursor-pointer"
              >
                <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M15 19l-7-7 7-7"
                  />
                </svg>
              </button>
              <h1 class="text-3xl sm:text-4xl font-bold text-gray-900">{{ project.name }}</h1>
              @if (isOwner) {
                <span class="px-2 py-1 bg-blue-100 text-blue-800 text-sm rounded-full"
                  >Propriétaire</span
                >
              } @else {
                <span class="px-2 py-1 bg-green-100 text-green-800 text-sm rounded-full"
                  >Membre</span
                >
              }
            </div>

            <div class="card">
              <h2 class="text-xl font-semibold text-gray-900 mb-2">Description</h2>
              <p class="text-gray-600">
                {{ project.description || 'Aucune description disponible.' }}
              </p>
            </div>
          </div>

          <!-- Statistiques du projet -->
          <div class="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <div class="card">
              <h3 class="text-lg font-semibold text-gray-900 mb-2">Membres</h3>
              <p class="text-3xl font-bold text-blue-600">{{ project.members?.length || 0 }}</p>
            </div>
            <div class="card">
              <h3 class="text-lg font-semibold text-gray-900 mb-2">Tâches</h3>
              <p class="text-3xl font-bold text-green-600">0</p>
            </div>
            <div class="card">
              <h3 class="text-lg font-semibold text-gray-900 mb-2">Progression</h3>
              <p class="text-3xl font-bold text-orange-600">0%</p>
            </div>
          </div>

          <!-- Actions du projet -->
          <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <div class="card">
              <h3 class="text-lg font-semibold text-gray-900 mb-4">Gestion des tâches</h3>
              <div class="space-y-2">
                <button class="btn btn-primary w-full">Nouvelle tâche</button>
                <button class="btn btn-ghost w-full">Voir toutes les tâches</button>
              </div>
            </div>

            <div class="card">
              <h3 class="text-lg font-semibold text-gray-900 mb-4">Paramètres</h3>
              <div class="space-y-2">
                @if (isOwner) {
                  <button class="btn btn-ghost w-full cursor-pointer" (click)="modifyProject()">
                    Modifier le projet
                  </button>
                  <button
                    (click)="deleteProject()"
                    class="btn btn-ghost w-full justify-center text-red-500 border-2 border-red-500 hover:bg-red-500 hover:text-white cursor-pointer active:scale-95"
                  >
                    Supprimer le projet
                  </button>
                } @else {
                  <button
                    (click)="leaveProject()"
                    class="btn btn-ghost w-full justify-center text-red-500 border-2 border-red-500 hover:bg-red-500 hover:text-white cursor-pointer active:scale-95"
                  >
                    Quitter le projet
                  </button>
                }
              </div>
            </div>
          </div>
        }
      </main>
    </div>
  `,
})
export class ProjectDashboardComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private auth = inject(AuthService);
  private projectService = inject(ProjectService);
  private projectId: string | null = null;

  project: Project | null = null;
  loading = true;
  error = '';

  get isOwner(): boolean {
    return this.project?.owner?._id === this.auth.currentUser?._id;
  }

  async ngOnInit() {
    this.projectId = this.route.snapshot.paramMap.get('id');
    if (!this.projectId) {
      this.error = 'ID de projet manquant';
      this.loading = false;
      return;
    }

    try {
      this.project = await this.projectService.getProjectById(this.projectId);
    } catch (err: any) {
      this.error = err.message || 'Erreur lors du chargement du projet';
    } finally {
      this.loading = false;
    }
  }

  goBack() {
    this.router.navigate(['/dashboard']);
  }

  modifyProject() {
    this.router.navigate(['/project-parameter', this.projectId, 'edit']);
  }

  deleteProject() {
    if (this.projectId) {
      this.projectService.deleteProject(this.projectId);
    }
    this.router.navigate(['/dashboard']);
  }

  leaveProject() {
    this.projectService.removeMember(this.projectId!, this.auth.currentUser?._id || '');
    this.router.navigate(['/dashboard']);
  }
}
