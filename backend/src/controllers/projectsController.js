import Project from "../models/projectsModel.js";
import Issue from "../models/issuesModel.js";
import Task from "../models/tasksModel.js";

// Get all projects (with filters and populate)
export async function getAllProjects(userId = null, filters = {}) {
  try {
    let query = {};

    // Filtrer par propriétaire ou membre
    if (userId) {
      query = {
        $or: [{ owner: userId }, { "members.user": userId }],
      };
    }

    // Filtres additionnels (status, tags)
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

// Get project by Id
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

// Add a new project, returns the added project
export async function addProject(body, ownerId) {
  try {
    // Créer le projet avec le owner (sans l'ajouter aux members)
    const projectData = {
      ...body,
      owner: ownerId,
      members: [], // Le owner n'est pas membre, juste propriétaire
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

// Update an existing project
export async function updateProject(id, updateData, userId) {
  try {
    const project = await Project.findById(id);

    if (!project) {
      return { success: false, message: "Project not found" };
    }

    // Vérifier que l'utilisateur est le owner
    if (project.owner.toString() !== userId.toString()) {
      return {
        success: false,
        message: "Only the project owner can update the project",
      };
    }

    // Filtrer les champs non modifiables
    const allowedFields = ["name", "description", "status", "tags"];
    const filteredData = {};

    allowedFields.forEach((field) => {
      if (updateData[field] !== undefined) {
        filteredData[field] = updateData[field];
      }
    });

    // Remettre test à false car le projet a été modifié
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

// Remove an existing project
export async function removeProject(id, userId) {
  try {
    const project = await Project.findById(id);

    if (!project) {
      return { success: false, message: "Project not found" };
    }

    // Vérifier que l'utilisateur est le owner
    if (project.owner.toString() !== userId.toString()) {
      return {
        success: false,
        message: "Only the project owner can delete the project",
      };
    }

    // Supprimer les tâches et issues associées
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

// Add a member to a project
export async function addMember(projectId, userId, requesterId) {
  try {
    const project = await Project.findById(projectId);

    if (!project) {
      return { success: false, message: "Project not found" };
    }

    // Vérifier que l'utilisateur qui fait la requête est le owner
    if (project.owner.toString() !== requesterId.toString()) {
      return {
        success: false,
        message: "Only the project owner can add members",
      };
    }

    // Vérifier si le membre existe déjà
    const existingMember = project.members.find(
      (m) => m.user.toString() === userId.toString(),
    );

    if (existingMember) {
      return { success: false, message: "User is already a member" };
    }

    // Ajouter le membre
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

// Remove a member from a project
export async function removeMember(projectId, userId, requesterId) {
  try {
    const project = await Project.findById(projectId);

    if (!project) {
      return { success: false, message: "Project not found" };
    }

    // Vérifier que l'utilisateur qui fait la requête est le owner ou si c'est lui même qui se retire
    if (
      project.owner.toString() !== requesterId.toString() &&
      userId.toString() !== requesterId.toString()
    ) {
      return {
        success: false,
        message: "Only the project owner can remove members",
      };
    }

    // Empêcher la suppression du owner
    if (project.owner.toString() === userId.toString()) {
      return { success: false, message: "Cannot remove the project owner" };
    }

    // Retirer le membre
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

// Update test status
export async function updateTestStatus(projectId, testStatus, userId) {
  try {
    const project = await Project.findById(projectId);

    if (!project) {
      return { success: false, message: "Project not found" };
    }

    // Vérifier que l'utilisateur est UNIQUEMENT le owner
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

// Update documentation
export async function updateDocumentation(projectId, documentation, userId) {
  try {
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
        message: "Only the project owner or members can update documentation",
      };
    }

    // Mettre à jour la documentation
    if (documentation.user !== undefined) {
      project.documentation.user = documentation.user;
    }
    if (documentation.admin !== undefined) {
      project.documentation.admin = documentation.admin;
    }
    if (documentation.dev !== undefined) {
      project.documentation.dev = documentation.dev;
    }

    // Remettre test à false car la documentation a été modifiée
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
