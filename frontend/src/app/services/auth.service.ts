import { Injectable } from '@angular/core';
import { BehaviorSubject, firstValueFrom } from 'rxjs';
import { HttpClient } from '@angular/common/http';

export interface User {
  name: string;
  email: string;
}

interface LoginResponse {
  success: boolean;
  data: {
    user: User;
    token: string;
  };
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private storageUserKey = 'user';
  private storageTokenKey = 'token';
  private _user$ = new BehaviorSubject<User | null>(this.readUser());
  user$ = this._user$.asObservable();

  constructor(private http: HttpClient) {}

  /** Récupère l'utilisateur stocké localement */
  private readUser(): User | null {
    try {
      const raw = localStorage.getItem(this.storageUserKey);
      return raw ? (JSON.parse(raw) as User) : null;
    } catch {
      return null;
    }
  }

  /** Récupère l'utilisateur courant (synchrone) */
  get currentUser(): User | null {
    return this._user$.value;
  }

  /** LOGIN — via API backend */
  async login(email: string, password: string): Promise<User> {
    const res = await firstValueFrom(
      this.http.post<LoginResponse>('/api/users/login', { email, password })
    );

    if (res.success && res.data?.token) {
      localStorage.setItem(this.storageTokenKey, res.data.token);
      localStorage.setItem(this.storageUserKey, JSON.stringify(res.data.user));
      this._user$.next(res.data.user);
      return res.data.user;
    }
    throw new Error('Échec de la connexion');
  }

  /** REGISTER — via API backend */
  async register(name: string, email: string, password: string): Promise<User> {
    const res = await firstValueFrom(
      this.http.post<LoginResponse>('/api/users/register', { name, email, password })
    );

    if (res.success && res.data?.token) {
      localStorage.setItem(this.storageTokenKey, res.data.token);
      localStorage.setItem(this.storageUserKey, JSON.stringify(res.data.user));
      this._user$.next(res.data.user);
      return res.data.user;
    }
    throw new Error('Échec de l’inscription');
  }

  /** Déconnexion complète */
  logout() {
    localStorage.removeItem(this.storageTokenKey);
    localStorage.removeItem(this.storageUserKey);
    this._user$.next(null);
  }

  /** Récupère le token JWT pour l’interceptor */
  get token(): string | null {
    return localStorage.getItem(this.storageTokenKey);
  }
}
