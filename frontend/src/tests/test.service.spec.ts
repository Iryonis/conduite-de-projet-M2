// src/tests/test.service.spec.ts
import { TestBed } from '@angular/core/testing';
import {
  HttpClientTestingModule,
  HttpTestingController,
} from '@angular/common/http/testing';

import { TestService } from '../app/services/test.service';

/**
 * Test suite for TestService
 * Tests the updateTestStatus method and error handling
 */
describe('TestService', () => {
  let service: TestService;
  let httpMock: HttpTestingController;
  const API_URL = '/api';

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [TestService],
    });

    service = TestBed.inject(TestService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  describe('Update Test Status', () => {
    it('should be created', () => {
      expect(service).toBeTruthy();
    });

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

  describe('Error Extraction', () => {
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

    it('should use fallback message when no message in error', async () => {
      const projectId = 'project-123';
      const testChecked = true;

      const promise = service.updateTestStatus(projectId, testChecked);

      const req = httpMock.expectOne(`${API_URL}/projects/${projectId}/test`);
      req.flush(
        {},
        { status: 500, statusText: 'Internal Server Error' }
      );

      // Le message d'erreur par défaut inclut le statusText HTTP
      await expectAsync(promise).toBeRejectedWithError(/Internal Server Error/);
    });
  });
});