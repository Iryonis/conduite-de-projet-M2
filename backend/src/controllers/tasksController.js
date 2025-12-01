/**
 * @fileoverview Task controller module
 * Handles all task-related operations including CRUD operations, assignment,
 * status management (open/close/reopen), and filtering.
 * Implements project membership-based access control and maintains project statistics.
 */

import Task from "../models/tasksModel.js";
import Issue from "../models/issuesModel.js";
import Project from "../models/projectsModel.js";

/**
 * Creates a new task in an issue (members and owner only)
 * @param {Object} body - Task data (issueId, title, description, priority, assignedTo, dueDate)
 * @param {string} userId - ID of user creating the task
 * @returns {Promise<Object>} Result object with success flag and created task data
 */
export async function createTask(body, userId) {
  try {
    const { issueId, title, description, priority, assignedTo, dueDate } = body;

    // Verify that the issue exists
    const issue = await Issue.findById(issueId).populate("project");
    if (!issue) {
      return { success: false, message: "Issue not found" };
    }

    const project = issue.project;

    // Verify that the user is a member of the project
    const isMember =
      project.members.some((m) => m.user.toString() === userId.toString()) ||
      project.owner.toString() === userId.toString();

    if (!isMember) {
      return {
        success: false,
        message: "You must be a member of the project to create a task",
      };
    }

    // Create the task
    const taskData = {
      title,
      description,
      issue: issueId,
      project: project._id,
      createdBy: userId,
      status: "todo",
    };

    if (priority) taskData.priority = priority;
    if (assignedTo) taskData.assignedTo = assignedTo;
    if (dueDate) taskData.dueDate = dueDate;

    const task = await Task.create(taskData);

    const populatedTask = await Task.findById(task._id)
      .populate("issue", "title issueNumber")
      .populate("project", "name")
      .populate("assignedTo", "name email")
      .populate("createdBy", "name email");

    // Update project statistics (count the new task)
    try {
      project.stats.tasksCount = (project.stats.tasksCount || 0) + 1;
      if (!project.tasks) project.tasks = [];
      project.tasks.push(task._id);
      // Reset test status to false because a task was created
      project.test = false;
      await project.save();
    } catch (e) {
      // Don't block task creation if project update fails
      // but log the error and return a warning
      console.error("Failed updating project stats after task creation:", e);
      return {
        success: true,
        data: populatedTask,
        warning:
          "Task created but failed to update project stats: " + e.message,
      };
    }

    return { success: true, data: populatedTask };
  } catch (err) {
    return { success: false, message: "Error creating task: " + err.message };
  }
}

/**
 * Updates an existing task (members and owner only)
 * Automatically resets project test status when task is modified
 * @param {string} taskId - Task ID
 * @param {Object} updateData - Fields to update (title, description, priority, status, assignedTo, dueDate)
 * @param {string} userId - ID of user making the request
 * @returns {Promise<Object>} Result object with success flag and updated task data
 */
export async function updateTask(taskId, updateData, userId) {
  try {
    const task = await Task.findById(taskId).populate("project");

    if (!task) {
      return { success: false, message: "Task not found" };
    }

    // Verify that the user is a member of the project
    const project = task.project;
    const isMember =
      project.members.some((m) => m.user.toString() === userId.toString()) ||
      project.owner.toString() === userId.toString();

    if (!isMember) {
      return {
        success: false,
        message: "You must be a member of the project to update this task",
      };
    }

    // Filter updatable fields
    const allowedFields = [
      "title",
      "description",
      "priority",
      "status",
      "assignedTo",
      "dueDate",
    ];
    const filteredData = {};

    allowedFields.forEach((field) => {
      if (updateData[field] !== undefined) {
        filteredData[field] = updateData[field];
      }
    });

    const updatedTask = await Task.findByIdAndUpdate(taskId, filteredData, {
      new: true,
      runValidators: true,
    })
      .populate("issue", "title issueNumber")
      .populate("project", "name")
      .populate("assignedTo", "name email")
      .populate("createdBy", "name email");

    // If status changed, update completed tasks counter
    if (
      filteredData.status !== undefined &&
      filteredData.status !== task.status
    ) {
      const wasDone = task.status === "done";
      const nowDone = filteredData.status === "done";
      let inc = 0;
      if (!wasDone && nowDone) inc = 1;
      else if (wasDone && !nowDone) inc = -1;

      if (inc !== 0) {
        try {
          await Project.findByIdAndUpdate(task.project._id, {
            $inc: { "stats.closedTasksCount": inc },
          });
        } catch (e) {
          // Don't block main update if stats update fails
          console.error("Failed updating project closedTasksCount:", e);
        }
      }
    }

    // Reset test status to false because the task was modified
    await Project.findByIdAndUpdate(task.project._id, { test: false });

    return { success: true, data: updatedTask };
  } catch (err) {
    return { success: false, message: "Error updating task: " + err.message };
  }
}

