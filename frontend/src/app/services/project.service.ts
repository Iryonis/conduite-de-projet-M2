import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, throwError } from 'rxjs';
import { tap, catchError } from 'rxjs/operators';

export interface Project {
  _id?: string;
  id?: string;
  name: string;
  description?: string;
  members?: string[];
  createdAt?: string;
  updatedAt?: string;
}

export interface ProjectsResponse {
  success: boolean;
  data?: Project[];
  message?: string;
}

export interface ProjectResponse {
  success: boolean;
  data?: Project;
  message?: string;
}

@Injectable({ providedIn: 'root' })
export class ProjectService {
  private http = inject(HttpClient);
  private api = (import.meta as any).env?.VITE_API_URL ?? '/api';

  private projects$ = new BehaviorSubject<Project[]>([]);
  private loading$ = new BehaviorSubject<boolean>(false);

  getProjects(): Observable<Project[]> {
    return this.projects$.asObservable();
  }

  getLoading(): Observable<boolean> {
    return this.loading$.asObservable();
  }

  async fetchUserProjects(): Promise<Project[]> {
    this.loading$.next(true);
    try {
      const res = await this.http
        .get<ProjectsResponse>(`${this.api}/projects`)
        .pipe(
          tap((resp) => {
            if (resp.success && resp.data) {
              this.projects$.next(resp.data);
            }
          }),
          catchError((err) => throwError(() => err)),
        )
        .toPromise();

      return res?.data ?? [];
    } catch (err: any) {
      let message = 'Erreur lors de la récupération des projets.';
      if (err?.error?.message) message = err.error.message;
      throw new Error(message);
    } finally {
      this.loading$.next(false);
    }
  }

  async createProject(name: string, description: string, members: string[]): Promise<Project> {
    const body = { name, description, members };
    try {
      const res = await this.http.post<ProjectResponse>(`${this.api}/projects`, body).toPromise();

      if (res?.success && res.data) {
        const current = this.projects$.value;
        this.projects$.next([...current, res.data]);
        return res.data;
      }
      throw new Error(res?.message ?? 'Erreur création projet');
    } catch (err: any) {
      let message = 'Erreur lors de la création du projet.';
      if (err?.error?.message) message = err.error.message;
      else if (err?.message) message = err.message;
      throw new Error(message);
    }
  }

  async updateProject(id: string, updates: Partial<Project>): Promise<Project> {
    try {
      const res = await this.http
        .put<ProjectResponse>(`${this.api}/projects/${id}`, updates)
        .toPromise();

      if (res?.success && res.data) {
        const current = this.projects$.value;
        this.projects$.next(current.map((p) => (p._id === id || p.id === id ? res.data! : p)));
        return res.data;
      }
      throw new Error(res?.message ?? 'Erreur mise à jour projet');
    } catch (err: any) {
      let message = 'Erreur lors de la mise à jour du projet.';
      if (err?.error?.message) message = err.error.message;
      throw new Error(message);
    }
  }

  async deleteProject(id: string): Promise<void> {
    try {
      await this.http.delete(`${this.api}/projects/${id}`).toPromise();
      const current = this.projects$.value;
      this.projects$.next(current.filter((p) => p._id !== id && p.id !== id));
    } catch (err: any) {
      let message = 'Erreur lors de la suppression du projet.';
      if (err?.error?.message) message = err.error.message;
      throw new Error(message);
    }
  }

  clearProjects(): void {
    this.projects$.next([]);
  }
}
