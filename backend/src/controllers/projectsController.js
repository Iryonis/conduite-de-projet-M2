/**
 * @fileoverview Project controller module
 * Handles all project-related operations including CRUD operations,
 * member management, test status updates, and documentation updates.
 * Implements ownership and membership-based access control.
 */

import Project from "../models/projectsModel.js";
import Issue from "../models/issuesModel.js";
import Task from "../models/tasksModel.js";

/**
 * Retrieves all projects with optional filtering and population of user data
 * @param {string|null} userId - User ID to filter by ownership or membership
 * @param {Object} filters - Additional filters (status, tags)
 * @returns {Promise<Object>} Result object with success flag, data array, and total count
 */
export async function getAllProjects(userId = null, filters = {}) {
  try {
    let query = {};

    // Filter by owner or member
    if (userId) {
      query = {
        $or: [{ owner: userId }, { "members.user": userId }],
      };
    }

    // Additional filters (status, tags)
    if (filters.status) query.status = filters.status;
    if (filters.tags) query.tags = { $in: filters.tags };

    const projects = await Project.find(query)
      .populate("owner", "name email")
      .populate("members.user", "name email")
      .sort({ updatedAt: -1 });

    return {
      success: true,
      data: projects,
      total: projects.length,
    };
  } catch (err) {
    return { success: false, message: "Projects not found: " + err.message };
  }
}

/**
 * Retrieves a single project by its ID with populated user data
 * @param {string} id - Project ID (MongoDB ObjectId)
 * @returns {Promise<Object>} Result object with success flag and project data
 */
export async function getProjectById(id) {
  try {
    const project = await Project.findById(id)
      .populate("owner", "name email")
      .populate("members.user", "name email");

    if (project) {
      return { success: true, data: project };
    } else {
      return { success: false, message: "Project not found" };
    }
  } catch (err) {
    return {
      success: false,
      message: "Error retrieving project: " + err.message,
    };
  }
}

/**
 * Creates a new project with the specified owner
 * @param {Object} body - Project data (name, description, status, tags)
 * @param {string} ownerId - Owner's user ID
 * @returns {Promise<Object>} Result object with success flag and created project data
 */
export async function addProject(body, ownerId) {
  try {
    // Create project with owner (without adding them to members)
    const projectData = {
      ...body,
      owner: ownerId,
      members: [], // Owner is not a member, only the proprietor
    };

    const project = await Project.create(projectData);
    const populatedProject = await Project.findById(project._id)
      .populate("owner", "name email")
      .populate("members.user", "name email");

    return { success: true, data: populatedProject };
  } catch (err) {
    return { success: false, message: "Error adding project: " + err.message };
  }
}

/**
 * Updates an existing project (owner only)
 * Automatically resets test status to false when project is modified
 * @param {string} id - Project ID
 * @param {Object} updateData - Fields to update (name, description, status, tags)
 * @param {string} userId - ID of user making the request (must be owner)
 * @returns {Promise<Object>} Result object with success flag and updated project data
 */
export async function updateProject(id, updateData, userId) {
  try {
    const project = await Project.findById(id);

    if (!project) {
      return { success: false, message: "Project not found" };
    }

    // Verify that the user is the owner
    if (project.owner.toString() !== userId.toString()) {
      return {
        success: false,
        message: "Only the project owner can update the project",
      };
    }

    // Filter non-updatable fields
    const allowedFields = ["name", "description", "status", "tags"];
    const filteredData = {};

    allowedFields.forEach((field) => {
      if (updateData[field] !== undefined) {
        filteredData[field] = updateData[field];
      }
    });

    // Reset test status to false because the project has been modified
    filteredData.test = false;

    const updatedProject = await Project.findByIdAndUpdate(id, filteredData, {
      new: true,
      runValidators: true,
    })
      .populate("owner", "name email")
      .populate("members.user", "name email");

    return { success: true, data: updatedProject };
  } catch (err) {
    return {
      success: false,
      message: "Error updating project: " + err.message,
    };
  }
}

/**
 * Deletes a project and all associated issues and tasks (owner only)
 * @param {string} id - Project ID
 * @param {string} userId - ID of user making the request (must be owner)
 * @returns {Promise<Object>} Result object with success flag and deleted project data
 */
export async function removeProject(id, userId) {
  try {
    const project = await Project.findById(id);

    if (!project) {
      return { success: false, message: "Project not found" };
    }

    // Verify that the user is the owner
    if (project.owner.toString() !== userId.toString()) {
      return {
        success: false,
        message: "Only the project owner can delete the project",
      };
    }

    // Delete associated tasks and issues
    await Task.deleteMany({ project: id });
    await Issue.deleteMany({ project: id });

    await Project.findByIdAndDelete(id);

    return {
      success: true,
      message: "Project deleted successfully",
      data: project,
    };
  } catch (err) {
    return {
      success: false,
      message: "Error removing project: " + err.message,
    };
  }
}

