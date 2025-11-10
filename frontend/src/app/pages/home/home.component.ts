import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-home',
  imports: [RouterLink],
  template: `
    <div class="min-h-screen flex items-center justify-center px-4 py-12 -translate-y-20">
      <div
        class="max-w-3xl w-full bg-white/80 backdrop-blur-md rounded-2xl shadow-lg border border-white/60 p-10"
      >
        <header class="text-center mb-8">
          <h1 class="text-4xl md:text-5xl font-extrabold text-blue-700">
            Bienvenue sur Issue Tracker
          </h1>
          <p class="mt-3 text-lg md:text-xl text-slate-600">
            L'application next-gen de gestion de projets pour les équipes agiles.
          </p>
        </header>

        <div class="flex flex-col md:flex-row gap-4 justify-center items-center">
          <a
            routerLink="/register"
            class="inline-flex items-center justify-center px-6 py-3 bg-blue-600 text-white rounded-md shadow hover:bg-blue-700 transition"
          >
            Créer un compte
          </a>
          <a
            routerLink="/login"
            class="inline-flex items-center justify-center px-6 py-3 border border-blue-600 text-blue-600 rounded-md hover:bg-blue-50 transition"
          >
            Se connecter
          </a>
        </div>
      </div>
    </div>
  `,
})
export class HomeComponent {}
