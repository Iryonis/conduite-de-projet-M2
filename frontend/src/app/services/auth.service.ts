import { Injectable } from '@angular/core';
import { BehaviorSubject, firstValueFrom } from 'rxjs';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';

export interface User {
  _id?: string;
  id?: string;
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
    token?: string;
  };
  message?: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private storageUserKey = 'user';
  private storageTokenKey = 'token';
  private api = '/api';

  private _user$ = new BehaviorSubject<User | null>(this.readUser());
  user$ = this._user$.asObservable();

  private _token$ = new BehaviorSubject<string | null>(this.readToken());
  token$ = this._token$.asObservable();

  constructor(private _http: HttpClient) {}

  private readUser(): User | null {
    try {
      const raw = localStorage.getItem(this.storageUserKey);
      return raw ? (JSON.parse(raw) as User) : null;
    } catch {
      return null;
    }
  }

  private readToken(): string | null {
    try {
      return localStorage.getItem(this.storageTokenKey);
    } catch {
      return null;
    }
  }

  private setSession(user: User | null, token: string | null) {
    if (user && token) {
      localStorage.setItem(this.storageUserKey, JSON.stringify(user));
      localStorage.setItem(this.storageTokenKey, token);
      this._user$.next(user);
      this._token$.next(token);
    } else {
      localStorage.removeItem(this.storageUserKey);
      localStorage.removeItem(this.storageTokenKey);
      this._user$.next(null);
      this._token$.next(null);
    }
  }

  private extractError(err: unknown, fallback = 'Une erreur est survenue.'): string {
    const e = err as HttpErrorResponse;
    return (e?.error && (e.error.message || e.error.error)) || e?.message || fallback;
  }

  get currentUser(): User | null {
    return this._user$.value;
  }

  get token(): string | null {
    return this._token$.value;
  }

  async login(email: string, password: string): Promise<User> {
    try {
      const res = await firstValueFrom(
        this._http.post<LoginResponse>(`${this.api}/users/login`, { email, password }),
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

  async register(name: string, email: string, password: string): Promise<User> {
    try {
      const res = await firstValueFrom(
        this._http.post<RegisterResponse>(`${this.api}/users/register`, {
          name,
          email,
          password,
        }),
      );

      if (!res.success || !res.data?.user) {
        throw new Error(res.message || "Échec de l'inscription.");
      }

      if (res.data.token) {
        this.setSession(res.data.user, res.data.token);
      }

      return res.data.user;
    } catch (err) {
      if (err instanceof HttpErrorResponse) {
        throw err;
      }
      throw err;
    }
  }

  logout() {
    this.setSession(null, null);
  }
}
