import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { lastValueFrom } from 'rxjs';

/**
 * Interface representing a Release entity
 */
export interface Release {
  _id?: string;
  id?: string;
  version: string;
  title: string;
  description?: string;
  url?: string;
  project: { _id: string; id?: string; name: string };
  createdBy: { _id: string; id?: string; name: string; email: string };
  createdAt?: string;
  updatedAt?: string;
}

/**
 * Interface for API response containing a single release
 */
export interface ReleaseResponse {
  success: boolean;
  data?: Release;
  message?: string;
}

/**
 * Interface for API response containing multiple releases
 */
export interface ReleasesResponse {
  success: boolean;
  data?: Release[];
  message?: string;
}

/**
 * Service to manage releases in the application
 */
@Injectable({ providedIn: 'root' })
export class ReleaseService {
  private http = inject(HttpClient);
  private api = (import.meta as any).env?.VITE_API_URL ?? '/api';

  /**
   * Get all releases for a specific project
   * @param projectId - The ID of the project
   * @returns Promise containing array of releases
   */
  async getReleasesByProject(projectId: string): Promise<Release[]> {
    try {
      const res = await lastValueFrom(
        this.http.get<ReleasesResponse>(`${this.api}/projects/${projectId}/releases`),
      );

      if (res?.success && res.data) {
        return res.data;
      }
      throw new Error(res?.message ?? 'Error retrieving releases');
    } catch (err: any) {
      throw new Error(this.extractError(err, 'Error retrieving releases.'));
    }
  }

  /**
   * Get the latest release for a specific project
   * @param projectId - The ID of the project
   * @returns Promise containing the latest release or null
   */
  async getLatestRelease(projectId: string): Promise<Release | null> {
    try {
      const releases = await this.getReleasesByProject(projectId);
      return releases.length > 0 ? releases[0] : null;
    } catch (err: any) {
      console.error('Error retrieving latest release:', err);
      return null;
    }
  }

  /**
   * Get a specific release by ID
   * @param releaseId - The ID of the release
   * @returns Promise containing the release
   */
  async getReleaseById(releaseId: string): Promise<Release> {
    try {
      const res = await lastValueFrom(
        this.http.get<ReleaseResponse>(`${this.api}/releases/${releaseId}`),
      );

      if (res?.success && res.data) {
        return res.data;
      }
      throw new Error(res?.message ?? 'Error retrieving release');
    } catch (err: any) {
      throw new Error(this.extractError(err, 'Error retrieving release.'));
    }
  }

  /**
   * Create a new release
   * @param projectId - The ID of the project
   * @param releaseData - The release data
   * @returns Promise containing the created release
   */
  async createRelease(
    projectId: string,
    releaseData: { version: string; title: string; description?: string; url?: string },
  ): Promise<Release> {
    try {
      const res = await lastValueFrom(
        this.http.post<ReleaseResponse>(`${this.api}/projects/${projectId}/releases`, releaseData),
      );

      if (res?.success && res.data) {
        return res.data;
      }
      throw new Error(res?.message ?? 'Error creating release');
    } catch (err: any) {
      throw new Error(this.extractError(err, 'Error creating release.'));
    }
  }

  /**
   * Update an existing release
   * @param releaseId - The ID of the release
   * @param releaseData - The updated release data
   * @returns Promise containing the updated release
   */
  async updateRelease(
    releaseId: string,
    releaseData: { version?: string; title?: string; description?: string; url?: string },
  ): Promise<Release> {
    try {
      const res = await lastValueFrom(
        this.http.put<ReleaseResponse>(`${this.api}/releases/${releaseId}`, releaseData),
      );

      if (res?.success && res.data) {
        return res.data;
      }
      throw new Error(res?.message ?? 'Error updating release');
    } catch (err: any) {
      throw new Error(this.extractError(err, 'Error updating release.'));
    }
  }

  /**
   * Delete a release
   * @param releaseId - The ID of the release to delete
   * @returns Promise<void>
   */
  async deleteRelease(releaseId: string): Promise<void> {
    try {
      const res = await lastValueFrom(
        this.http.delete<ReleaseResponse>(`${this.api}/releases/${releaseId}`),
      );

      if (!res?.success) {
        throw new Error(res?.message ?? 'Error deleting release');
      }
    } catch (err: any) {
      throw new Error(this.extractError(err, 'Error deleting release.'));
    }
  }

  /**
   * Extract user-friendly error message from HTTP error
   * @param err - The error object
   * @param defaultMessage - Default message if extraction fails
   * @returns User-friendly error message
   */
  private extractError(err: any, defaultMessage: string): string {
    if (err?.error?.message) {
      return err.error.message;
    }
    if (err?.message) {
      return err.message;
    }
    return defaultMessage;
  }
}
