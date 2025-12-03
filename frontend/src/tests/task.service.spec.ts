/**
 * File Path: src/tests/task.service.spec.ts
 * This file contains unit tests for the TaskService.
 * It validates CRUD operations, specific actions, error handling, and edge cases.
 */

import { TestBed } from '@angular/core/testing';
import {
  HttpClientTestingModule,
  HttpTestingController,
} from '@angular/common/http/testing';

import { TaskService, Task } from '../app/services/task.service';

describe('TaskService', () => {
  let service: TaskService;
  let httpMock: HttpTestingController;

  /**
   * Base API URL used by the service
   */
  const API_URL = '/api';

  /**
   * Runs before each test case.
   * Initializes the testing module and injects dependencies.
   */
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [TaskService],
    });

    service = TestBed.inject(TaskService);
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
   * CRUD OPERATIONS TESTS
   * ================================
   */
  describe('CRUD Operations', () => {
    /**
     * Checks if the service is successfully created.
     */
    it('should be created', () => {
      expect(service).toBeTruthy();
    });

    /**
     * Retrieves tasks by issue ID without filters.
     */
    it('should get tasks by issue', async () => {
      // Arrange: Prepare test data
      const issueId = 'issue-123';
      const mockTasks: Task[] = [
        {
          _id: 'task-1',
          title: 'Task 1',
          description: 'Description 1',
          status: 'todo',
          priority: 'high',
          issue: issueId,
          project: 'project-1',
          createdAt: '2024-01-01',
          updatedAt: '2024-01-01',
        } as Task,
        {
          _id: 'task-2',
          title: 'Task 2',
          description: 'Description 2',
          status: 'in_progress',
          priority: 'medium',
          issue: issueId,
          project: 'project-1',
          createdAt: '2024-01-02',
          updatedAt: '2024-01-02',
        } as Task,
      ];

      // Act: Call the service method
      const promise = service.getTasksByIssue(issueId);

      // Assert: Verify HTTP request
      const req = httpMock.expectOne(`${API_URL}/issues/${issueId}/tasks`);
      expect(req.request.method).toBe('GET');

      // Simulate backend response
      req.flush({ success: true, data: mockTasks });

      // Validate response
      const result = await promise;
      expect(result).toEqual(mockTasks);
      expect(result.length).toBe(2);
    });

    /**
     * Retrieves tasks by issue ID with filters.
     */
    it('should get tasks by issue with filters', async () => {
      const issueId = 'issue-123';
      const filters = {
        status: 'todo',
        priority: 'high',
        assignedTo: 'user-1',
      };

      const promise = service.getTasksByIssue(issueId, filters);

      const req = httpMock.expectOne(
        `${API_URL}/issues/${issueId}/tasks?status=todo&assignedTo=user-1&priority=high`
      );
      expect(req.request.method).toBe('GET');

      req.flush({ success: true, data: [] });

      const result = await promise;
      expect(result).toEqual([]);
    });

    /**
     * Retrieves a single task by its ID.
     */
    it('should get task by id', async () => {
      const taskId = 'task-123';
      const mockTask: Task = {
        _id: taskId,
        title: 'Test Task',
        description: 'Test Description',
        status: 'todo',
        priority: 'medium',
        issue: 'issue-1',
        project: 'project-1',
        dueDate: '2024-12-31',
      } as Task;

      const promise = service.getTaskById(taskId);

      const req = httpMock.expectOne(`${API_URL}/tasks/${taskId}`);
      expect(req.request.method).toBe('GET');

      req.flush({ success: true, data: mockTask });

      const result = await promise;
      expect(result).toEqual(mockTask);
      expect(result.title).toBe('Test Task');
    });

    /**
     * Creates a new task under a specific issue.
     */
    it('should create task', async () => {
      const issueId = 'issue-123';
      const taskData = {
        title: 'New Task',
        description: 'New Description',
        priority: 'high',
        assignedTo: 'user-1',
        dueDate: '2024-12-31',
      };

      const mockCreatedTask: Task = {
        _id: 'task-new',
        ...taskData,
        status: 'todo',
        issue: issueId,
        project: 'project-1',
      } as Task;

      const promise = service.createTask(issueId, taskData);

      const req = httpMock.expectOne(`${API_URL}/issues/${issueId}/tasks`);
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual(taskData);

      req.flush({ success: true, data: mockCreatedTask });

      const result = await promise;
      expect(result).toEqual(mockCreatedTask);
      expect(result._id).toBe('task-new');
    });

    /**
     * Updates an existing task.
     */
    it('should update task', async () => {
      const taskId = 'task-123';
      const updateData = {
        title: 'Updated Title',
        description: 'Updated Description',
        status: 'in_progress',
        priority: 'high',
        dueDate: '2024-11-30',
      };

      const mockUpdatedTask: Task = {
        _id: taskId,
        issue: 'issue-1',
        project: 'project-1',
        ...updateData,
      } as Task;

      const promise = service.updateTask(taskId, updateData);

      const req = httpMock.expectOne(`${API_URL}/tasks/${taskId}`);
      expect(req.request.method).toBe('PUT');
      expect(req.request.body).toEqual(updateData);

      req.flush({ success: true, data: mockUpdatedTask });

      const result = await promise;
      expect(result).toEqual(mockUpdatedTask);
      expect(result.title).toBe('Updated Title');
    });

    /**
     * Deletes a task by its ID.
     */
    it('should delete task', async () => {
      const taskId = 'task-123';

      const promise = service.deleteTask(taskId);

      const req = httpMock.expectOne(`${API_URL}/tasks/${taskId}`);
      expect(req.request.method).toBe('DELETE');

      req.flush({ success: true });

      await expectAsync(promise).toBeResolved();
    });
  });

  /**
   * ================================
   * SPECIFIC ACTIONS
   * ================================
   */
  describe('Specific Actions', () => {
    /**
     * Closes a task.
     */
    it('should close task', async () => {
      const taskId = 'task-123';
      const mockClosedTask: Task = {
        _id: taskId,
        title: 'Test Task',
        status: 'done',
        priority: 'medium',
        issue: 'issue-1',
        project: 'project-1',
      } as Task;

      const promise = service.closeTask(taskId);

      const req = httpMock.expectOne(`${API_URL}/tasks/${taskId}/close`);
      expect(req.request.method).toBe('PATCH');
      expect(req.request.body).toEqual({});

      req.flush({ success: true, data: mockClosedTask });

      const result = await promise;
      expect(result.status).toBe('done');
    });

    /**
     * Reopens a closed task.
     */
    it('should reopen task', async () => {
      const taskId = 'task-123';
      const mockReopenedTask: Task = {
        _id: taskId,
        title: 'Test Task',
        status: 'todo',
        priority: 'medium',
        issue: 'issue-1',
        project: 'project-1',
      } as Task;

      const promise = service.reopenTask(taskId);

      const req = httpMock.expectOne(`${API_URL}/tasks/${taskId}/reopen`);
      expect(req.request.method).toBe('PATCH');
      expect(req.request.body).toEqual({});

      req.flush({ success: true, data: mockReopenedTask });

      const result = await promise;
      expect(result.status).toBe('todo');
    });

    /**
     * Retrieves issues by project for task creation.
     */
    it('should get issues by project for task creation', async () => {
      const projectId = 'project-123';
      const mockIssues = [
        { _id: 'issue-1', title: 'Issue 1', status: 'todo', issueNumber: 1 },
        { _id: 'issue-2', title: 'Issue 2', status: 'in_progress', issueNumber: 2 },
      ];

      const promise = service.getIssuesByProject(projectId);

      const req = httpMock.expectOne(`${API_URL}/projects/${projectId}/issues`);
      expect(req.request.method).toBe('GET');

      req.flush({ success: true, data: mockIssues });

      const result = await promise;
      expect(result).toEqual(mockIssues);
      expect(result.length).toBe(2);
    });
  });

  /**
   * ================================
   * ERROR HANDLING
   * ================================
   */
  describe('Error Handling', () => {
    /**
     * Handles 404 error when a task is not found.
     */
    it('should handle 404 error when getting task by id', async () => {
      const taskId = 'non-existent';

      const promise = service.getTaskById(taskId);

      const req = httpMock.expectOne(`${API_URL}/tasks/${taskId}`);
      req.flush(
        { message: 'Task not found' },
        { status: 404, statusText: 'Not Found' }
      );

      await expectAsync(promise).toBeRejectedWithError('Task not found');
    });

    /**
     * Handles validation errors from backend.
     */
    it('should handle validation errors', async () => {
      const issueId = 'issue-123';
      const invalidData = {
        title: '',
        description: 'Test',
      };

      const promise = service.createTask(issueId, invalidData);

      const req = httpMock.expectOne(`${API_URL}/issues/${issueId}/tasks`);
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

    /**
     * Handles generic backend or network errors.
     */
    it('should handle network errors gracefully', async () => {
      const issueId = 'issue-123';

      const promise = service.getTasksByIssue(issueId);

      const req = httpMock.expectOne(`${API_URL}/issues/${issueId}/tasks`);
      req.flush(
        { message: 'Server error' },
        { status: 500, statusText: 'Internal Server Error' }
      );

      await expectAsync(promise).toBeRejectedWithError(/Server error/);
    });

    /**
     * Maps backend conflict errors correctly.
     */
    it('should map backend error messages correctly', async () => {
      const taskId = 'task-123';

      const promise = service.deleteTask(taskId);

      const req = httpMock.expectOne(`${API_URL}/tasks/${taskId}`);
      req.flush(
        { message: 'Cannot delete task in progress' },
        { status: 409, statusText: 'Conflict' }
      );

      await expectAsync(promise).toBeRejectedWithError('Cannot delete task in progress');
    });
  });

  /**
   * ================================
   * EDGE CASES
   * ================================
   */
  describe('Edge Cases', () => {
    /**
     * Handles empty task list.
     */
    it('should handle empty tasks array', async () => {
      const issueId = 'issue-empty';

      const promise = service.getTasksByIssue(issueId);

      const req = httpMock.expectOne(`${API_URL}/issues/${issueId}/tasks`);
      req.flush({ success: true, data: [] });

      const result = await promise;
      expect(result).toEqual([]);
      expect(result.length).toBe(0);
    });

    /**
     * Handles optional task description.
     */
    it('should handle optional description', async () => {
      const issueId = 'issue-123';
      const taskData = {
        title: 'Task without description',
        priority: 'low',
      };

      const mockTask: Task = {
        _id: 'task-1',
        title: taskData.title,
        status: 'todo',
        priority: 'low',
        issue: issueId,
        project: 'project-1',
        description: undefined,
      } as Task;

      const promise = service.createTask(issueId, taskData);

      const req = httpMock.expectOne(`${API_URL}/issues/${issueId}/tasks`);
      req.flush({ success: true, data: mockTask });

      const result = await promise;
      expect(result.description).toBeUndefined();
    });

    /**
     * Handles tasks with due date.
     */
    it('should handle task with due date', async () => {
      const issueId = 'issue-123';
      const dueDate = '2024-12-31';
      const taskData = {
        title: 'Task with due date',
        priority: 'high',
        dueDate: dueDate,
      };

      const mockTask: Task = {
        _id: 'task-1',
        ...taskData,
        status: 'todo',
        issue: issueId,
        project: 'project-1',
      } as Task;

      const promise = service.createTask(issueId, taskData);

      const req = httpMock.expectOne(`${API_URL}/issues/${issueId}/tasks`);
      req.flush({ success: true, data: mockTask });

      const result = await promise;
      expect(result.dueDate).toBe(dueDate);
    });

    /**
     * Handles tasks without assigned user.
     */
    it('should handle task without assigned user', async () => {
      const taskId = 'task-123';

      const mockTask: Task = {
        _id: taskId,
        title: 'Unassigned Task',
        status: 'todo',
        priority: 'medium',
        issue: 'issue-1',
        project: 'project-1',
        assignedTo: undefined,
      } as Task;

      const promise = service.getTaskById(taskId);

      const req = httpMock.expectOne(`${API_URL}/tasks/${taskId}`);
      req.flush({ success: true, data: mockTask });

      const result = await promise;
      expect(result.assignedTo).toBeUndefined();
    });

    /**
     * Handles populated issue object instead of simple ID.
     */
    it('should handle populated issue object', async () => {
      const taskId = 'task-123';

      const mockTask: Task = {
        _id: taskId,
        title: 'Task with populated issue',
        status: 'todo',
        priority: 'medium',
        project: 'project-1',
        issue: {
          _id: 'issue-1',
          title: 'Parent Issue',
          status: 'in_progress',
          issueNumber: 5,
        },
      } as Task;

      const promise = service.getTaskById(taskId);

      const req = httpMock.expectOne(`${API_URL}/tasks/${taskId}`);
      req.flush({ success: true, data: mockTask });

      const result = await promise;
      expect(typeof result.issue).toBe('object');
      expect((result.issue as any).title).toBe('Parent Issue');
    });
  });
});
