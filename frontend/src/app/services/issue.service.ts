import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { lastValueFrom } from 'rxjs';

export interface Issue {
  _id?: string;
  id?: string;
  title: string;
  description?: string;
  issueNumber: number;
  status: 'todo' | 'in_progress' | 'done';
  priority: 'low' | 'medium' | 'high' | 'critical';
  labels?: string[];
  project: string;
  assignedTo?: User;
  createdBy?: User;
  closedAt?: string;
  createdAt?: string;
  updatedAt?: string;
}

interface User {
  _id?: string;
  name?: string;
  email?: string;
}

export interface IssuesResponse {
  success: boolean;
  data?: Issue[];
  message?: string;
  errors?: Array<{ field: string; message: string }>;
}

export interface IssueResponse {
  success: boolean;
  data?: Issue;
  message?: string;
  errors?: Array<{ field: string; message: string }>;
}

export interface IssueFilters {
  status?: string;
  assignedTo?: string;
  priority?: string;
  createdBy?: string;
  labels?: string;
  sortBy?: string;
  order?: string;
}

@Injectable({ providedIn: 'root' })
export class IssueService {
  private http = inject(HttpClient);
  private api = (import.meta as any).env?.VITE_API_URL ?? '/api';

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
   * Get all issues for a project with optional filters.
   * @param projectId - The ID of the project
   * @param filters - Optional filters for the issues
   * @returns Array of Issues
   */
  async getIssuesByProject(projectId: string, filters?: IssueFilters): Promise<Issue[]> {
    try {
      let url = `${this.api}/projects/${projectId}/issues`;

      // Build query params from filters
      if (filters) {
        const params = new URLSearchParams();
        if (filters.status) params.append('status', filters.status);
        if (filters.assignedTo) params.append('assignedTo', filters.assignedTo);
        if (filters.priority) params.append('priority', filters.priority);
        if (filters.createdBy) params.append('createdBy', filters.createdBy);
        if (filters.labels) params.append('labels', filters.labels);
        if (filters.sortBy) params.append('sortBy', filters.sortBy);
        if (filters.order) params.append('order', filters.order);

        const queryString = params.toString();
        if (queryString) {
          url += `?${queryString}`;
        }
      }

      const res = await lastValueFrom(this.http.get<IssuesResponse>(url));

      if (res?.success && res.data) {
        return res.data;
      }
      throw new Error(res?.message ?? 'Erreur lors de la récupération des issues');
    } catch (err: any) {
      throw new Error(this.extractError(err, 'Erreur lors de la récupération des issues.'));
    }
  }

  /**
   * Get an issue by its ID.
   * @param id - The ID of the issue
   * @returns The Issue
   */
  async getIssueById(id: string): Promise<Issue> {
    try {
      const res = await lastValueFrom(this.http.get<IssueResponse>(`${this.api}/issues/${id}`));

      if (res?.success && res.data) {
        return res.data;
      }
      throw new Error(res?.message ?? 'Issue non trouvée');
    } catch (err: any) {
      throw new Error(this.extractError(err, "Erreur lors de la récupération de l'issue."));
    }
  }

  /**
   * Create a new issue for a project.
   * @param projectId - The ID of the project
   * @param data - The issue data
   * @returns The created Issue
   */
  async createIssue(
    projectId: string,
    data: {
      projectId: string;
      title: string;
      description?: string;
      priority?: string;
      assignedTo?: string;
      labels?: string[];
    },
  ): Promise<Issue> {
    try {
      const res = await lastValueFrom(
        this.http.post<IssueResponse>(`${this.api}/projects/${projectId}/issues`, data),
      );

      if (res?.success && res.data) {
        return res.data;
      }
      throw new Error(res?.message ?? "Erreur lors de la création de l'issue");
    } catch (err: any) {
      throw new Error(this.extractError(err, "Erreur lors de la création de l'issue."));
    }
  }

  /**
   * Update an existing issue.
   * @param issueId - The ID of the issue
   * @param data - The issue data to update
   * @returns The updated Issue
   */
  async updateIssue(
    issueId: string,
    data: {
      title?: string;
      description?: string;
      status?: string;
      priority?: string;
      assignedTo?: string;
      labels?: string[];
    },
  ): Promise<Issue> {
    try {
      const res = await lastValueFrom(
        this.http.put<IssueResponse>(`${this.api}/issues/${issueId}`, data),
      );

      if (res?.success && res.data) {
        return res.data;
      }
      throw new Error(res?.message ?? "Erreur lors de la mise à jour de l'issue");
    } catch (err: any) {
      throw new Error(this.extractError(err, "Erreur lors de la mise à jour de l'issue."));
    }
  }

  /**
   * Delete an existing issue.
   * @param issueId - The ID of the issue to delete
   * @returns void
   */
  async deleteIssue(issueId: string): Promise<void> {
    try {
      const res = await lastValueFrom(
        this.http.delete<IssueResponse>(`${this.api}/issues/${issueId}`),
      );

      if (!res?.success) {
        throw new Error(res?.message ?? "Erreur lors de la suppression de l'issue");
      }
    } catch (err: any) {
      throw new Error(this.extractError(err, "Erreur lors de la suppression de l'issue."));
    }
  }

  /**
   * Close an issue.
   * @param issueId - The ID of the issue to close
   * @returns The closed Issue
   */
  async closeIssue(issueId: string): Promise<Issue> {
    try {
      const res = await lastValueFrom(
        this.http.patch<IssueResponse>(`${this.api}/issues/${issueId}/close`, {}),
      );

      if (res?.success && res.data) {
        return res.data;
      }
      throw new Error(res?.message ?? "Erreur lors de la fermeture de l'issue");
    } catch (err: any) {
      throw new Error(this.extractError(err, "Erreur lors de la fermeture de l'issue."));
    }
  }

  /**
   * Reopen a closed issue.
   * @param issueId - The ID of the issue to reopen
   * @returns The reopened Issue
   */
  async reopenIssue(issueId: string): Promise<Issue> {
    try {
      const res = await lastValueFrom(
        this.http.patch<IssueResponse>(`${this.api}/issues/${issueId}/reopen`, {}),
      );

      if (res?.success && res.data) {
        return res.data;
      }
      throw new Error(res?.message ?? "Erreur lors de la réouverture de l'issue");
    } catch (err: any) {
      throw new Error(this.extractError(err, "Erreur lors de la réouverture de l'issue."));
    }
  }

  /**
   * Assign an issue to a user.
   * @param issueId - The ID of the issue
   * @param assignedTo - The ID of the user to assign to (or null to unassign)
   * @returns The updated Issue
   */
  async assignIssue(issueId: string, assignedTo: string | null): Promise<Issue> {
    try {
      const res = await lastValueFrom(
        this.http.patch<IssueResponse>(`${this.api}/issues/${issueId}/assign`, { assignedTo }),
      );

      if (res?.success && res.data) {
        return res.data;
      }
      throw new Error(res?.message ?? "Erreur lors de l'assignation de l'issue");
    } catch (err: any) {
      throw new Error(this.extractError(err, "Erreur lors de l'assignation de l'issue."));
    }
  }
}
