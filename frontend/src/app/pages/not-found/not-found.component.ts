import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';

@Component({
  standalone: true,
  selector: 'app-not-found',
  imports: [RouterLink, LucideAngularModule],
  template: `
    <div class="min-h-screen flex items-center justify-center px-4 bg-gray-50">
      <div class="text-center max-w-md">
        <div class="flex justify-center mb-6">
          <lucide-icon 
            name="alert-circle"
            size="96"
            class="text-blue-600"
          ></lucide-icon>
        </div>

        <h1 class="text-6xl font-bold text-gray-900 mb-4">404</h1>

        <h2 class="text-2xl font-semibold text-gray-800 mb-4">
          Page non trouvée
        </h2>

        <p class="text-gray-600 mb-8 leading-relaxed">
          Désolé, la page que vous recherchez n'existe pas ou a été déplacée.
        </p>

        <a
          routerLink="/"
          class="btn btn-primary inline-flex items-center gap-2"
          aria-label="Retourner à la page d'accueil"
        >
          <lucide-icon name="home" size="18"></lucide-icon>
          <span>Retour à l'accueil</span>
        </a>
      </div>
    </div>
  `,
})
export class NotFoundComponent {}
