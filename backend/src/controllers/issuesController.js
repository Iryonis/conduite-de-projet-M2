/**
 * @fileoverview Issue controller module
 * Handles all issue-related operations including CRUD operations, assignment,
 * status management (open/close/reopen), and filtering.
 * Implements project membership-based access control and maintains project statistics.
 */

import Issue from "../models/issuesModel.js";
import Project from "../models/projectsModel.js";

/**
 * Creates a new issue in a project (members and owner only)
 * Automatically assigns sequential issue numbers per project
 * @param {Object} body - Issue data (projectId, title, description, priority, labels, assignedTo)
 * @param {string} userId - ID of user creating the issue
 * @returns {Promise<Object>} Result object with success flag and created issue data
 */
export async function createIssue(body, userId) {
  try {
    const { projectId, title, description, priority, labels, assignedTo } =
      body;

    // Verify that the project exists
    const project = await Project.findById(projectId);
    if (!project) {
      return { success: false, message: "Project not found" };
    }

    // Verify that the user is a member of the project
    const isMember =
      project.members.some((m) => m.user.toString() === userId.toString()) ||
      project.owner.toString() === userId.toString();

    if (!isMember) {
      return {
        success: false,
        message: "You must be a member of the project to create an issue",
      };
    }

    // Calculate the next issue number for this project
    const lastIssue = await Issue.findOne({ project: projectId })
      .sort({ issueNumber: -1 })
      .limit(1);

    const issueNumber = lastIssue ? lastIssue.issueNumber + 1 : 1;

    // Create the issue
    const issueData = {
      title,
      description,
      project: projectId,
      issueNumber,
      createdBy: userId,
      status: "todo",
    };

    if (priority) issueData.priority = priority;
    if (labels) issueData.labels = labels;
    if (assignedTo) issueData.assignedTo = assignedTo;

    const issue = await Issue.create(issueData);

    // Update project statistics (increment total issue count)
    project.stats.issuesCount = (project.stats.issuesCount || 0) + 1;
    if (!project.issues) project.issues = [];
    project.issues.push(issue._id);
    // Reset test status to false because an issue was created
    project.test = false;
    await project.save();

    const populatedIssue = await Issue.findById(issue._id)
      .populate("project", "name")
      .populate("assignedTo", "name email")
      .populate("createdBy", "name email");

    return { success: true, data: populatedIssue };
  } catch (err) {
    return { success: false, message: "Error creating issue: " + err.message };
  }
}

/**
 * Updates an existing issue (members and owner only)
 * Automatically resets project test status when issue is modified
 * @param {string} issueId - Issue ID
 * @param {Object} updateData - Fields to update (title, description, status, priority, assignedTo, labels)
 * @param {string} userId - ID of user making the request
 * @returns {Promise<Object>} Result object with success flag and updated issue data
 */
export async function updateIssue(issueId, updateData, userId) {
  try {
    const issue = await Issue.findById(issueId).populate("project");

    if (!issue) {
      return { success: false, message: "Issue not found" };
    }

    // Verify that the user is a member of the project
    const project = issue.project;
    const isMember =
      project.members.some((m) => m.user.toString() === userId.toString()) ||
      project.owner.toString() === userId.toString();

    if (!isMember) {
      return {
        success: false,
        message: "You must be a member of the project to update this issue",
      };
    }

    // Filter updatable fields
    const allowedFields = [
      "title",
      "description",
      "status",
      "priority",
      "assignedTo",
      "labels",
    ];
    const filteredData = {};

    allowedFields.forEach((field) => {
      if (updateData[field] !== undefined) {
        filteredData[field] = updateData[field];
      }
    });

    const updatedIssue = await Issue.findByIdAndUpdate(issueId, filteredData, {
      new: true,
      runValidators: true,
    })
      .populate("project", "name")
      .populate("assignedTo", "name email")
      .populate("createdBy", "name email");

    // If status changed, update closed issues counter if necessary
    if (
      filteredData.status !== undefined &&
      filteredData.status !== issue.status
    ) {
      try {
        const wasClosed = issue.status === "done";
        const nowClosed = filteredData.status === "done";
        const incClosed = (nowClosed ? 1 : 0) - (wasClosed ? 1 : 0);

        if (incClosed !== 0) {
          await Project.findByIdAndUpdate(issue.project._id, {
            $inc: { "stats.closedIssuesCount": incClosed },
          });
        }
      } catch (e) {
        console.error("Failed updating project issue counts on update:", e);
      }
    }

    // Reset test status to false because the issue was modified
    await Project.findByIdAndUpdate(issue.project._id, { test: false });

    return { success: true, data: updatedIssue };
  } catch (err) {
    return { success: false, message: "Error updating issue: " + err.message };
  }
}

/**
 * Deletes an issue and updates project statistics (members and owner only)
 * @param {string} issueId - Issue ID
 * @param {string} userId - ID of user making the request
 * @returns {Promise<Object>} Result object with success flag and confirmation message
 */