/**
 * Adds a member to a project (owner only)
 * @param {string} projectId - Project ID
 * @param {string} userId - User ID to add as member
 * @param {string} requesterId - ID of user making the request (must be owner)
 * @returns {Promise<Object>} Result object with success flag and updated project data
 */
export async function addMember(projectId, userId, requesterId) {
  try {
    const project = await Project.findById(projectId);

    if (!project) {
      return { success: false, message: "Project not found" };
    }

    // Verify that the requesting user is the owner
    if (project.owner.toString() !== requesterId.toString()) {
      return {
        success: false,
        message: "Only the project owner can add members",
      };
    }

    // Check if the member already exists
    const existingMember = project.members.find(
      (m) => m.user.toString() === userId.toString(),
    );

    if (existingMember) {
      return { success: false, message: "User is already a member" };
    }

    // Add the member
    project.members.push({
      user: userId,
      joinedAt: new Date(),
    });

    await project.save();

    const updatedProject = await Project.findById(projectId)
      .populate("owner", "name email")
      .populate("members.user", "name email");

    return { success: true, data: updatedProject };
  } catch (err) {
    return { success: false, message: "Error adding member: " + err.message };
  }
}

/**
 * Removes a member from a project (owner only, or member removing themselves)
 * @param {string} projectId - Project ID
 * @param {string} userId - User ID to remove from members
 * @param {string} requesterId - ID of user making the request
 * @returns {Promise<Object>} Result object with success flag and updated project data
 */
export async function removeMember(projectId, userId, requesterId) {
  try {
    const project = await Project.findById(projectId);

    if (!project) {
      return { success: false, message: "Project not found" };
    }

    // Verify that the requesting user is the owner or removing themselves
    if (
      project.owner.toString() !== requesterId.toString() &&
      userId.toString() !== requesterId.toString()
    ) {
      return {
        success: false,
        message: "Only the project owner can remove members",
      };
    }

    // Prevent removing the owner
    if (project.owner.toString() === userId.toString()) {
      return { success: false, message: "Cannot remove the project owner" };
    }

    // Remove the member
    project.members = project.members.filter(
      (m) => m.user.toString() !== userId.toString(),
    );

    await project.save();

    const updatedProject = await Project.findById(projectId)
      .populate("owner", "name email")
      .populate("members.user", "name email");

    return { success: true, data: updatedProject };
  } catch (err) {
    return { success: false, message: "Error removing member: " + err.message };
  }
}

/**
 * Updates the test status of a project (owner only)
 * @param {string} projectId - Project ID
 * @param {boolean} testStatus - New test status value
 * @param {string} userId - ID of user making the request (must be owner)
 * @returns {Promise<Object>} Result object with success flag and updated project data
 */
export async function updateTestStatus(projectId, testStatus, userId) {
  try {
    const project = await Project.findById(projectId);

    if (!project) {
      return { success: false, message: "Project not found" };
    }

    // Verify that the user is ONLY the owner
    const isOwner = project.owner.toString() === userId.toString();

    if (!isOwner) {
      return {
        success: false,
        message: "Only the project owner can update test status",
      };
    }

    project.test = testStatus;
    await project.save();

    const updatedProject = await Project.findById(projectId)
      .populate("owner", "name email")
      .populate("members.user", "name email");

    return { success: true, data: updatedProject };
  } catch (err) {
    return {
      success: false,
      message: "Error updating test status: " + err.message,
    };
  }
}

/**
 * Updates project documentation fields (owner and members)
 * Automatically resets test status to false when documentation is modified
 * @param {string} projectId - Project ID
 * @param {Object} documentation - Documentation object with optional user, admin, and dev fields
 * @param {string} userId - ID of user making the request (must be owner or member)
 * @returns {Promise<Object>} Result object with success flag and updated project data
 */
export async function updateDocumentation(projectId, documentation, userId) {
  try {
    const project = await Project.findById(projectId);

    if (!project) {
      return { success: false, message: "Project not found" };
    }

    // Verify that the user is owner or member
    const isMember = project.members.some(
      (m) => m.user.toString() === userId.toString(),
    );
    const isOwner = project.owner.toString() === userId.toString();

    if (!isOwner && !isMember) {
      return {
        success: false,
        message: "Only the project owner or members can update documentation",
      };
    }

    // Update documentation
    if (documentation.user !== undefined) {
      project.documentation.user = documentation.user;
    }
    if (documentation.admin !== undefined) {
      project.documentation.admin = documentation.admin;
    }
    if (documentation.dev !== undefined) {
      project.documentation.dev = documentation.dev;
    }

    // Reset test status to false because documentation has been modified
    project.test = false;

    await project.save();

    const updatedProject = await Project.findById(projectId)
      .populate("owner", "name email")
      .populate("members.user", "name email");

    return { success: true, data: updatedProject };
  } catch (err) {
    return {
      success: false,
      message: "Error updating documentation: " + err.message,
    };
  }
}
