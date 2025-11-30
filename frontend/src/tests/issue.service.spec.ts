import { TestBed } from '@angular/core/testing';
import {
  HttpClientTestingModule,
  HttpTestingController,
} from '@angular/common/http/testing';

import { IssueService, Issue } from '../app/services/issue.service';

/**
 * Test suite for IssueService
 * Tests all CRUD operations, specific actions, error handling, and edge cases
 */
describe('IssueService', () => {
  let service: IssueService;
  let httpMock: HttpTestingController;
  const API_URL = '/api';

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [IssueService],
    });

    service = TestBed.inject(IssueService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    // Vérifie qu'il n'y a pas de requêtes HTTP en attente
    httpMock.verify();
  });

  describe('CRUD Operations', () => {
    it('should be created', () => {
      expect(service).toBeTruthy();
    });

    it('should get issues by project', async () => {
      // Arrange: Préparer les données de test
      const projectId = 'project-123';
      const mockIssues: Issue[] = [
        {
          _id: 'issue-1',
          title: 'Issue 1',
          description: 'Description 1',
          issueNumber: 1,
          status: 'todo',
          priority: 'high',
          project: projectId,
          createdAt: '2024-01-01',
          updatedAt: '2024-01-01',
        } as Issue,
        {
          _id: 'issue-2',
          title: 'Issue 2',
          description: 'Description 2',
          issueNumber: 2,
          status: 'in_progress',
          priority: 'medium',
          project: projectId,
          createdAt: '2024-01-02',
          updatedAt: '2024-01-02',
        } as Issue,
      ];

      // Act: Appeler la méthode du service
      const promise = service.getIssuesByProject(projectId);

      // Assert: Vérifier la requête HTTP
      const req = httpMock.expectOne(`${API_URL}/projects/${projectId}/issues`);
      expect(req.request.method).toBe('GET');

      // Simuler la réponse du serveur
      req.flush({ success: true, data: mockIssues });

      // Vérifier le résultat
      const result = await promise;
      expect(result).toEqual(mockIssues);
      expect(result.length).toBe(2);
    });

    it('should get issues by project with filters', async () => {
      const projectId = 'project-123';
      const filters = {
        status: 'todo',
        priority: 'high',
        assignedTo: 'user-1',
      };
      const mockIssues: Issue[] = [];

      const promise = service.getIssuesByProject(projectId, filters);

      // Vérifie l’URL complète avec query params
      const req = httpMock.expectOne(
        `${API_URL}/projects/${projectId}/issues?status=todo&assignedTo=user-1&priority=high`,
      );

      expect(req.request.method).toBe('GET');

      req.flush({ success: true, data: mockIssues });

      const result = await promise;
      expect(result).toEqual(mockIssues);
    });

    it('should get issue by id', async () => {
      const issueId = 'issue-123';
      const mockIssue: Issue = {
        _id: issueId,
        title: 'Test Issue',
        description: 'Test Description',
        issueNumber: 1,
        status: 'todo',
        priority: 'medium',
        project: 'project-1',
      } as Issue;

      const promise = service.getIssueById(issueId);

      const req = httpMock.expectOne(`${API_URL}/issues/${issueId}`);
      expect(req.request.method).toBe('GET');

      req.flush({ success: true, data: mockIssue });

      const result = await promise;
      expect(result).toEqual(mockIssue);
      expect(result.title).toBe('Test Issue');
    });

    it('should create issue', async () => {
      const projectId = 'project-123';
      const issueData = {
        projectId: projectId,
        title: 'New Issue',
        description: 'New Description',
        priority: 'high',
        assignedTo: 'user-1',
        labels: ['bug', 'urgent'],
      };

      const mockCreatedIssue: Issue = {
        _id: 'issue-new',
        issueNumber: 3,
        ...issueData,
        status: 'todo',
        project: projectId,
      } as Issue;

      const promise = service.createIssue(projectId, issueData);

      const req = httpMock.expectOne(`${API_URL}/projects/${projectId}/issues`);
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual(issueData);

      req.flush({ success: true, data: mockCreatedIssue });

      const result = await promise;
      expect(result).toEqual(mockCreatedIssue);
      expect(result._id).toBe('issue-new');
    });

    it('should update issue', async () => {
      const issueId = 'issue-123';
      const updateData = {
        title: 'Updated Title',
        description: 'Updated Description',
        status: 'in_progress',
        priority: 'high',
      };

      const mockUpdatedIssue: Issue = {
        _id: issueId,
        issueNumber: 1,
        project: 'project-1',
        ...updateData,
      } as Issue;

      const promise = service.updateIssue(issueId, updateData);

      const req = httpMock.expectOne(`${API_URL}/issues/${issueId}`);
      expect(req.request.method).toBe('PUT');
      expect(req.request.body).toEqual(updateData);

      req.flush({ success: true, data: mockUpdatedIssue });

      const result = await promise;
      expect(result).toEqual(mockUpdatedIssue);
      expect(result.title).toBe('Updated Title');
    });

    it('should delete issue', async () => {
      const issueId = 'issue-123';

      const promise = service.deleteIssue(issueId);

      const req = httpMock.expectOne(`${API_URL}/issues/${issueId}`);
      expect(req.request.method).toBe('DELETE');

      req.flush({ success: true });

      await expectAsync(promise).toBeResolved();
    });
  });

  describe('Specific Actions', () => {
    it('should close issue', async () => {
      const issueId = 'issue-123';
      const mockClosedIssue: Issue = {
        _id: issueId,
        title: 'Test Issue',
        issueNumber: 1,
        status: 'done',
        priority: 'medium',
        project: 'project-1',
        closedAt: '2024-01-15',
      } as Issue;

      const promise = service.closeIssue(issueId);

      const req = httpMock.expectOne(`${API_URL}/issues/${issueId}/close`);
      expect(req.request.method).toBe('PATCH');
      expect(req.request.body).toEqual({});

      req.flush({ success: true, data: mockClosedIssue });

      const result = await promise;
      expect(result.status).toBe('done');
      expect(result.closedAt).toBeDefined();
    });

    it('should reopen issue', async () => {
      const issueId = 'issue-123';
      const mockReopenedIssue: Issue = {
        _id: issueId,
        title: 'Test Issue',
        issueNumber: 1,
        status: 'todo',
        priority: 'medium',
        project: 'project-1',
      } as Issue;

      const promise = service.reopenIssue(issueId);

      const req = httpMock.expectOne(`${API_URL}/issues/${issueId}/reopen`);
      expect(req.request.method).toBe('PATCH');
      expect(req.request.body).toEqual({});

      req.flush({ success: true, data: mockReopenedIssue });

      const result = await promise;
      expect(result.status).toBe('todo');
      expect(result.closedAt).toBeUndefined();
    });

    it('should assign issue to user', async () => {
      const issueId = 'issue-123';
      const userId = 'user-456';
      const mockAssignedIssue: Issue = {
        _id: issueId,
        title: 'Test Issue',
        issueNumber: 1,
        status: 'todo',
        priority: 'medium',
        project: 'project-1',
        assignedTo: {
          _id: userId,
          name: 'John Doe',
          email: 'john@example.com',
        },
      } as Issue;

      const promise = service.assignIssue(issueId, userId);

      const req = httpMock.expectOne(`${API_URL}/issues/${issueId}/assign`);
      expect(req.request.method).toBe('PATCH');
      expect(req.request.body).toEqual({ assignedTo: userId });

      req.flush({ success: true, data: mockAssignedIssue });

      const result = await promise;
      expect(result.assignedTo).toBeDefined();
      expect(result.assignedTo?._id).toBe(userId);
    });

    it('should unassign issue', async () => {
      const issueId = 'issue-123';
      const mockUnassignedIssue: Issue = {
        _id: issueId,
        title: 'Test Issue',
        issueNumber: 1,
        status: 'todo',
        priority: 'medium',
        project: 'project-1',
        assignedTo: undefined,
      } as Issue;

      const promise = service.assignIssue(issueId, null);

      const req = httpMock.expectOne(`${API_URL}/issues/${issueId}/assign`);
      expect(req.request.method).toBe('PATCH');
      expect(req.request.body).toEqual({ assignedTo: null });

      req.flush({ success: true, data: mockUnassignedIssue });

      const result = await promise;
      expect(result.assignedTo).toBeUndefined();
    });
  });

  describe('Error Handling', () => {
    it('should handle 404 error when getting issue by id', async () => {
      const issueId = 'non-existent';

      const promise = service.getIssueById(issueId);

      const req = httpMock.expectOne(`${API_URL}/issues/${issueId}`);
      req.flush(
        { message: 'Issue non trouvée' },
        { status: 404, statusText: 'Not Found' }
      );

      await expectAsync(promise).toBeRejectedWithError('Issue non trouvée');
    });

    it('should handle validation errors', async () => {
      const projectId = 'project-123';
      const invalidData = {
        projectId: projectId,
        title: '', // Titre vide, invalide
        description: 'Test',
      };

      const promise = service.createIssue(projectId, invalidData);

      const req = httpMock.expectOne(`${API_URL}/projects/${projectId}/issues`);
      req.flush(
        {
          message: 'Validation error',
          errors: [
            { field: 'title', message: 'Title is required' },
          ],
        },
        { status: 400, statusText: 'Bad Request' }
      );

      await expectAsync(promise).toBeRejectedWithError(/Validation error.*Title is required/);
    });

    it('should handle network errors gracefully', async () => {
      const projectId = 'project-123';

      const promise = service.getIssuesByProject(projectId);

      const req = httpMock.expectOne(`${API_URL}/projects/${projectId}/issues`);
      req.flush(
        { message: 'Server error' },
        { status: 500, statusText: 'Internal Server Error' }
      );

      await expectAsync(promise).toBeRejectedWithError(/Server error/);
    });

    it('should map backend error messages correctly', async () => {
      const issueId = 'issue-123';

      const promise = service.deleteIssue(issueId);

      const req = httpMock.expectOne(`${API_URL}/issues/${issueId}`);
      req.flush(
        { message: 'Cannot delete issue with active tasks' },
        { status: 409, statusText: 'Conflict' }
      );

      await expectAsync(promise).toBeRejectedWithError('Cannot delete issue with active tasks');
    });

    it('should handle missing data in response', async () => {
      const projectId = 'project-123';

      const promise = service.getIssuesByProject(projectId);

      const req = httpMock.expectOne(`${API_URL}/projects/${projectId}/issues`);
      // Réponse sans le champ data
      req.flush({ success: false, message: 'No data available' });

      await expectAsync(promise).toBeRejectedWithError(/No data available/);
    });
  });

  describe('Edge Cases', () => {
    it('should handle empty issues array', async () => {
      const projectId = 'project-empty';

      const promise = service.getIssuesByProject(projectId);

      const req = httpMock.expectOne(`${API_URL}/projects/${projectId}/issues`);
      req.flush({ success: true, data: [] });

      const result = await promise;
      expect(result).toEqual([]);
      expect(result.length).toBe(0);
    });

    it('should handle labels array in creation', async () => {
      const projectId = 'project-123';
      const issueData = {
        projectId: projectId,
        title: 'Issue with labels',
        description: 'Test',
        priority: 'medium',
        labels: ['bug', 'frontend', 'urgent'],
      };

      const mockIssue: Issue = {
        _id: 'issue-1',
        issueNumber: 1,
        ...issueData,
        status: 'todo',
        project: projectId,
      } as Issue;

      const promise = service.createIssue(projectId, issueData);

      const req = httpMock.expectOne(`${API_URL}/projects/${projectId}/issues`);
      req.flush({ success: true, data: mockIssue });

      const result = await promise;
      expect(result.labels).toEqual(['bug', 'frontend', 'urgent']);
      expect(result.labels?.length).toBe(3);
    });

    it('should handle optional description', async () => {
      const projectId = 'project-123';
      const issueData = {
        projectId: projectId,
        title: 'Issue without description',
        priority: 'low',
      };

      const mockIssue: Issue = {
        _id: 'issue-1',
        issueNumber: 1,
        title: issueData.title,
        status: 'todo',
        priority: 'low',
        project: projectId,
        description: undefined,
      } as Issue;

      const promise = service.createIssue(projectId, issueData);

      const req = httpMock.expectOne(`${API_URL}/projects/${projectId}/issues`);
      req.flush({ success: true, data: mockIssue });

      const result = await promise;
      expect(result.description).toBeUndefined();
    });
  });
});
