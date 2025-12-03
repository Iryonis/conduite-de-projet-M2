import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { BehaviorSubject, Observable, throwError, lastValueFrom } from 'rxjs';
import { tap, catchError } from 'rxjs/operators';
import { UserService } from './user.service';

export interface Project {
  _id?: string;
  id?: string;
  name: string;
  status?: string;
  owner?: User;
  description?: string;
  members?: Member[];
  createdAt?: string;
  updatedAt?: string;
  test?: boolean;
  documentation?: Documentation;
  stats?: {
    tasksCount: number;
    closedTasksCount: number;
    issuesCount: number;
    closedIssuesCount: number;
  };
}

interface User {
  _id?: string;
  name?: string;
  email?: string;
}

interface Member {
  _id?: string;
  user?: User;
  joinedAt?: string;
}

export interface Documentation {
  user: string;
  admin: string;
  dev: string;
}

export interface ProjectsResponse {
  success: boolean;
  data?: Project[];
  message?: string;
  errors?: Array<{ field: string; message: string }>;
}

export interface ProjectResponse {
  success: boolean;
  data?: Project;
  message?: string;
  errors?: Array<{ field: string; message: string }>;
}

@Injectable({ providedIn: 'root' })
export class ProjectService {
  private http = inject(HttpClient);
  private userService = inject(UserService);
  private api = (import.meta as any).env?.VITE_API_URL ?? '/api';

  private projects$ = new BehaviorSubject<Project[]>([]);
  private loading$ = new BehaviorSubject<boolean>(false);

  getProjects(): Observable<Project[]> {
    return this.projects$.asObservable();
  }

  getLoading(): Observable<boolean> {
    return this.loading$.asObservable();
  }

  /**
   * Extracts a user-friendly error message from an unknown error object.
   * @param err - The error object to extract the message from
   * @param fallback - The fallback error message to use if no specific message is found
   * @returns The extracted error message
   */
  private extractError(err: unknown, fallback = 'Une erreur est survenue.'): string {
    const e = err as HttpErrorResponse;
    const errorData = e?.error;

    // Handle validation errors (array of errors)
    if (errorData?.errors && Array.isArray(errorData.errors)) {
      return errorData.errors.map((err: any) => `${errorData.message}: ${err.message}`).join(' | ');
    }

    // Handle single message
    if (errorData?.message) {
      return errorData.message;
    }

    // Fallback
    return e?.message || fallback;
  }

  /**
   * Fetch all projects for the current user.
   * @returns A promise that resolves to an array of Projects
   */
  async fetchUserProjects(): Promise<Project[]> {
    this.loading$.next(true);
    try {
      const res = await lastValueFrom(
        this.http.get<ProjectsResponse>(`${this.api}/projects`).pipe(
          tap((resp) => {
            if (resp.success && resp.data) {
              this.projects$.next(resp.data);
            }
          }),
          catchError((err) => throwError(() => err)),
        ),
      );

      return res?.data ?? [];
    } catch (err: any) {
      throw new Error(this.extractError(err, 'Erreur lors de la récupération des projets.'));
    } finally {
      this.loading$.next(false);
    }
  }

  /**
   * Get a project by its ID.
   * @param id - The id of the project to retrieve
   * @returns The Project
   */
  async getProjectById(id: string): Promise<Project> {
    try {
      const res = await lastValueFrom(this.http.get<ProjectResponse>(`${this.api}/projects/${id}`));

      if (res?.success && res.data) {
        return res.data;
      }
      throw new Error(res?.message ?? 'Projet non trouvé');
    } catch (err: any) {
      throw new Error(this.extractError(err, 'Erreur lors de la récupération du projet.'));
    }
  }

