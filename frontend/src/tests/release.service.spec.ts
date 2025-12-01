// src/tests/release.service.spec.ts
/**
 * Test suite for ReleaseService.
 * Covers CRUD operations, error handling, and edge cases for release management.
 */

import { TestBed } from '@angular/core/testing';
import {
  HttpClientTestingModule,
  HttpTestingController,
} from '@angular/common/http/testing';

import { ReleaseService, Release } from '../app/services/release.service';

describe('ReleaseService', () => {
  let service: ReleaseService;
  let httpMock: HttpTestingController;
  const API_URL = '/api';

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [ReleaseService],
    });

    service = TestBed.inject(ReleaseService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    // Verify that there are no pending HTTP requests
    httpMock.verify();
  });

  describe('CRUD Operations', () => {
    it('should be created', () => {
      expect(service).toBeTruthy();
    });

    it('should get releases by project', async () => {
      // Arrange: Prepare test data
      const projectId = 'project-123';
      const mockReleases: Release[] = [
        {
          _id: 'release-1',
          version: 'v1.0.0',
          title: 'Release 1.0.0',
          description: 'Initial release',
          url: 'https://github.com/user/repo/releases/v1.0.0',
          project: { _id: projectId, name: 'Test Project' },
          createdBy: { _id: 'user-1', name: 'John Doe', email: 'john@example.com' },
          createdAt: '2024-01-01',
          updatedAt: '2024-01-01',
        },
        {
          _id: 'release-2',
          version: 'v1.1.0',
          title: 'Release 1.1.0',
          description: 'Feature update',
          project: { _id: projectId, name: 'Test Project' },
          createdBy: { _id: 'user-1', name: 'John Doe', email: 'john@example.com' },
          createdAt: '2024-02-01',
          updatedAt: '2024-02-01',
        },
      ];

      // Act: Call the service method
      const promise = service.getReleasesByProject(projectId);

      // Assert: Verify HTTP request
      const req = httpMock.expectOne(`${API_URL}/projects/${projectId}/releases`);
      expect(req.request.method).toBe('GET');

      // Simulate server response
      req.flush({ success: true, data: mockReleases });

      // Verify result
      const result = await promise;
      expect(result).toEqual(mockReleases);
      expect(result.length).toBe(2);
    });

    it('should get latest release', async () => {
      const projectId = 'project-123';
      const mockReleases: Release[] = [
        {
          _id: 'release-2',
          version: 'v1.1.0',
          title: 'Latest Release',
          project: { _id: projectId, name: 'Test Project' },
          createdBy: { _id: 'user-1', name: 'John Doe', email: 'john@example.com' },
          createdAt: '2024-02-01',
        },
      ];

      const promise = service.getLatestRelease(projectId);

      const req = httpMock.expectOne(`${API_URL}/projects/${projectId}/releases`);
      req.flush({ success: true, data: mockReleases });

      const result = await promise;
      expect(result).toEqual(mockReleases[0]);
      expect(result?.version).toBe('v1.1.0');
    });

    it('should return null when no releases exist', async () => {
      const projectId = 'project-empty';

      const promise = service.getLatestRelease(projectId);

      const req = httpMock.expectOne(`${API_URL}/projects/${projectId}/releases`);
      req.flush({ success: true, data: [] });

      const result = await promise;
      expect(result).toBeNull();
    });

    it('should get release by id', async () => {
      const releaseId = 'release-123';
      const mockRelease: Release = {
        _id: releaseId,
        version: 'v2.0.0',
        title: 'Major Release',
        description: 'Breaking changes',
        url: 'https://github.com/user/repo/releases/v2.0.0',
        project: { _id: 'project-1', name: 'Test Project' },
        createdBy: { _id: 'user-1', name: 'John Doe', email: 'john@example.com' },
        createdAt: '2024-03-01',
      };

      const promise = service.getReleaseById(releaseId);

      const req = httpMock.expectOne(`${API_URL}/releases/${releaseId}`);
      expect(req.request.method).toBe('GET');

      req.flush({ success: true, data: mockRelease });

      const result = await promise;
      expect(result).toEqual(mockRelease);
      expect(result.version).toBe('v2.0.0');
    });

    it('should create release', async () => {
      const projectId = 'project-123';
      const releaseData = {
        version: 'v1.0.0',
        title: 'First Release',
        description: 'Initial version',
        url: 'https://github.com/user/repo/releases/v1.0.0',
      };

      const mockCreatedRelease: Release = {
        _id: 'release-new',
        ...releaseData,
        project: { _id: projectId, name: 'Test Project' },
        createdBy: { _id: 'user-1', name: 'John Doe', email: 'john@example.com' },
        createdAt: '2024-01-01',
      };

      const promise = service.createRelease(projectId, releaseData);

      const req = httpMock.expectOne(`${API_URL}/projects/${projectId}/releases`);
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual(releaseData);

      req.flush({ success: true, data: mockCreatedRelease });

      const result = await promise;
      expect(result).toEqual(mockCreatedRelease);
      expect(result._id).toBe('release-new');
    });

    it('should update release', async () => {
      const releaseId = 'release-123';
      const updateData = {
        version: 'v1.0.1',
        title: 'Updated Title',
        description: 'Bug fixes',
        url: 'https://github.com/user/repo/releases/v1.0.1',
      };

      const mockUpdatedRelease: Release = {
        _id: releaseId,
        ...updateData,
        project: { _id: 'project-1', name: 'Test Project' },
        createdBy: { _id: 'user-1', name: 'John Doe', email: 'john@example.com' },
        updatedAt: '2024-01-15',
      };

      const promise = service.updateRelease(releaseId, updateData);

      const req = httpMock.expectOne(`${API_URL}/releases/${releaseId}`);
      expect(req.request.method).toBe('PUT');
      expect(req.request.body).toEqual(updateData);

      req.flush({ success: true, data: mockUpdatedRelease });

      const result = await promise;
      expect(result).toEqual(mockUpdatedRelease);
      expect(result.version).toBe('v1.0.1');
    });

    it('should delete release', async () => {
      const releaseId = 'release-123';

      const promise = service.deleteRelease(releaseId);

      const req = httpMock.expectOne(`${API_URL}/releases/${releaseId}`);
      expect(req.request.method).toBe('DELETE');

      req.flush({ success: true });

      await expectAsync(promise).toBeResolved();
    });
  });

  describe('Error Handling', () => {
    it('should handle 404 error when getting release by id', async () => {
      const releaseId = 'non-existent';

      const promise = service.getReleaseById(releaseId);

      const req = httpMock.expectOne(`${API_URL}/releases/${releaseId}`);
      req.flush(
        { message: 'Release not found' },
        { status: 404, statusText: 'Not Found' }
      );

      await expectAsync(promise).toBeRejectedWithError('Release not found');
    });

    it('should handle validation errors on create', async () => {
      const projectId = 'project-123';
      const invalidData = {
        version: '', // Empty version, invalid
        title: 'Test',
      };

      const promise = service.createRelease(projectId, invalidData);

      const req = httpMock.expectOne(`${API_URL}/projects/${projectId}/releases`);
      req.flush(
        { message: 'Validation failed' },
        { status: 400, statusText: 'Bad Request' }
      );

      await expectAsync(promise).toBeRejectedWithError(/Validation failed/);
    });

    it('should handle network errors gracefully', async () => {
      const projectId = 'project-123';

      const promise = service.getReleasesByProject(projectId);

      const req = httpMock.expectOne(`${API_URL}/projects/${projectId}/releases`);
      req.flush(
        { message: 'Server error' },
        { status: 500, statusText: 'Internal Server Error' }
      );

      await expectAsync(promise).toBeRejectedWithError(/Server error/);
    });

    it('should return null on error when getting latest release', async () => {
      const projectId = 'project-error';

      // Use spyOn to monitor console.error
      spyOn(console, 'error');

      const promise = service.getLatestRelease(projectId);

      const req = httpMock.expectOne(`${API_URL}/projects/${projectId}/releases`);
      req.flush(
        { message: 'Error' },
        { status: 500, statusText: 'Error' }
      );

      const result = await promise;
      
      // getLatestRelease catches the error and returns null
      expect(result).toBeNull();
      expect(console.error).toHaveBeenCalled();
    });
  });

  describe('Edge Cases', () => {
    it('should handle release without description', async () => {
      const projectId = 'project-123';
      const releaseData = {
        version: 'v1.0.0',
        title: 'Simple Release',
      };

      const mockRelease: Release = {
        _id: 'release-1',
        version: releaseData.version,
        title: releaseData.title,
        description: undefined,
        project: { _id: projectId, name: 'Test Project' },
        createdBy: { _id: 'user-1', name: 'John Doe', email: 'john@example.com' },
      };

      const promise = service.createRelease(projectId, releaseData);

      const req = httpMock.expectOne(`${API_URL}/projects/${projectId}/releases`);
      req.flush({ success: true, data: mockRelease });

      const result = await promise;
      expect(result.description).toBeUndefined();
    });

    it('should handle release without URL', async () => {
      const projectId = 'project-123';
      const releaseData = {
        version: 'v1.0.0',
        title: 'Release without URL',
        description: 'Internal release',
      };

      const mockRelease: Release = {
        _id: 'release-1',
        ...releaseData,
        url: undefined,
        project: { _id: projectId, name: 'Test Project' },
        createdBy: { _id: 'user-1', name: 'John Doe', email: 'john@example.com' },
      };

      const promise = service.createRelease(projectId, releaseData);

      const req = httpMock.expectOne(`${API_URL}/projects/${projectId}/releases`);
      req.flush({ success: true, data: mockRelease });

      const result = await promise;
      expect(result.url).toBeUndefined();
    });

    it('should handle empty releases array', async () => {
      const projectId = 'project-empty';

      const promise = service.getReleasesByProject(projectId);

      const req = httpMock.expectOne(`${API_URL}/projects/${projectId}/releases`);
      req.flush({ success: true, data: [] });

      const result = await promise;
      expect(result).toEqual([]);
      expect(result.length).toBe(0);
    });

    it('should handle partial update of release', async () => {
      const releaseId = 'release-123';
      const partialUpdate = {
        description: 'Updated description only',
      };

      const mockRelease: Release = {
        _id: releaseId,
        version: 'v1.0.0',
        title: 'Original Title',
        description: partialUpdate.description,
        project: { _id: 'project-1', name: 'Test Project' },
        createdBy: { _id: 'user-1', name: 'John Doe', email: 'john@example.com' },
      };

      const promise = service.updateRelease(releaseId, partialUpdate);

      const req = httpMock.expectOne(`${API_URL}/releases/${releaseId}`);
      expect(req.request.body).toEqual(partialUpdate);

      req.flush({ success: true, data: mockRelease });

      const result = await promise;
      expect(result.description).toBe('Updated description only');
    });

    it('should sort releases by date (most recent first)', async () => {
      const projectId = 'project-123';
      const mockReleases: Release[] = [
        {
          _id: 'release-3',
          version: 'v3.0.0',
          title: 'Latest',
          project: { _id: projectId, name: 'Test Project' },
          createdBy: { _id: 'user-1', name: 'John Doe', email: 'john@example.com' },
          createdAt: '2024-03-01',
        },
        {
          _id: 'release-2',
          version: 'v2.0.0',
          title: 'Middle',
          project: { _id: projectId, name: 'Test Project' },
          createdBy: { _id: 'user-1', name: 'John Doe', email: 'john@example.com' },
          createdAt: '2024-02-01',
        },
        {
          _id: 'release-1',
          version: 'v1.0.0',
          title: 'Oldest',
          project: { _id: projectId, name: 'Test Project' },
          createdBy: { _id: 'user-1', name: 'John Doe', email: 'john@example.com' },
          createdAt: '2024-01-01',
        },
      ];

      const promise = service.getReleasesByProject(projectId);

      const req = httpMock.expectOne(`${API_URL}/projects/${projectId}/releases`);
      req.flush({ success: true, data: mockReleases });

      const result = await promise;
      // The first element should be the most recent
      expect(result[0].version).toBe('v3.0.0');
      expect(result[result.length - 1].version).toBe('v1.0.0');
    });
  });
});
