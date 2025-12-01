import Issue from "../models/issuesModel.js";
import Project from "../models/projectsModel.js";

// Créer une nouvelle issue
export async function createIssue(body, userId) {
  try {
    const { projectId, title, description, priority, labels, assignedTo } =
      body;

    // Vérifier que le projet existe
    const project = await Project.findById(projectId);
    if (!project) {
      return { success: false, message: "Project not found" };
    }

    // Vérifier que l'utilisateur est membre du projet
    const isMember =
      project.members.some((m) => m.user.toString() === userId.toString()) ||
      project.owner.toString() === userId.toString();

    if (!isMember) {
      return {
        success: false,
        message: "You must be a member of the project to create an issue",
      };
    }

    // Calculer le prochain numéro d'issue pour ce projet
    const lastIssue = await Issue.findOne({ project: projectId })
      .sort({ issueNumber: -1 })
      .limit(1);

    const issueNumber = lastIssue ? lastIssue.issueNumber + 1 : 1;

    // Créer l'issue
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

    // Mettre à jour les statistiques du projet (compteur total d'issues)
    project.stats.issuesCount = (project.stats.issuesCount || 0) + 1;
    if (!project.issues) project.issues = [];
    project.issues.push(issue._id);
    // Remettre test à false car une issue a été créée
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

// Modifier une issue
export async function updateIssue(issueId, updateData, userId) {
  try {
    const issue = await Issue.findById(issueId).populate("project");

    if (!issue) {
      return { success: false, message: "Issue not found" };
    }

    // Vérifier que l'utilisateur est membre du projet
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

    // Filtrer les champs modifiables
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

    // Si le statut a changé, mettre à jour le compteur d'issues fermées si nécessaire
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

    // Remettre test à false car l'issue a été modifiée
    await Project.findByIdAndUpdate(issue.project._id, { test: false });

    return { success: true, data: updatedIssue };
  } catch (err) {
    return { success: false, message: "Error updating issue: " + err.message };
  }
}

// Supprimer une issue
export async function deleteIssue(issueId, userId) {
  try {
    const issue = await Issue.findById(issueId).populate("project");

    if (!issue) {
      return { success: false, message: "Issue not found" };
    }

    // Vérifier que l'utilisateur est membre du projet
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

    // Mettre à jour les statistiques du projet et retirer la référence
    try {
      const inc = { "stats.issuesCount": -1 };
      if (issue.status === "done") inc["stats.closedIssuesCount"] = -1;

      await Project.findByIdAndUpdate(project._id, {
        $inc: inc,
        $pull: { issues: issue._id },
        test: false, // Remettre test à false car une issue a été supprimée
      });
    } catch (e) {
      console.error("Failed updating project stats after issue deletion:", e);
    }

    return { success: true, message: "Issue deleted successfully" };
  } catch (err) {
    return { success: false, message: "Error deleting issue: " + err.message };
  }
}

// Fermer une issue
export async function closeIssue(issueId, userId) {
  try {
    const issue = await Issue.findById(issueId).populate("project");

    if (!issue) {
      return { success: false, message: "Issue not found" };
    }

    // Vérifier que l'utilisateur est membre du projet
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

    // Vérifier si l'issue n'est pas déjà fermée
    if (issue.status === "done") {
      return { success: false, message: "Issue is already done" };
    }

    // Mettre à jour l'issue
    issue.status = "done";
    issue.closedAt = new Date();
    await issue.save();

    // Mettre à jour les statistiques du projet (incrémenter le nombre d'issues fermées)
    await Project.findByIdAndUpdate(issue.project._id, {
      $inc: { "stats.closedIssuesCount": 1 },
      test: false, // Remettre test à false car une issue a été fermée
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

// Assigner une issue à un utilisateur
export async function assignIssue(issueId, assignedUserId, userId) {
  try {
    const issue = await Issue.findById(issueId).populate("project");

    if (!issue) {
      return { success: false, message: "Issue not found" };
    }

    // Vérifier que l'utilisateur est membre du projet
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

    // Vérifier que l'utilisateur assigné est membre du projet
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

    // Assigner l'issue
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

// Désassigner une issue
export async function unassignIssue(issueId, userId) {
  try {
    const issue = await Issue.findById(issueId).populate("project");

    if (!issue) {
      return { success: false, message: "Issue not found" };
    }

    // Vérifier que l'utilisateur est membre du projet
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

    // Vérifier si l'issue est assignée
    if (!issue.assignedTo) {
      return { success: false, message: "Issue is not assigned to anyone" };
    }

    // Désassigner l'issue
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

// Récupérer les issues d'un projet avec filtres
export async function getProjectIssues(projectId, userId, filters = {}) {
  try {
    // Vérifier que le projet existe
    const project = await Project.findById(projectId);
    if (!project) {
      return { success: false, message: "Project not found" };
    }

    // Vérifier que l'utilisateur est membre du projet
    const isMember =
      project.members.some((m) => m.user.toString() === userId.toString()) ||
      project.owner.toString() === userId.toString();

    if (!isMember) {
      return {
        success: false,
        message: "You must be a member of the project to view its issues",
      };
    }

    // Construire la requête avec filtres
    let query = { project: projectId };

    // Filtre par statut
    if (filters.status) {
      query.status = filters.status;
    }

    // Filtre par assigné
    if (filters.assignedTo) {
      query.assignedTo = filters.assignedTo;
    }

    // Filtre par priorité
    if (filters.priority) {
      query.priority = filters.priority;
    }

    // Filtre par créateur
    if (filters.createdBy) {
      query.createdBy = filters.createdBy;
    }

    // Filtre par labels
    if (filters.labels && filters.labels.length > 0) {
      query.labels = { $in: filters.labels };
    }

    // Construire le tri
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

// Récupérer une issue par son ID
export async function getIssueById(issueId, userId) {
  try {
    const issue = await Issue.findById(issueId)
      .populate("project", "name")
      .populate("assignedTo", "name email")
      .populate("createdBy", "name email");

    if (!issue) {
      return { success: false, message: "Issue not found" };
    }

    // Vérifier que l'utilisateur est membre du projet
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

// Rouvrir une issue fermée
export async function reopenIssue(issueId, userId) {
  try {
    const issue = await Issue.findById(issueId).populate("project");

    if (!issue) {
      return { success: false, message: "Issue not found" };
    }

    // Vérifier que l'utilisateur est membre du projet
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

    // Vérifier si l'issue n'est pas déjà ouverte
    if (issue.status === "todo") {
      return { success: false, message: "Issue is already open" };
    }

    // Mettre à jour l'issue
    const wasClosedBefore = issue.status === "done";
    issue.status = "todo";
    issue.closedAt = null;
    await issue.save();

    // Mettre à jour les statistiques du projet si l'issue était fermée
    if (wasClosedBefore) {
      await Project.findByIdAndUpdate(issue.project._id, {
        $inc: { "stats.closedIssuesCount": -1 },
        test: false, // Remettre test à false car une issue a été réouverte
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