export async function deleteIssue(issueId, userId) {
  try {
    const issue = await Issue.findById(issueId).populate("project");

    if (!issue) {
      return { success: false, message: "Issue not found" };
    }

    // Verify that the user is a member of the project
    const project = issue.project;
    const isMember =
      project.members.some((m) => m.user.toString() === userId.toString()) ||
      project.owner.toString() === userId.toString();

    if (!isMember) {
      return {
        success: false,
        message: "You must be a member of the project to delete this issue",
      };
    }

    await Issue.findByIdAndDelete(issueId);

    // Update project statistics and remove reference
    try {
      const inc = { "stats.issuesCount": -1 };
      if (issue.status === "done") inc["stats.closedIssuesCount"] = -1;

      await Project.findByIdAndUpdate(project._id, {
        $inc: inc,
        $pull: { issues: issue._id },
        test: false, // Reset test status to false because an issue was deleted
      });
    } catch (e) {
      console.error("Failed updating project stats after issue deletion:", e);
    }

    return { success: true, message: "Issue deleted successfully" };
  } catch (err) {
    return { success: false, message: "Error deleting issue: " + err.message };
  }
}

/**
 * Closes an issue and updates project statistics (members and owner only)
 * @param {string} issueId - Issue ID
 * @param {string} userId - ID of user making the request
 * @returns {Promise<Object>} Result object with success flag and updated issue data
 */
export async function closeIssue(issueId, userId) {
  try {
    const issue = await Issue.findById(issueId).populate("project");

    if (!issue) {
      return { success: false, message: "Issue not found" };
    }

    // Verify that the user is a member of the project
    const project = issue.project;
    const isMember =
      project.members.some((m) => m.user.toString() === userId.toString()) ||
      project.owner.toString() === userId.toString();

    if (!isMember) {
      return {
        success: false,
        message: "You must be a member of the project to close this issue",
      };
    }

    // Check if the issue is not already closed
    if (issue.status === "done") {
      return { success: false, message: "Issue is already done" };
    }

    // Update the issue
    issue.status = "done";
    issue.closedAt = new Date();
    await issue.save();

    // Update project statistics (increment closed issues count)
    await Project.findByIdAndUpdate(issue.project._id, {
      $inc: { "stats.closedIssuesCount": 1 },
      test: false, // Reset test status to false because an issue was closed
    });

    const updatedIssue = await Issue.findById(issueId)
      .populate("project", "name")
      .populate("assignedTo", "name email")
      .populate("createdBy", "name email");

    return { success: true, data: updatedIssue };
  } catch (err) {
    return { success: false, message: "Error closing issue: " + err.message };
  }
}

/**
 * Assigns an issue to a user (members and owner only)
 * Assigned user must also be a member of the project
 * @param {string} issueId - Issue ID
 * @param {string} assignedUserId - User ID to assign the issue to
 * @param {string} userId - ID of user making the request
 * @returns {Promise<Object>} Result object with success flag and updated issue data
 */
export async function assignIssue(issueId, assignedUserId, userId) {
  try {
    const issue = await Issue.findById(issueId).populate("project");

    if (!issue) {
      return { success: false, message: "Issue not found" };
    }

    // Verify that the user is a member of the project
    const project = issue.project;
    const isMember =
      project.members.some((m) => m.user.toString() === userId.toString()) ||
      project.owner.toString() === userId.toString();

    if (!isMember) {
      return {
        success: false,
        message: "You must be a member of the project to assign this issue",
      };
    }

    // Verify that the assigned user is a member of the project
    const isAssignedUserMember =
      project.members.some(
        (m) => m.user.toString() === assignedUserId.toString(),
      ) || project.owner.toString() === assignedUserId.toString();

    if (!isAssignedUserMember) {
      return {
        success: false,
        message: "Assigned user must be a member of the project",
      };
    }

    // Assign the issue
    issue.assignedTo = assignedUserId;
    await issue.save();

    const updatedIssue = await Issue.findById(issueId)
      .populate("project", "name")
      .populate("assignedTo", "name email")
      .populate("createdBy", "name email");

    return { success: true, data: updatedIssue };
  } catch (err) {
    return { success: false, message: "Error assigning issue: " + err.message };
  }
}

/**
 * Unassigns an issue from its current assignee (members and owner only)
 * @param {string} issueId - Issue ID
 * @param {string} userId - ID of user making the request
 * @returns {Promise<Object>} Result object with success flag and updated issue data
 */
