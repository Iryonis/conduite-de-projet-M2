import { Injectable } from '@angular/core';
import { BehaviorSubject, firstValueFrom } from 'rxjs';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';

export interface User {
  name: string;
  email: string;
}

interface LoginResponse {
  success: boolean;
  data?: {
    user: User;
    token: string;
  };
  message?: string;
}

interface RegisterResponse {
  success: boolean;
  data?: {
    user: User;
    token?: string; // optionnel selon ton backend
  };
  message?: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private storageUserKey = 'user';
  private storageTokenKey = 'token';
  private api = '/api'; // ou 'http://localhost:5000/api' si pas de proxy.conf.json

  private _user$ = new BehaviorSubject<User | null>(this.readUser());
  user$ = this._user$.asObservable();

  constructor(private http: HttpClient) {}

  /** Lecture locale sécurisée */
  private readUser(): User | null {
    try {
      const raw = localStorage.getItem(this.storageUserKey);
      return raw ? (JSON.parse(raw) as User) : null;
    } catch {
      return null;
    }
  }

  /** Écrit / efface la session */
  private setSession(user: User | null, token: string | null) {
    try {
      if (user && token) {
        localStorage.setItem(this.storageUserKey, JSON.stringify(user));
        localStorage.setItem(this.storageTokenKey, token);
      } else {
        localStorage.removeItem(this.storageUserKey);
        localStorage.removeItem(this.storageTokenKey);
      }
    } finally {
      this._user$.next(user);
    }
  }

  /** Récupère le message d'erreur lisible */
  private extractError(err: unknown, fallback = 'Une erreur est survenue.'): string {
    const e = err as HttpErrorResponse;
    return (e?.error && (e.error.message || e.error.error)) || e?.message || fallback;
  }

  /** Utilisateur courant (synchrone) */
  get currentUser(): User | null {
    return this._user$.value;
  }

  /** JWT pour l'interceptor */
  get token(): string | null {
    try {
      return localStorage.getItem(this.storageTokenKey);
    } catch {
      return null;
    }
  }

  /** LOGIN — via backend */
  async login(email: string, password: string): Promise<User> {
    try {
      const res = await firstValueFrom(
        this.http.post<LoginResponse>(`${this.api}/users/login`, { email, password }),
      );

      if (res.success && res.data?.token && res.data?.user) {
        this.setSession(res.data.user, res.data.token);
        return res.data.user;
      }

      throw new Error(res.message || 'Échec de la connexion.');
    } catch (err) {
      throw new Error(this.extractError(err, 'Échec de la connexion.'));
    }
  }

  /** REGISTER — ne tente PAS de login si pas de token */
  async register(name: string, email: string, password: string): Promise<User> {
    try {
      const res = await firstValueFrom(
        this.http.post<RegisterResponse>(`${this.api}/users/register`, {
          name,
          email,
          password,
        }),
      );

      if (!res.success || !res.data?.user) {
        throw new Error(res.message || "Échec de l'inscription.");
      }

      // Si le backend renvoie déjà un token -> connecter directement
      if (res.data.token) {
        this.setSession(res.data.user, res.data.token);
        return res.data.user;
      }

      // Sinon, ne pas tenter de login (évite l'erreur 401)
      return res.data.user;
    } catch (err) {
      if (err instanceof HttpErrorResponse) {
        throw err;
      }
      // fallback si autre type d'erreur
      throw err;
    }
  }

  /** Déconnexion complète */
  logout() {
    this.setSession(null, null);
  }
}
