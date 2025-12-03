import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { lastValueFrom } from 'rxjs';

export interface TestResponse {
  success: boolean;
  message?: string;
}

@Injectable({ providedIn: 'root' })
export class TestService {
  private http = inject(HttpClient);
  private api = '/api';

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
   * Updates the test status for a given project.
   * @param projectId - the id of the project to patch
   * @param testChecked - the new value of the field 'test'
   * @returns Promise<void>
   */
  async updateTestStatus(projectId: string, testChecked: boolean): Promise<void> {
    try {
      const res = await lastValueFrom(
        this.http.patch<TestResponse>(`${this.api}/projects/${projectId}/test`, {
          test: testChecked,
        }),
      );

      if (!res?.success) {
        throw new Error(res?.message ?? 'Erreur lors de la mise à jour du statut des tests.');
      }
    } catch (err: any) {
      throw new Error(this.extractError(err, 'Erreur lors de la mise à jour du statut des tests.'));
    }
  }
}
