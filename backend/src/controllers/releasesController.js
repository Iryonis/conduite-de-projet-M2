import Release from "../models/releaseModel.js";
import Project from "../models/projectsModel.js";

// Validation du format de version (V ou V suivi de chiffres et points, ex: V1.0.0 ou v2 ou v10.2) ( max 2 points )
function isValidVersionFormat(version) {
  const versionRegex = /^[vV]\d+(\.\d+){0,2}$/;
  return versionRegex.test(version);
}

// Get all releases for a project
export async function getProjectReleases(projectId, userId, filters = {}) {
  try {
    // Vérifier que l'utilisateur a accès au projet
    const project = await Project.findById(projectId);
    if (!project) {
      return { success: false, message: "Project not found" };
    }

    // Vérifier que l'utilisateur est owner ou membre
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

    // Filtres additionnels
    if (filters.version) query.version = filters.version;

    // Construire le tri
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

// Get release by ID
export async function getReleaseById(releaseId, userId) {
  try {
    const release = await Release.findById(releaseId)
      .populate("createdBy", "name email")
      .populate("project", "name");

    if (!release) {
      return { success: false, message: "Release not found" };
    }

    // Vérifier l'accès au projet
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

// Create a new release
export async function createRelease(body, userId) {
  try {
    const { projectId, version, title, description, url } = body;

    // Valider le format de la version
    if (!isValidVersionFormat(version)) {
      return {
        success: false,
        message: "Invalid version format. Expected format: V1.0.0 or v1.0.0",
      };
    }

    // Vérifier que le projet existe
    const project = await Project.findById(projectId);
    if (!project) {
      return { success: false, message: "Project not found" };
    }

    // Vérifier que l'utilisateur est owner ou membre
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

    // Vérifier que la version n'existe pas déjà pour ce projet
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

    // Remettre test à false car une release a été créée
    await Project.findByIdAndUpdate(projectId, { test: false });

    return { success: true, data: populatedRelease };
  } catch (err) {
    return {
      success: false,
      message: "Error creating release: " + err.message,
    };
  }
}

// Update a release
export async function updateRelease(releaseId, updateData, userId) {
  try {
    const release = await Release.findById(releaseId);

    if (!release) {
      return { success: false, message: "Release not found" };
    }

    // Vérifier l'accès au projet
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

    // Filtrer les champs modifiables
    const allowedFields = ["version", "title", "description", "url"];
    const filteredData = {};

    allowedFields.forEach((field) => {
      if (updateData[field] !== undefined) {
        filteredData[field] = updateData[field];
      }
    });

    // Si la version change, vérifier le format et qu'elle n'existe pas déjà
    if (filteredData.version && filteredData.version !== release.version) {
      // Valider le format de la nouvelle version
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

    // Remettre test à false car une release a été modifiée
    await Project.findByIdAndUpdate(release.project, { test: false });

    return { success: true, data: updatedRelease };
  } catch (err) {
    return {
      success: false,
      message: "Error updating release: " + err.message,
    };
  }
}

// Delete a release
export async function deleteRelease(releaseId, userId) {
  try {
    const release = await Release.findById(releaseId);

    if (!release) {
      return { success: false, message: "Release not found" };
    }

    // Vérifier l'accès au projet
    const project = await Project.findById(release.project);
    const isOwner = project.owner.toString() === userId.toString();

    if (!isOwner) {
      return {
        success: false,
        message: "Only the project owner can delete releases",
      };
    }

    await Release.findByIdAndDelete(releaseId);

    // Remettre test à false car une release a été supprimée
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
