import { Component, inject } from '@angular/core';
import { RouterLink, Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { CommonModule, AsyncPipe } from '@angular/common';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [RouterLink, CommonModule, AsyncPipe],
  template: `
    <div class="flex items-center gap-4">
      <!-- Desktop Menu -->
      <div class="hidden md:flex items-center gap-4">
        <ng-container *ngIf="auth.user$ | async as user; else guest">
          <div class="flex items-center gap-2 text-gray-700">
            <svg
              class="w-5 h-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
              />
            </svg>
            <span class="text-sm">Bonjour, {{ user.name }}</span>
          </div>

          <button
            class="flex items-center gap-2 text-sm text-gray-700 hover:text-gray-900 transition-colors cursor-pointer"
            (click)="logout()"
          >
            <svg
              class="w-5 h-5 text-black"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
              />
            </svg>
            <span>Déconnexion</span>
          </button>
        </ng-container>

        <!--  Invité: on n'affiche que Connexion -->
        <ng-template #guest>
          <a
            class="flex items-center gap-2 text-gray-700 hover:text-gray-900 transition-colors"
            routerLink="/login"
          >
            <svg
              class="w-5 h-5"
              width="48"
              height="48"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#2563EB"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
              <polyline points="10 17 15 12 10 7" />
              <line x1="15" y1="12" x2="3" y2="12" />
            </svg>
            <span>Se connecter</span>
          </a>
          <a
            class="flex items-center gap-2 text-gray-700 hover:text-gray-900 transition-colors pl-20"
            routerLink="/register"
          >
            <svg
              class="w-5 h-5"
              width="48"
              height="48"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#2563EB"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
              <circle cx="8.5" cy="7" r="4" />
              <line x1="20" y1="8" x2="20" y2="14" />
              <line x1="23" y1="11" x2="17" y2="11" />
            </svg>
            <span>Créer un compte</span>
          </a>
        </ng-template>
      </div>

      <!-- Mobile Menu Button -->
      <button
        class="md:hidden flex items-center text-gray-700 hover:text-gray-900"
        (click)="isMenuOpen = !isMenuOpen"
      >
        <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path
            *ngIf="!isMenuOpen"
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            d="M4 6h16M4 12h16M4 18h16"
          />
          <path
            *ngIf="isMenuOpen"
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            d="M6 18L18 6M6 6l12 12"
          />
        </svg>
      </button>
    </div>

    <!-- Mobile Menu Dropdown -->
    <div
      *ngIf="isMenuOpen"
      class="md:hidden absolute top-full right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 py-2 z-50"
    >
      <ng-container *ngIf="auth.user$ | async as user; else guestMobile">
        <div class="px-4 py-2 border-b border-gray-200">
          <div class="flex items-center gap-2 text-gray-700">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
              />
            </svg>
            <span class="text-sm">Bonjour, {{ user.name }}</span>
          </div>
        </div>

        <button
          class="w-full flex items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors"
          (click)="logout(); isMenuOpen = false"
        >
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
            />
          </svg>
          <span>Déconnexion</span>
        </button>
      </ng-container>

      <!--  Invité (mobile): seulement Connexion -->
      <ng-template #guestMobile>
        <a
          class="flex items-center gap-2 px-4 py-2 text-gray-700 hover:bg-gray-100 transition-colors"
          routerLink="/login"
          (click)="isMenuOpen = false"
        >
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1"
            />
          </svg>
          <span>Connexion</span>
        </a>
      </ng-template>
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
        position: relative;
      }
    `,
  ],
})
export class NavbarComponent {
  auth = inject(AuthService);
  router = inject(Router);
  isMenuOpen = false;

  /**
   * Logs out the user and navigates to the login page
   */
  logout() {
    this.auth.logout();
    this.isMenuOpen = false;
    this.router.navigateByUrl('/login');
  }
}
