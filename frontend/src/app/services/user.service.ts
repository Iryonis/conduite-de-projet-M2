import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, firstValueFrom } from 'rxjs';
import { User } from './auth.service';

export interface UsersResponse {
  success: boolean;
  data?: User[];
  message?: string;
}

export interface UserResponse {
  success: boolean;
  data?: User;
  message?: string;
}

@Injectable({ providedIn: 'root' })
export class UserService {
  private http = inject(HttpClient);
  private api = '/api';

  private users$ = new BehaviorSubject<User[]>([]);
  private loading$ = new BehaviorSubject<boolean>(false);

  /**
   * Get the list of cached users.
   * @returns The list of cached users as an Observable
   */
  getUsers(): Observable<User[]> {
    return this.users$.asObservable();
  }

  /**
   * Get the loading state.
   * @returns The loading state as an Observable
   */
  getLoading(): Observable<boolean> {
    return this.loading$.asObservable();
  }

  /**
   * Get all users from the backend.
   * @returns The list of all users
   */
  async getAllUsers(): Promise<User[]> {
    this.loading$.next(true);
    try {
      const res = await firstValueFrom(this.http.get<UsersResponse>(`${this.api}/users`));

      if (res.success && res.data) {
        this.users$.next(res.data);
        return res.data;
      }

      throw new Error(res.message || 'Error fetching users.');
    } catch (err: any) {
      let message = 'Error fetching users.';
      if (err?.error?.message) message = err.error.message;
      else if (err?.message) message = err.message;
      throw new Error(message);
    } finally {
      this.loading$.next(false);
    }
  }

  /**
   * Get a user by its ID.
   * @param id - The ID of the user to retrieve
   * @returns The User
   */
  async getUserById(id: string): Promise<User> {
    try {
      const res = await firstValueFrom(this.http.get<UserResponse>(`${this.api}/users/${id}`));

      if (res.success && res.data) {
        return res.data;
      }

      throw new Error(res.message || 'Utilisateur non trouvé.');
    } catch (err: any) {
      let message = "Erreur lors de la récupération de l'utilisateur.";
      if (err?.error?.message) message = err.error.message;
      else if (err?.message) message = err.message;
      throw new Error(message);
    }
  }

  /**
   * Clear the cached users.
   */
  clearUsers(): void {
    this.users$.next([]);
  }
}
