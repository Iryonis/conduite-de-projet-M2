import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { CommonModule } from '@angular/common';

@Component({
  standalone: true,
  selector: 'app-dashboard',
  imports: [CommonModule],
  template: `
    <div class="min-h-screen bg-gray-50">
      <main class="max-w-7xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
        <div class="mb-8">
          <div class="flex items-center gap-3 mb-4">
            <svg class="w-8 h-8 text-blue-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <rect x="3" y="3" width="7" height="7"/>
              <rect x="14" y="3" width="7" height="7"/>
              <rect x="14" y="14" width="7" height="7"/>
              <rect x="3" y="14" width="7" height="7"/>
            </svg>
            <h1 class="text-4xl font-bold text-gray-900">Dashboard</h1>
          </div>
          
          <div class="card max-w-2xl">
            <div class="flex items-start justify-between">
              <div>
                <h2 class="text-2xl font-semibold text-gray-900 mb-2">
                  Bonjour, {{ auth.currentUser?.name || 'Utilisateur' }}
                </h2>
                <div class="flex items-center gap-2 text-gray-600">
                  <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <rect x="2" y="4" width="20" height="16" rx="2"/>
                    <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>
                  </svg>
                  <p class="text-sm">Email : {{ auth.currentUser?.email || 'non défini' }}</p>
                </div>
              </div>
              <button
                (click)="handleLogout()"
                class="btn btn-ghost flex items-center gap-2"
                aria-label="Se déconnecter"
              >
                <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
                  <polyline points="16 17 21 12 16 7"/>
                  <line x1="21" y1="12" x2="9" y2="12"/>
                </svg>
                <span>Déconnexion</span>
              </button>
            </div>
          </div>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div class="card">
            <div class="flex items-center justify-between mb-4">
              <h3 class="text-xl font-semibold text-gray-900">Statistiques</h3>
              <div class="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                <svg class="w-6 h-6 text-blue-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <rect x="3" y="3" width="7" height="7"/>
                  <rect x="14" y="3" width="7" height="7"/>
                  <rect x="14" y="14" width="7" height="7"/>
                  <rect x="3" y="14" width="7" height="7"/>
                </svg>
              </div>
            </div>
            <p class="text-gray-600 text-sm leading-relaxed">
              Cette section affichera vos statistiques principales et indicateurs clés de performance une fois configurés.
            </p>
            <div class="mt-4 pt-4 border-t border-gray-200">
              <div class="flex items-center justify-between text-sm">
                <span class="text-gray-500">Dernière mise à jour</span>
                <span class="text-gray-900 font-medium">Aujourd'hui</span>
              </div>
            </div>
          </div>

          <div class="card">
            <div class="flex items-center justify-between mb-4">
              <h3 class="text-xl font-semibold text-gray-900">Activité récente</h3>
              <div class="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                <svg class="w-6 h-6 text-blue-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <rect x="2" y="4" width="20" height="16" rx="2"/>
                  <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>
                </svg>
              </div>
            </div>
            <p class="text-gray-600 text-sm leading-relaxed">
              Retrouvez ici l'historique de vos dernières actions et interactions avec la plateforme.
            </p>
            <div class="mt-4 pt-4 border-t border-gray-200">
              <div class="flex items-center justify-between text-sm">
                <span class="text-gray-500">Éléments</span>
                <span class="text-gray-900 font-medium">0</span>
              </div>
            </div>
          </div>
        </div>

        <div class="mt-8 card">
          <h3 class="text-xl font-semibold text-gray-900 mb-4">Actions rapides</h3>
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <button class="btn btn-primary justify-center">
              Nouvelle action
            </button>
            <button class="btn btn-ghost justify-center border-2 border-gray-300 hover:border-gray-400">
              Voir l'historique
            </button>
            <button class="btn btn-ghost justify-center border-2 border-gray-300 hover:border-gray-400">
              Paramètres
            </button>
          </div>
        </div>
      </main>
    </div>
  `,
})
export class DashboardComponent {
  auth = inject(AuthService);
  private router = inject(Router);

  handleLogout() {
    this.auth.logout();
    this.router.navigate(['/login']);
  }
}