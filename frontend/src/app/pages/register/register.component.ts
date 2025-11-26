import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule, NgForm } from '@angular/forms';
import { AuthService } from '../../services/auth.service';

@Component({
  standalone: true,
  selector: 'app-register',
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div class="min-h-max flex items-center justify-center px-4 py-12">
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
            <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
            <circle cx="8.5" cy="7" r="4" />
            <line x1="20" y1="8" x2="20" y2="14" />
            <line x1="23" y1="11" x2="17" y2="11" />
          </svg>
        </div>

        <h1 class="text-3xl font-bold text-gray-900 text-center mb-8">Créer un compte</h1>

        <form novalidate (ngSubmit)="submit(form)" #form="ngForm" class="space-y-6">
          <div>
            <label class="label" for="name">Nom complet</label>
            <input
              class="input"
              id="name"
              name="name"
              [(ngModel)]="name"
              required
              minlength="2"
              [disabled]="loading"
              autocomplete="name"
            />
          </div>

          <div>
            <label class="label" for="email">Adresse email</label>
            <input
              class="input"
              id="email"
              name="email"
              type="email"
              [(ngModel)]="email"
              required
              email
              [disabled]="loading"
              autocomplete="email"
            />
          </div>

          <div>
            <label class="label" for="password">Mot de passe</label>
            <input
              class="input"
              id="password"
              name="password"
              type="password"
              [(ngModel)]="password"
              required
              minlength="6"
              [disabled]="loading"
              autocomplete="new-password"
            />
            <p class="mt-1 text-xs text-gray-500">Minimum 6 caractères et un chiffre</p>
          </div>

          <div>
            <label class="label" for="confirm">Confirmer le mot de passe</label>
            <input
              class="input"
              id="confirm"
              name="confirm"
              type="password"
              [(ngModel)]="confirmPassword"
              required
              [disabled]="loading"
              autocomplete="new-password"
            />
          </div>
          @if (error) {
            <div class="p-3 bg-red-50 border border-red-200 rounded-lg" role="alert">
              <p class="text-sm text-red-800">{{ error }}</p>
            </div>
          }

          <button
            class="btn btn-primary w-full hover:cursor-pointer"
            type="submit"
            [disabled]="loading || form.invalid"
            [attr.aria-busy]="loading"
          >
            {{ loading ? 'Création en cours...' : "S'inscrire" }}
          </button>
        </form>

        <div class="mt-6 text-center">
          <p class="text-sm text-gray-600">
            Déjà un compte ?
            <a
              class="text-blue-600 hover:text-blue-700 font-medium focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 rounded"
              routerLink="/login"
              >Se connecter</a
            >
          </p>
        </div>
      </div>
    </div>
  `,
})
export class RegisterComponent {
  private auth = inject(AuthService);
  private router = inject(Router);

  name = '';
  email = '';
  password = '';
  confirmPassword = '';
  error = '';
  loading = false;

  /**
   * Submit the registration form.
   * @param form - The NgForm instance representing the registration form
   * @returns A Promise that resolves when the registration process is complete
   */
  async submit(form: NgForm) {
    if (this.loading) return;
    this.error = '';

    // validations simples côté client
    const name = this.name.trim();
    const email = this.email.trim().toLowerCase();
    if (!name || !email || !this.password || !this.confirmPassword) {
      this.error = 'Veuillez remplir tous les champs.';
      return;
    }
    if (this.password !== this.confirmPassword) {
      this.error = 'Les mots de passe ne correspondent pas.';
      return;
    }
    if (this.password.length < 6) {
      this.error = 'Le mot de passe doit contenir au moins 6 caractères.';
      return;
    }

    this.loading = true;
    form.control.disable();

    try {
      await this.auth.register(name, email, this.password);

      const hasToken = !!this.auth.token;

      if (hasToken) {
        // Register with token, redirect to home
        await this.router.navigateByUrl('/');
      } else {
        // Register without token, redirect to login
        await this.router.navigate(['/login'], { queryParams: { registered: 1 } });
      }
    } catch (e: any) {
      console.error('Register error:', e);
      let message = 'Échec de l’inscription.';

      // HttpErrorResponse (Angular) : contenu dans e.error
      const body = e?.error ?? e?.body ?? null;

      if (body) {
        if (typeof body === 'string') {
          message = body;
        } else if (Array.isArray(body?.errors)) {
          message = body.errors.map((er: any) => `${body.message}: ${er.message}`).join('; ');
        } else if (body?.message) {
          message = body.message;
        } else {
          try {
            message = JSON.stringify(body);
          } catch {
            message = String(body);
          }
        }
      } else if (e?.message) {
        message = e.message;
      } else {
        message = String(e);
      }

      this.error = message;
    } finally {
      this.loading = false;
      form.control.enable();
    }
  }
}
