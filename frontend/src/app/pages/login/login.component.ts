import { Component, ElementRef, ViewChild, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  standalone: true,
  selector: 'app-login',
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div class="min-h-max mt-20 flex items-center justify-center px-4 py-12">
      <div class="card w-full max-w-md">
        <div class="flex items-center justify-center mb-8">
          <svg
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
        </div>
        <h1 class="text-3xl font-bold text-gray-900 text-center mb-8">Se connecter</h1>

        <form (ngSubmit)="submit(form)" #form="ngForm" class="space-y-6" novalidate>
          <div>
            <label class="label" for="email">Adresse email</label>
            <input
              class="input"
              id="email"
              type="email"
              name="email"
              [(ngModel)]="email"
              [disabled]="loading"
              required
              email
              [attr.aria-required]="true"
              [attr.aria-invalid]="error ? 'true' : 'false'"
              autocomplete="email"
            />
          </div>

          <div>
            <label class="label" for="password">Mot de passe</label>
            <input
              #passwordInput
              class="input"
              id="password"
              type="password"
              name="password"
              [(ngModel)]="password"
              [disabled]="loading"
              required
              minlength="6"
              [attr.aria-required]="true"
              [attr.aria-invalid]="error ? 'true' : 'false'"
              autocomplete="current-password"
            />
          </div>
          @if (error) {
            <div
              class="p-3 bg-red-50 border border-red-200 rounded-lg"
              role="alert"
              aria-live="polite"
            >
              <p class="text-sm text-red-800">{{ error }}</p>
            </div>
          }

          <button
            class="btn btn-primary w-full hover:cursor-pointer"
            type="submit"
            [disabled]="loading || !form.valid"
            [attr.aria-busy]="loading"
          >
            {{ loading ? 'Connexion en cours...' : 'Se connecter' }}
          </button>
        </form>

        <div class="mt-6 text-center">
          <p class="text-sm text-gray-600">
            Pas encore de compte ?
            <a
              class="text-blue-600 hover:text-blue-700 font-medium focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 rounded"
              routerLink="/register"
              >Créer un compte</a
            >
          </p>
        </div>
      </div>
    </div>
  `,
})
export class LoginComponent {
  private auth = inject(AuthService);
  private router = inject(Router);
  @ViewChild('passwordInput') passwordEl!: ElementRef<HTMLInputElement>;

  email = '';
  password = '';
  error = '';
  loading = false;

  /**
   * Submit the login form.
   * @param form - The NgForm instance representing the login form
   * @returns A Promise that resolves when the login process is complete
   */
  async submit(form: any) {
    this.error = '';
    if (!form.valid || this.loading) return;

    this.loading = true;
    try {
      await this.auth.login(this.email, this.password);
      await new Promise((resolve) => setTimeout(resolve, 50));
      this.router.navigateByUrl('/');
    } catch (err: any) {
      // 401 = invalid credentials
      this.error =
        err?.status === 401
          ? 'Une erreur est survenue. Réessaie dans un instant.'
          : 'Adresse email ou mot de passe incorrect.';

      // reset + focus for quick retry
      this.password = '';
      queueMicrotask(() => this.passwordEl?.nativeElement.focus());
    } finally {
      this.loading = false;
    }
  }
}
