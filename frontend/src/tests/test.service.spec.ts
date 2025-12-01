/**
 * File Path: src/tests/test.service.spec.ts
 * This file contains unit tests for the TestService.
 * It validates the updateTestStatus method, error handling, and error message extraction.
 */

import { TestBed } from '@angular/core/testing';
import {
  HttpClientTestingModule,
  HttpTestingController,
} from '@angular/common/http/testing';

import { TestService } from '../app/services/test.service';

/**
 * Test suite for TestService.
 * Tests the updateTestStatus method and error handling scenarios.
 */
describe('TestService', () => {
  let service: TestService;
  let httpMock: HttpTestingController;

  /**
   * Base API URL used by the service.
   */
  const API_URL = '/api';

  /**
   * Runs before each test case.
   * Sets up the testing module and injects the service and HTTP mock.
   */
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [TestService],
    });

    service = TestBed.inject(TestService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  /**
   * Runs after each test case.
   * Verifies that there are no pending HTTP requests.
   */
  afterEach(() => {
    httpMock.verify();
  });

  /**
   * ================================
   * UPDATE TEST STATUS
   * ================================
   */
  describe('Update Test Status', () => {
    /**
     * Verifies that the service is created successfully.
     */
    it('should be created', () => {
      expect(service).toBeTruthy();
    });

    /**
     * Updates the test status to true for a given project.
     */
    it('should update test status to true', async () => {
      const projectId = 'project-123';
      const testChecked = true;

      const promise = service.updateTestStatus(projectId, testChecked);

      const req = httpMock.expectOne(`${API_URL}/projects/${projectId}/test`);
      expect(req.request.method).toBe('PATCH');
      expect(req.request.body).toEqual({ test: testChecked });

      req.flush({ success: true });

      await expectAsync(promise).toBeResolved();
    });

    /**
     * Updates the test status to false for a given project.
     */
    it('should update test status to false', async () => {
      const projectId = 'project-123';
      const testChecked = false;

      const promise = service.updateTestStatus(projectId, testChecked);

      const req = httpMock.expectOne(`${API_URL}/projects/${projectId}/test`);
      expect(req.request.method).toBe('PATCH');
      expect(req.request.body).toEqual({ test: testChecked });

      req.flush({ success: true });

      await expectAsync(promise).toBeResolved();
    });

    /**
     * Handles server error when updating test status fails.
     */
    it('should handle error when update fails', async () => {
      const projectId = 'project-123';
      const testChecked = true;

      const promise = service.updateTestStatus(projectId, testChecked);

      const req = httpMock.expectOne(`${API_URL}/projects/${projectId}/test`);
      req.flush(
        { message: 'Failed to update test status' },
        { status: 500, statusText: 'Server Error' }
      );

      await expectAsync(promise).toBeRejectedWithError(/Failed to update test status/);
    });

    /**
     * Handles validation errors returned by the backend.
     */
    it('should handle validation errors', async () => {
      const projectId = 'project-123';
      const testChecked = true;

      const promise = service.updateTestStatus(projectId, testChecked);

      const req = httpMock.expectOne(`${API_URL}/projects/${projectId}/test`);
      req.flush(
        {
          message: 'Validation error',
          errors: [
            { field: 'test', message: 'Test must be a boolean' },
          ],
        },
        { status: 400, statusText: 'Bad Request' }
      );

      await expectAsync(promise).toBeRejectedWithError(/Validation error.*Test must be a boolean/);
    });

    /**
     * Handles "project not found" error.
     */
    it('should handle project not found', async () => {
      const projectId = 'non-existent';
      const testChecked = true;

      const promise = service.updateTestStatus(projectId, testChecked);

      const req = httpMock.expectOne(`${API_URL}/projects/${projectId}/test`);
      req.flush(
        { message: 'Project not found' },
        { status: 404, statusText: 'Not Found' }
      );

      await expectAsync(promise).toBeRejectedWithError(/Project not found/);
    });
  });

  /**
   * ================================
   * ERROR MESSAGE EXTRACTION
   * ================================
   */
  describe('Error Extraction', () => {
    /**
     * Extracts the custom error message from the backend response.
     */
    it('should extract message from error response', async () => {
      const projectId = 'project-123';
      const testChecked = true;

      const promise = service.updateTestStatus(projectId, testChecked);

      const req = httpMock.expectOne(`${API_URL}/projects/${projectId}/test`);
      req.flush(
        { message: 'Custom error message' },
        { status: 400, statusText: 'Bad Request' }
      );

      await expectAsync(promise).toBeRejectedWithError(/Custom error message/);
    });

    /**
     * Uses a fallback error message when no explicit message is provided by the backend.
     * The default error message includes the HTTP statusText.
     */
    it('should use fallback message when no message in error', async () => {
      const projectId = 'project-123';
      const testChecked = true;

      const promise = service.updateTestStatus(projectId, testChecked);

      const req = httpMock.expectOne(`${API_URL}/projects/${projectId}/test`);
      req.flush(
        {},
        { status: 500, statusText: 'Internal Server Error' }
      );

      await expectAsync(promise).toBeRejectedWithError(/Internal Server Error/);
    });
  });
});