/**
 * Deletes a task and updates project statistics (members and owner only)
 * @param {string} taskId - Task ID
 * @param {string} userId - ID of user making the request
 * @returns {Promise<Object>} Result object with success flag and confirmation message
 */
export async function deleteTask(taskId, userId) {
  try {
    const task = await Task.findById(taskId).populate("project");

    if (!task) {
      return { success: false, message: "Task not found" };
    }

    // Verify that the user is a member of the project
    const project = task.project;
    const isMember =
      project.members.some((m) => m.user.toString() === userId.toString()) ||
      project.owner.toString() === userId.toString();

    if (!isMember) {
      return {
        success: false,
        message: "You must be a member of the project to delete this task",
      };
    }

    await Task.findByIdAndDelete(taskId);

    // Update project statistics and remove reference
    try {
      await Project.findByIdAndUpdate(project._id, {
        $inc: {
          "stats.tasksCount": -1,
          "stats.closedTasksCount": task.status === "done" ? -1 : 0,
        },
        $pull: { tasks: task._id },
        test: false, // Reset test status to false because a task was deleted
      });
    } catch (e) {
      // Don't block deletion if stats update fails
      console.error("Failed updating project stats after task deletion:", e);
    }

    return { success: true, message: "Task deleted successfully" };
  } catch (err) {
    return { success: false, message: "Error deleting task: " + err.message };
  }
}

/**
 * Retrieves all tasks for an issue with optional filtering and sorting (members and owner only)
 * @param {string} issueId - Issue ID
 * @param {string} userId - ID of user making the request
 * @param {Object} filters - Optional filters (status, assignedTo, priority, createdBy, sortBy, order)
 * @returns {Promise<Object>} Result object with success flag, data array, and total count
 */
export async function getIssueTasks(issueId, userId, filters = {}) {
  try {
    // Verify that the issue exists
    const issue = await Issue.findById(issueId).populate("project");
    if (!issue) {
      return { success: false, message: "Issue not found" };
    }

    const project = issue.project;

    // Verify that the user is a member of the project
    const isMember =
      project.members.some((m) => m.user.toString() === userId.toString()) ||
      project.owner.toString() === userId.toString();

    if (!isMember) {
      return {
        success: false,
        message: "You must be a member of the project to view its tasks",
      };
    }

    // Build query with filters
    let query = { issue: issueId };

    // Filter by status
    if (filters.status) {
      query.status = filters.status;
    }

    // Filter by assignee
    if (filters.assignedTo) {
      query.assignedTo = filters.assignedTo;
    }

    // Filter by priority
    if (filters.priority) {
      query.priority = filters.priority;
    }

    // Filter by creator
    if (filters.createdBy) {
      query.createdBy = filters.createdBy;
    }

    // Build sort options
    let sortOptions = {};
    if (filters.sortBy) {
      switch (filters.sortBy) {
        case "date":
          sortOptions = { createdAt: filters.order === "asc" ? 1 : -1 };
          break;
        case "title":
          sortOptions = { title: filters.order === "asc" ? 1 : -1 };
          break;
        case "status":
          sortOptions = { status: filters.order === "asc" ? 1 : -1 };
          break;
        case "priority":
          sortOptions = { priority: filters.order === "asc" ? 1 : -1 };
          break;
        case "dueDate":
          sortOptions = { dueDate: filters.order === "asc" ? 1 : -1 };
          break;
        default:
          sortOptions = { createdAt: -1 };
      }
    } else {
      sortOptions = { createdAt: -1 };
    }

    const tasks = await Task.find(query)
      .populate("assignedTo", "name email")
      .populate("createdBy", "name email")
      .sort(sortOptions);

    return {
      success: true,
      data: tasks,
      total: tasks.length,
    };
  } catch (err) {
    return {
      success: false,
      message: "Error retrieving tasks: " + err.message,
    };
  }
}

/**
 * Retrieves a single task by ID (members and owner only)
 * @param {string} taskId - Task ID
 * @param {string} userId - ID of user making the request
 * @returns {Promise<Object>} Result object with success flag and task data
 */
export async function getTaskById(taskId, userId) {
  try {
    const task = await Task.findById(taskId)
      .populate("issue", "title issueNumber")
      .populate("project", "name")
      .populate("assignedTo", "name email")
      .populate("createdBy", "name email");

    if (!task) {
      return { success: false, message: "Task not found" };
    }

    // Verify that the user is a member of the project
    const project = await Project.findById(task.project._id);
    const isMember =
      project.members.some((m) => m.user.toString() === userId.toString()) ||
      project.owner.toString() === userId.toString();

    if (!isMember) {
      return {
        success: false,
        message: "You must be a member of the project to view this task",
      };
    }

    return { success: true, data: task };
  } catch (err) {
    return {
      success: false,
      message: "Error retrieving task: " + err.message,
    };
  }
}