  /**
   * A function to create a new project and add members by their emails.
   * @param name - The name of the project
   * @param description - The description of the project (optional)
   * @param memberEmails - Array of member emails to add to the project
   * @returns - The created Project
   */
  async createProject(name: string, description: string, memberEmails: string[]): Promise<Project> {
    try {
      // 1. Create the project first
      const projectBody = { name, description };
      const projectRes = await lastValueFrom(
        this.http.post<ProjectResponse>(`${this.api}/projects`, projectBody),
      );

      if (!projectRes?.success || !projectRes.data) {
        throw new Error(projectRes?.message ?? 'Erreur création projet');
      }

      const createdProject = projectRes.data;
      const projectId = createdProject._id || createdProject.id;

      // 2. Convert emails to user IDs and add members
      if (memberEmails.length > 0 && projectId) {
        // Fetch all users to map email -> ID
        const allUsers = await this.userService.getAllUsers();
        const emailToIdMap = new Map(allUsers.map((user) => [user.email, user._id || user.id]));

        for (const email of memberEmails) {
          const userId = emailToIdMap.get(email);
          if (!userId) {
            console.warn(`User with email ${email} not found`);
            continue;
          }

          try {
            await lastValueFrom(
              this.http.post(`${this.api}/projects/${projectId}/members`, {
                userId: userId,
              }),
            );
          } catch (memberErr: any) {
            console.warn(`Error adding member ${email}:`, memberErr);
          }
        }
      }

      // 3. Update the local list of projects
      const current = this.projects$.value;
      this.projects$.next([...current, createdProject]);

      return createdProject;
    } catch (err: any) {
      throw new Error(this.extractError(err, 'Erreur lors de la création du projet.'));
    }
  }

  /**
   * Updates a project with the given partial data.
   * @param id The ID of the project to update
   * @param updates The partial project data to update
   * @returns The updated Project
   */
  async updateProject(id: string, updates: Partial<Project>): Promise<Project> {
    try {
      const res = await lastValueFrom(
        this.http.put<ProjectResponse>(`${this.api}/projects/${id}`, updates),
      );

      if (res?.success && res.data) {
        const current = this.projects$.value;
        this.projects$.next(current.map((p) => (p._id === id || p.id === id ? res.data! : p)));
        return res.data;
      }
      throw new Error(res?.message ?? 'Erreur mise à jour projet');
    } catch (err: any) {
      throw new Error(this.extractError(err, 'Erreur lors de la mise à jour du projet.'));
    }
  }

  /**
   * Deletes a project by its ID.
   * @param id - The ID of the project to delete
   */
  async deleteProject(id: string): Promise<void> {
    try {
      await lastValueFrom(this.http.delete(`${this.api}/projects/${id}`));
      const current = this.projects$.value;
      this.projects$.next(current.filter((p) => p._id !== id && p.id !== id));
    } catch (err: any) {
      throw new Error(this.extractError(err, 'Erreur lors de la suppression du projet.'));
    }
  }

  /**
   * Add a member to a project.
   * @param projectId - The ID of the project
   * @param userId - The ID of the user to add as member
   */
  async addMember(projectId: string, userId: string): Promise<void> {
    try {
      await lastValueFrom(
        this.http.post(`${this.api}/projects/${projectId}/members`, {
          userId: userId,
        }),
      );
    } catch (err: any) {
      throw new Error(this.extractError(err, "Erreur lors de l'ajout du membre."));
    }
  }

  /**
   * Remove a member from a project.
   * @param projectId - The ID of the project
   * @param userId - The ID of the user to remove as member
   */
  async removeMember(projectId: string, userId: string): Promise<void> {
    try {
      await lastValueFrom(this.http.delete(`${this.api}/projects/${projectId}/members/${userId}`));
    } catch (err: any) {
      throw new Error(this.extractError(err, 'Erreur lors de la suppression du membre.'));
    }
  }

  /**
   * Update the documentation links for a project.
   * @param projectId - The ID of the project
   * @param data - The documentation data to update
   * @returns void
   */
  async updateDocumentation(projectId: string, data: Documentation): Promise<void> {
    try {
      const res = await lastValueFrom(
        this.http.patch<ProjectResponse>(`${this.api}/projects/${projectId}/documentation`, {
          documentation: data,
        }),
      );

      if (!res?.success) {
        throw new Error(res?.message ?? 'Erreur lors de la mise à jour de la documentation.');
      }
    } catch (err: any) {
      throw new Error(this.extractError(err, 'Erreur lors de la mise à jour de la documentation.'));
    }
  }

  /**
   * Clears the local list of projects.
   */
  clearProjects(): void {
    this.projects$.next([]);
  }
}
