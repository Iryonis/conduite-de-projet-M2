import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

export interface User { name: string; email: string; }

@Injectable({ providedIn: 'root' })
export class AuthService {
  private storageKey = 'user';
  private _user$ = new BehaviorSubject<User | null>(this.readUser());
  user$ = this._user$.asObservable();

  private readUser(): User | null {
    try { const raw = localStorage.getItem(this.storageKey); return raw ? JSON.parse(raw) as User : null; }
    catch { return null; }
  }
  get currentUser(): User | null { return this._user$.value; }

  login(email: string, password: string): Promise<User> {
    return new Promise(resolve => {
      setTimeout(() => {
        const user = { name: email.split('@')[0], email };
        localStorage.setItem(this.storageKey, JSON.stringify(user));
        this._user$.next(user);
        resolve(user);
      }, 600);
    });
  }
  register(name: string, email: string, password: string): Promise<User> {
    return new Promise(resolve => {
      setTimeout(() => {
        const user = { name, email };
        localStorage.setItem(this.storageKey, JSON.stringify(user));
        this._user$.next(user);
        resolve(user);
      }, 600);
    });
  }
  logout() { localStorage.removeItem(this.storageKey); this._user$.next(null); }
}
