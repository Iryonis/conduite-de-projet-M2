import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { lastValueFrom } from 'rxjs';

export interface Task {
  _id?: string;
  id?: string;
  title: string;
  description?: string;
  status: 'todo' | 'in_progress' | 'done';
  priority: 'low' | 'medium' | 'high' | 'critical';
  dueDate?: string;
  issue: Issue | string;
  project: Project | string;
  assignedTo?: User;
  createdBy?: User;
  createdAt?: string;
  updatedAt?: string;
}

interface Issue {
  _id?: string;
  title?: string;
  status?: string;
  priority?: string;
  project?: string;
  issueNumber?: number;
}

interface Project {
  _id?: string;
  name?: string;
}

interface User {
  _id?: string;
  name?: string;
  email?: string;
}

export interface TasksResponse {
  success: boolean;
  data?: Task[];
  total?: number;
  message?: string;
  errors?: Array<{ field: string; message: string }>;
}

export interface TaskResponse {
  success: boolean;
  data?: Task;
  message?: string;
  errors?: Array<{ field: string; message: string }>;
}

export interface TaskFilters {
  status?: string;
  assignedTo?: string;
  priority?: string;
  createdBy?: string;
  sortBy?: string;
  order?: string;
}

export interface IssuesResponse {
  success: boolean;
  data?: Issue[];
  message?: string;
}

@Injectable({ providedIn: 'root' })
export class TaskService {
  private http = inject(HttpClient);
  private api = (import.meta as any).env?.VITE_API_URL ?? '/api';

  /**
   * Get all issues for a project (for task creation).
   * @param projectId - The ID of the project to get issues for
   * @returns An array of Issues
   */
  async getIssuesByProject(projectId: string): Promise<Issue[]> {
    try {
      const res = await lastValueFrom(
        this.http.get<IssuesResponse>(`${this.api}/projects/${projectId}/issues`),
      );

      if (res?.success && res.data) {
        return res.data;
      }
      throw new Error(res?.message ?? 'Erreur lors de la récupération des issues');
    } catch (err: any) {
      throw new Error(this.extractError(err, 'Erreur lors de la récupération des issues.'));
    }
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

    if (errorData?.errors && Array.isArray(errorData.errors)) {
      return errorData.errors.map((err: any) => `${errorData.message}: ${err.message}`).join(' | ');
    }

    if (errorData?.message) {
      return errorData.message;
    }

    return e?.message || fallback;
  }

  /**
   * Get all tasks for an issue with optional filters.
   * @param issueId - The ID of the issue to get tasks for
   * @param filters - Optional filters to apply
   * @returns An array of Tasks
   */
  async getTasksByIssue(issueId: string, filters?: TaskFilters): Promise<Task[]> {
    try {
      let url = `${this.api}/issues/${issueId}/tasks`;

      if (filters) {
        const params = new URLSearchParams();
        if (filters.status) params.append('status', filters.status);
        if (filters.assignedTo) params.append('assignedTo', filters.assignedTo);
        if (filters.priority) params.append('priority', filters.priority);
        if (filters.createdBy) params.append('createdBy', filters.createdBy);
        if (filters.sortBy) params.append('sortBy', filters.sortBy);
        if (filters.order) params.append('order', filters.order);

        const queryString = params.toString();
        if (queryString) {
          url += `?${queryString}`;
        }
      }

      const res = await lastValueFrom(this.http.get<TasksResponse>(url));

      if (res?.success && res.data) {
        return res.data;
      }
      throw new Error(res?.message ?? 'Erreur lors de la récupération des tâches');
    } catch (err: any) {
      throw new Error(this.extractError(err, 'Erreur lors de la récupération des tâches.'));
    }
  }

  /**
   * Get a task by its ID.
   * @param taskId - The ID of the task to retrieve
   * @returns The Task
   */
  async getTaskById(taskId: string): Promise<Task> {
    try {
      const res = await lastValueFrom(this.http.get<TaskResponse>(`${this.api}/tasks/${taskId}`));

      if (res?.success && res.data) {
        return res.data;
      }
      throw new Error(res?.message ?? 'Tâche non trouvée');
    } catch (err: any) {
      throw new Error(this.extractError(err, 'Erreur lors de la récupération de la tâche.'));
    }
  }

  /**
   * Create a new task for an issue.
   * @param issueId - The ID of the issue to create the task for
   * @param data - The task data
   * @returns The created Task
   */
  async createTask(
    issueId: string,
    data: {
      title: string;
      description?: string;
      status?: string;
      priority?: string;
      assignedTo?: string;
      dueDate?: string;
    },
  ): Promise<Task> {
    try {
      const res = await lastValueFrom(
        this.http.post<TaskResponse>(`${this.api}/issues/${issueId}/tasks`, data),
      );

      if (res?.success && res.data) {
        return res.data;
      }
      throw new Error(res?.message ?? 'Erreur lors de la création de la tâche');
    } catch (err: any) {
      throw new Error(this.extractError(err, 'Erreur lors de la création de la tâche.'));
    }
  }

  /**
   * Update an existing task.
   * @param taskId - The ID of the task to update
   * @param data - The task data to update
   * @returns The updated Task
   */
  async updateTask(
    taskId: string,
    data: {
      title?: string;
      description?: string;
      status?: string;
      priority?: string;
      assignedTo?: string;
      dueDate?: string;
    },
  ): Promise<Task> {
    try {
      const res = await lastValueFrom(
        this.http.put<TaskResponse>(`${this.api}/tasks/${taskId}`, data),
      );

      if (res?.success && res.data) {
        return res.data;
      }
      throw new Error(res?.message ?? 'Erreur lors de la mise à jour de la tâche');
    } catch (err: any) {
      throw new Error(this.extractError(err, 'Erreur lors de la mise à jour de la tâche.'));
    }
  }

  /**
   * Delete an existing task.
   * @param taskId - The ID of the task to delete
   * @returns void
   */
  async deleteTask(taskId: string): Promise<void> {
    try {
      const res = await lastValueFrom(
        this.http.delete<TaskResponse>(`${this.api}/tasks/${taskId}`),
      );

      if (!res?.success) {
        throw new Error(res?.message ?? 'Erreur lors de la suppression de la tâche');
      }
    } catch (err: any) {
      throw new Error(this.extractError(err, 'Erreur lors de la suppression de la tâche.'));
    }
  }

  /**
   * Close a task.
   * @param taskId - The ID of the task to close
   * @returns The closed Task
   */
  async closeTask(taskId: string): Promise<Task> {
    try {
      const res = await lastValueFrom(
        this.http.patch<TaskResponse>(`${this.api}/tasks/${taskId}/close`, {}),
      );

      if (res?.success && res.data) {
        return res.data;
      }
      throw new Error(res?.message ?? 'Erreur lors de la fermeture de la tâche');
    } catch (err: any) {
      throw new Error(this.extractError(err, 'Erreur lors de la fermeture de la tâche.'));
    }
  }

  /**
   * Reopen a closed task.
   * @param taskId - The ID of the task to reopen
   * @returns The reopened Task
   */
  async reopenTask(taskId: string): Promise<Task> {
    try {
      const res = await lastValueFrom(
        this.http.patch<TaskResponse>(`${this.api}/tasks/${taskId}/reopen`, {}),
      );

      if (res?.success && res.data) {
        return res.data;
      }
      throw new Error(res?.message ?? "Erreur lors de la réouverture de l'issue");
    } catch (err: any) {
      throw new Error(this.extractError(err, "Erreur lors de la réouverture de l'issue."));
    }
  }
}
