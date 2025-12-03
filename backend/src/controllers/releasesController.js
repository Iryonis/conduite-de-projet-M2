/**
 * @fileoverview Release controller module
 * Handles all release/version-related operations including CRUD operations.
 * Implements project membership-based access control and version format validation.
 * Version format must follow pattern: V1.0.0 or v1.0.0
 */

import Release from "../models/releaseModel.js";
import Project from "../models/projectsModel.js";

/**
 * Validates version format (V1.0.0 or v1.0.0)
 * @param {string} version - Version string to validate
 * @returns {boolean} True if format is valid
 */
function isValidVersionFormat(version) {
  const versionRegex = /^[vV]\d+(\.\d+)*$/;
  return versionRegex.test(version);
}

/**
 * Retrieves all releases for a project with optional filtering and sorting (members and owner only)
 * @param {string} projectId - Project ID
 * @param {string} userId - ID of user making the request
 * @param {Object} filters - Optional filters (version, sortBy, order)
 * @returns {Promise<Object>} Result object with success flag, data array, and total count
 */
export async function getProjectReleases(projectId, userId, filters = {}) {
  try {
    // Verify that the user has access to the project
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
        message: "You don't have access to this project",
      };
    }

    let query = { project: projectId };

    // Additional filters
    if (filters.version) query.version = filters.version;

    // Build sort options
    let sortOptions = {};
    const sortBy = filters.sortBy || "date";
    const order = filters.order === "asc" ? 1 : -1;

    if (sortBy === "date") sortOptions.createdAt = order;
    else if (sortBy === "version") sortOptions.version = order;
    else if (sortBy === "title") sortOptions.title = order;

    const releases = await Release.find(query)
      .populate("createdBy", "name email")
      .populate("project", "name")
      .sort(sortOptions);

    return {
      success: true,
      data: releases,
      total: releases.length,
    };
  } catch (err) {
    return {
      success: false,
      message: "Error fetching releases: " + err.message,
    };
  }
}

/**
 * Retrieves a single release by ID (members and owner only)
 * @param {string} releaseId - Release ID
 * @param {string} userId - ID of user making the request
 * @returns {Promise<Object>} Result object with success flag and release data
 */
export async function getReleaseById(releaseId, userId) {
  try {
    const release = await Release.findById(releaseId)
      .populate("createdBy", "name email")
      .populate("project", "name");

    if (!release) {
      return { success: false, message: "Release not found" };
    }

    // Verify access to the project
    const project = await Project.findById(release.project);
    const isMember = project.members.some(
      (m) => m.user.toString() === userId.toString(),
    );
    const isOwner = project.owner.toString() === userId.toString();

    if (!isOwner && !isMember) {
      return {
        success: false,
        message: "You don't have access to this release",
      };
    }

    return { success: true, data: release };
  } catch (err) {
    return {
      success: false,
      message: "Error retrieving release: " + err.message,
    };
  }
}

/**
 * Creates a new release for a project (members and owner only)
 * Validates version format and ensures version uniqueness per project
 * @param {Object} body - Release data (projectId, version, title, description, url)
 * @param {string} userId - ID of user creating the release
 * @returns {Promise<Object>} Result object with success flag and created release data
 */
export async function createRelease(body, userId) {
  try {
    const { projectId, version, title, description, url } = body;

    // Validate version format
    if (!isValidVersionFormat(version)) {
      return {
        success: false,
        message: "Invalid version format. Expected format: V1.0.0 or v1.0.0",
      };
    }

    // Verify that the project exists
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
        message: "Only project owner or members can create releases",
      };
    }

    // Verify that the version doesn't already exist for this project
    const existingRelease = await Release.findOne({
      project: projectId,
      version: version,
    });

    if (existingRelease) {
      return {
        success: false,
        message: "A release with this version already exists for this project",
      };
    }

    const releaseData = {
      version,
      title,
      description,
      url,
      project: projectId,
      createdBy: userId,
    };

    const release = await Release.create(releaseData);
    const populatedRelease = await Release.findById(release._id)
      .populate("createdBy", "name email")
      .populate("project", "name");

    // Reset test status to false because a release was created
    await Project.findByIdAndUpdate(projectId, { test: false });

    return { success: true, data: populatedRelease };
  } catch (err) {
    return {
      success: false,
      message: "Error creating release: " + err.message,
    };
  }
}

/**
 * Updates an existing release (members and owner only)
 * Validates version format and uniqueness if version is being changed
 * @param {string} releaseId - Release ID
 * @param {Object} updateData - Fields to update (version, title, description, url)
 * @param {string} userId - ID of user making the request
 * @returns {Promise<Object>} Result object with success flag and updated release data
 */
export async function updateRelease(releaseId, updateData, userId) {
  try {
    const release = await Release.findById(releaseId);

    if (!release) {
      return { success: false, message: "Release not found" };
    }

    // Verify access to the project
    const project = await Project.findById(release.project);
    const isMember = project.members.some(
      (m) => m.user.toString() === userId.toString(),
    );
    const isOwner = project.owner.toString() === userId.toString();

    if (!isOwner && !isMember) {
      return {
        success: false,
        message: "Only project owner or members can update releases",
      };
    }

    // Filter updatable fields
    const allowedFields = ["version", "title", "description", "url"];
    const filteredData = {};

    allowedFields.forEach((field) => {
      if (updateData[field] !== undefined) {
        filteredData[field] = updateData[field];
      }
    });

    // If version changes, verify format and that it doesn't already exist
    if (filteredData.version && filteredData.version !== release.version) {
      // Validate new version format
      if (!isValidVersionFormat(filteredData.version)) {
        return {
          success: false,
          message: "Invalid version format. Expected format: V1.0.0 or v1.0.0",
        };
      }

      const existingRelease = await Release.findOne({
        project: release.project,
        version: filteredData.version,
      });

      if (existingRelease) {
        return {
          success: false,
          message:
            "A release with this version already exists for this project",
        };
      }
    }

    const updatedRelease = await Release.findByIdAndUpdate(
      releaseId,
      filteredData,
      {
        new: true,
        runValidators: true,
      },
    )
      .populate("createdBy", "name email")
      .populate("project", "name");

    // Reset test status to false because a release was modified
    await Project.findByIdAndUpdate(release.project, { test: false });

    return { success: true, data: updatedRelease };
  } catch (err) {
    return {
      success: false,
      message: "Error updating release: " + err.message,
    };
  }
}

/**
 * Deletes a release (owner only)
 * @param {string} releaseId - Release ID
 * @param {string} userId - ID of user making the request (must be owner)
 * @returns {Promise<Object>} Result object with success flag and confirmation message
 */
export async function deleteRelease(releaseId, userId) {
  try {
    const release = await Release.findById(releaseId);

    if (!release) {
      return { success: false, message: "Release not found" };
    }

    // Verify access to the project
    const project = await Project.findById(release.project);
    const isOwner = project.owner.toString() === userId.toString();

    if (!isOwner) {
      return {
        success: false,
        message: "Only the project owner can delete releases",
      };
    }

    await Release.findByIdAndDelete(releaseId);

    // Reset test status to false because a release was deleted
    await Project.findByIdAndUpdate(release.project, { test: false });

    return {
      success: true,
      message: "Release deleted successfully",
      data: release,
    };
  } catch (err) {
    return {
      success: false,
      message: "Error deleting release: " + err.message,
    };
  }
}
