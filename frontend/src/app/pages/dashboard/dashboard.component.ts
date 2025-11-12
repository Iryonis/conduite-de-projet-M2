import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { CommonModule } from '@angular/common';

@Component({
  standalone: true,
  selector: 'app-dashboard',
  imports: [CommonModule, RouterLink],
  template: `
    <div class="min-h-screen bg-gray-50">
      <main class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div class="mb-6 sm:mb-8">
          <div class="flex items-center gap-3 mb-4">
            <svg
              class="w-7 h-7 sm:w-8 sm:h-8 text-blue-600"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <rect x="3" y="3" width="7" height="7" />
              <rect x="14" y="3" width="7" height="7" />
              <rect x="14" y="14" width="7" height="7" />
              <rect x="3" y="14" width="7" height="7" />
            </svg>
            <h1 class="text-3xl sm:text-4xl font-bold text-gray-900">Dashboard</h1>
          </div>

          <div class="card w-full">
            <div class="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div class="min-w-0">
                <h2 class="text-xl sm:text-2xl font-semibold text-gray-900 mb-2 break-words">
                  Bonjour, {{ auth.currentUser?.name || 'Utilisateur' }}
                </h2>
                <div class="flex items-start sm:items-center gap-2 text-gray-600">
                  <svg
                    class="w-4 h-4 mt-0.5 sm:mt-0"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  >
                    <rect x="2" y="4" width="20" height="16" rx="2" />
                    <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                  </svg>
                  <p class="text-sm break-words">
                    Email :
                    <span class="break-all">{{ auth.currentUser?.email || 'non défini' }}</span>
                  </p>
                </div>
              </div>

              <div class="sm:shrink-0">
                <button
                  (click)="handleLogout()"
                  class="btn btn-ghost w-full sm:w-auto flex items-center justify-center gap-2 cursor-pointer"
                  aria-label="Se déconnecter"
                >
                  <svg
                    class="w-4 h-4"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  >
                    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                    <polyline points="16 17 21 12 16 7" />
                    <line x1="21" y1="12" x2="9" y2="12" />
                  </svg>
                  <span>Déconnexion</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        @if (!auth) {
          <div class="mt-6 sm:mt-8 card">
            <h3 class="text-lg sm:text-xl font-semibold text-gray-900 mb-3 sm:mb-4">Vos projets</h3>
            <div class="flex justify-center items-center">
              <a
                routerLink="/create-project"
                class="btn btn-ghost justify-center border-2 border-gray-300 my-10 hover:border-gray-400 cursor-pointer active:scale-95"
              >
                Créer nouveau projet
              </a>
            </div>
          </div>
        } @else {
          <div class="mt-6 sm:mt-8 card">
            <h3 class="text-lg sm:text-xl font-semibold text-gray-900 mb-3 sm:mb-4">Vos projets</h3>
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 gap-3 sm:gap-4">
              <div
                role="button"
                class="min-h-50 border-2 border border-gray-300 rounded-lg p-6 flex flex-col justify-center items-center hover:border-gray-400 cursor-pointer"
              >
                <h4 class="text-lg underline self-start">Project name</h4>
                <h5 class="my-4 text-justify text-gray-700">
                  Lorem ipsum dolor sit amet, consectetur adipiscing elit. Vestibulum et nunc ac
                  ligula sollicitudin euismod ullamcorper id magna. Nulla non nibh id turpis
                  vehicula laoreet vitae at libero. Vestibulum justo ante, commodo in tincidunt vel,
                  malesuada eget tellus. Orci varius natoque penatibus et magnis dis parturient
                  montes, nascetur ridiculus mus. Maecenas volutpat vehicula augue ac commodo.
                  Aenean ipsum felis, placerat vel aliquam at, varius fermentum quam. Morbi
                  consectetur lectus in mi sollicitudin semper.
                </h5>
                <div class="flex gap-8">
                  <button
                    class="btn btn-ghost justify-center border-2 border-gray-300 hover:border-gray-400 cursor-pointer active:scale-95"
                  >
                    Modifier
                  </button>

                  <button
                    class="btn btn-ghost justify-center text-red-500 border-2 border-red-500 hover:bg-red-500 hover:text-white cursor-pointer active:scale-95"
                  >
                    Supprimer
                  </button>
                </div>
              </div>
            </div>
          </div>
        }

        <div class="mt-6 sm:mt-8 card">
          <h3 class="text-lg sm:text-xl font-semibold text-gray-900 mb-3 sm:mb-4">
            Actions rapides
          </h3>
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
            <button class="btn btn-primary justify-center">Nouvelle action</button>
            <button
              class="btn btn-ghost justify-center border-2 border-gray-300 hover:border-gray-400"
            >
              Voir l'historique
            </button>
            <button
              class="btn btn-ghost justify-center border-2 border-gray-300 hover:border-gray-400"
            >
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