export async function unassignIssue(issueId, userId) {
  try {
    const issue = await Issue.findById(issueId).populate("project");

    if (!issue) {
      return { success: false, message: "Issue not found" };
    }

    // Verify that the user is a member of the project
    const project = issue.project;
    const isMember =
      project.members.some((m) => m.user.toString() === userId.toString()) ||
      project.owner.toString() === userId.toString();

    if (!isMember) {
      return {
        success: false,
        message: "You must be a member of the project to unassign this issue",
      };
    }

    // Check if the issue is assigned
    if (!issue.assignedTo) {
      return { success: false, message: "Issue is not assigned to anyone" };
    }

    // Unassign the issue
    issue.assignedTo = null;
    await issue.save();

    const updatedIssue = await Issue.findById(issueId)
      .populate("project", "name")
      .populate("assignedTo", "name email")
      .populate("createdBy", "name email");

    return { success: true, data: updatedIssue };
  } catch (err) {
    return {
      success: false,
      message: "Error unassigning issue: " + err.message,
    };
  }
}

/**
 * Retrieves all issues for a project with optional filtering and sorting (members and owner only)
 * @param {string} projectId - Project ID
 * @param {string} userId - ID of user making the request
 * @param {Object} filters - Optional filters (status, assignedTo, priority, createdBy, labels, sortBy, order)
 * @returns {Promise<Object>} Result object with success flag, data array, and total count
 */
export async function getProjectIssues(projectId, userId, filters = {}) {
  try {
    // Verify that the project exists
    const project = await Project.findById(projectId);
    if (!project) {
      return { success: false, message: "Project not found" };
    }

    // Verify that the user is a member of the project
    const isMember =
      project.members.some((m) => m.user.toString() === userId.toString()) ||
      project.owner.toString() === userId.toString();

    if (!isMember) {
      return {
        success: false,
        message: "You must be a member of the project to view its issues",
      };
    }

    // Build query with filters
    let query = { project: projectId };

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

    // Filter by labels
    if (filters.labels && filters.labels.length > 0) {
      query.labels = { $in: filters.labels };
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
        case "issueNumber":
          sortOptions = { issueNumber: filters.order === "asc" ? 1 : -1 };
          break;
        case "priority":
          sortOptions = { priority: filters.order === "asc" ? 1 : -1 };
          break;
        default:
          sortOptions = { createdAt: -1 };
      }
    } else {
      sortOptions = { createdAt: -1 };
    }

    const issues = await Issue.find(query)
      .populate("assignedTo", "name email")
      .populate("createdBy", "name email")
      .sort(sortOptions);

    return {
      success: true,
      data: issues,
      total: issues.length,
    };
  } catch (err) {
    return {
      success: false,
      message: "Error retrieving issues: " + err.message,
    };
  }
}

/**
 * Retrieves a single issue by ID (members and owner only)
 * @param {string} issueId - Issue ID
 * @param {string} userId - ID of user making the request
 * @returns {Promise<Object>} Result object with success flag and issue data
 */
export async function getIssueById(issueId, userId) {
  try {
    const issue = await Issue.findById(issueId)
      .populate("project", "name")
      .populate("assignedTo", "name email")
      .populate("createdBy", "name email");

    if (!issue) {
      return { success: false, message: "Issue not found" };
    }

    // Verify that the user is a member of the project
    const project = await Project.findById(issue.project._id);
    const isMember =
      project.members.some((m) => m.user.toString() === userId.toString()) ||
      project.owner.toString() === userId.toString();

    if (!isMember) {
      return {
        success: false,
        message: "You must be a member of the project to view this issue",
      };
    }

    return { success: true, data: issue };
  } catch (err) {
    return {
      success: false,
      message: "Error retrieving issue: " + err.message,
    };
  }
}

/**
 * Reopens a closed issue and updates project statistics (members and owner only)
 * @param {string} issueId - Issue ID
 * @param {string} userId - ID of user making the request
 * @returns {Promise<Object>} Result object with success flag and updated issue data
 */
export async function reopenIssue(issueId, userId) {
  try {
    const issue = await Issue.findById(issueId).populate("project");

    if (!issue) {
      return { success: false, message: "Issue not found" };
    }

    // Verify that the user is a member of the project
    const project = issue.project;
    const isMember =
      project.members.some((m) => m.user.toString() === userId.toString()) ||
      project.owner.toString() === userId.toString();

    if (!isMember) {
      return {
        success: false,
        message: "You must be a member of the project to reopen this issue",
      };
    }

    // Check if the issue is not already open
    if (issue.status === "todo") {
      return { success: false, message: "Issue is already open" };
    }

    // Update the issue
    const wasClosedBefore = issue.status === "done";
    issue.status = "todo";
    issue.closedAt = null;
    await issue.save();

    // Update project statistics if the issue was closed
    if (wasClosedBefore) {
      await Project.findByIdAndUpdate(issue.project._id, {
        $inc: { "stats.closedIssuesCount": -1 },
        test: false, // Reset test status to false because an issue was reopened
      });
    }

    const updatedIssue = await Issue.findById(issueId)
      .populate("project", "name")
      .populate("assignedTo", "name email")
      .populate("createdBy", "name email");

    return { success: true, data: updatedIssue };
  } catch (err) {
    return { success: false, message: "Error reopening issue: " + err.message };
  }
}