/**
 * Closes a task (sets status to "done") and updates project statistics (members and owner only)
 * @param {string} taskId - Task ID
 * @param {string} userId - ID of user making the request
 * @returns {Promise<Object>} Result object with success flag and updated task data
 */
export async function closeTask(taskId, userId) {
  try {
    const task = await Task.findById(taskId).populate("project");

    if (!task) {
      return { success: false, message: "Task not found" };
    }

    // Verify that the user is a member of the project
    const project = task.project;
    const isMember =
      project.members.some((m) => m.user.toString() === userId.toString()) ||
      project.owner.toString() === userId.toString();

    if (!isMember) {
      return {
        success: false,
        message: "You must be a member of the project to close this task",
      };
    }

    // Check if the task is not already closed
    if (task.status === "done") {
      return { success: false, message: "Task is already done" };
    }

    // Update the task
    task.status = "done";
    await task.save();

    // Update project statistics
    try {
      await Project.findByIdAndUpdate(task.project._id, {
        $inc: { "stats.closedTasksCount": 1 },
        test: false, // Reset test status to false because a task was closed
      });
    } catch (e) {
      console.error("Failed updating project stats after closing task:", e);
    }

    const updatedTask = await Task.findById(taskId)
      .populate("issue", "title issueNumber")
      .populate("project", "name")
      .populate("assignedTo", "name email")
      .populate("createdBy", "name email");

    return { success: true, data: updatedTask };
  } catch (err) {
    return { success: false, message: "Error closing task: " + err.message };
  }
}

/**
 * Reopens a closed task (sets status to "todo") and updates project statistics (members and owner only)
 * @param {string} taskId - Task ID
 * @param {string} userId - ID of user making the request
 * @returns {Promise<Object>} Result object with success flag and updated task data
 */
export async function reopenTask(taskId, userId) {
  try {
    const task = await Task.findById(taskId).populate("project");

    if (!task) {
      return { success: false, message: "Task not found" };
    }

    // Verify that the user is a member of the project
    const project = task.project;
    const isMember =
      project.members.some((m) => m.user.toString() === userId.toString()) ||
      project.owner.toString() === userId.toString();

    if (!isMember) {
      return {
        success: false,
        message: "You must be a member of the project to reopen this task",
      };
    }

    // Check if the task is not already open
    if (task.status !== "done") {
      return { success: false, message: "Task is not done" };
    }

    // Update the task
    task.status = "todo";
    await task.save();

    // Update project statistics
    try {
      await Project.findByIdAndUpdate(task.project._id, {
        $inc: { "stats.closedTasksCount": -1 },
        test: false, // Reset test status to false because a task was reopened
      });
    } catch (e) {
      console.error("Failed updating project stats after reopening task:", e);
    }

    const updatedTask = await Task.findById(taskId)
      .populate("issue", "title issueNumber")
      .populate("project", "name")
      .populate("assignedTo", "name email")
      .populate("createdBy", "name email");

    return { success: true, data: updatedTask };
  } catch (err) {
    return { success: false, message: "Error reopening task: " + err.message };
  }
}

/**
 * Unassigns a task from its current assignee (members and owner only)
 * @param {string} taskId - Task ID
 * @param {string} userId - ID of user making the request
 * @returns {Promise<Object>} Result object with success flag and updated task data
 */
export async function unassignTask(taskId, userId) {
  try {
    const task = await Task.findById(taskId).populate("project");

    if (!task) {
      return { success: false, message: "Task not found" };
    }

    // Verify that the user is a member of the project
    const project = task.project;
    const isMember =
      project.members.some((m) => m.user.toString() === userId.toString()) ||
      project.owner.toString() === userId.toString();

    if (!isMember) {
      return {
        success: false,
        message: "You must be a member of the project to unassign this task",
      };
    }

    // Check if the task is assigned
    if (!task.assignedTo) {
      return { success: false, message: "Task is not assigned to anyone" };
    }

    // Unassign the task
    task.assignedTo = null;
    await task.save();

    // Reset test status to false because the task was modified
    await Project.findByIdAndUpdate(task.project._id, { test: false });

    const updatedTask = await Task.findById(taskId)
      .populate("issue", "title issueNumber")
      .populate("project", "name")
      .populate("assignedTo", "name email")
      .populate("createdBy", "name email");

    return { success: true, data: updatedTask };
  } catch (err) {
    return {
      success: false,
      message: "Error unassigning task: " + err.message,
    };
  }
}
