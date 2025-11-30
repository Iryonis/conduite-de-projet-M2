import Task from "../models/tasksModel.js";
import Issue from "../models/issuesModel.js";
import Project from "../models/projectsModel.js";

// Créer une nouvelle tâche
export async function createTask(body, userId) {
  try {
    const { issueId, title, description, priority, assignedTo, dueDate } = body;

    // Vérifier que l'issue existe
    const issue = await Issue.findById(issueId).populate("project");
    if (!issue) {
      return { success: false, message: "Issue not found" };
    }

    const project = issue.project;

    // Vérifier que l'utilisateur est membre du projet
    const isMember =
      project.members.some((m) => m.user.toString() === userId.toString()) ||
      project.owner.toString() === userId.toString();

    if (!isMember) {
      return {
        success: false,
        message: "You must be a member of the project to create a task",
      };
    }

    // Créer la tâche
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

    // Mettre à jour les statistiques du projet (compter la nouvelle tâche)
    try {
      project.stats.tasksCount = (project.stats.tasksCount || 0) + 1;
      if (!project.tasks) project.tasks = [];
      project.tasks.push(task._id);
      // Remettre test à false car une tâche a été créée
      project.test = false;
      await project.save();
    } catch (e) {
      // Ne pas bloquer la création de la tâche si la mise à jour du projet échoue
      // mais loggons l'erreur et renvoyons l'avertissement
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

// Modifier une tâche
export async function updateTask(taskId, updateData, userId) {
  try {
    const task = await Task.findById(taskId).populate("project");

    if (!task) {
      return { success: false, message: "Task not found" };
    }

    // Vérifier que l'utilisateur est membre du projet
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

    // Filtrer les champs modifiables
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

    // Si le statut a changé, mettre à jour les compteurs de tâches complétées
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
          // Ne pas bloquer la mise à jour principale si l'update des stats échoue
          console.error("Failed updating project closedTasksCount:", e);
        }
      }
    }

    // Remettre test à false car la tâche a été modifiée
    await Project.findByIdAndUpdate(task.project._id, { test: false });

    return { success: true, data: updatedTask };
  } catch (err) {
    return { success: false, message: "Error updating task: " + err.message };
  }
}

// Supprimer une tâche
export async function deleteTask(taskId, userId) {
  try {
    const task = await Task.findById(taskId).populate("project");

    if (!task) {
      return { success: false, message: "Task not found" };
    }

    // Vérifier que l'utilisateur est membre du projet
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

    // Mettre à jour les statistiques du projet et retirer la référence
    try {
      await Project.findByIdAndUpdate(project._id, {
        $inc: {
          "stats.tasksCount": -1,
          "stats.closedTasksCount": task.status === "done" ? -1 : 0,
        },
        $pull: { tasks: task._id },
        test: false, // Remettre test à false car une tâche a été supprimée
      });
    } catch (e) {
      // ne pas bloquer la suppression en cas d'erreur sur les stats
      console.error("Failed updating project stats after task deletion:", e);
    }

    return { success: true, message: "Task deleted successfully" };
  } catch (err) {
    return { success: false, message: "Error deleting task: " + err.message };
  }
}

// Récupérer les tâches d'une issue avec filtres
export async function getIssueTasks(issueId, userId, filters = {}) {
  try {
    // Vérifier que l'issue existe
    const issue = await Issue.findById(issueId).populate("project");
    if (!issue) {
      return { success: false, message: "Issue not found" };
    }

    const project = issue.project;

    // Vérifier que l'utilisateur est membre du projet
    const isMember =
      project.members.some((m) => m.user.toString() === userId.toString()) ||
      project.owner.toString() === userId.toString();

    if (!isMember) {
      return {
        success: false,
        message: "You must be a member of the project to view its tasks",
      };
    }

    // Construire la requête avec filtres
    let query = { issue: issueId };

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

// Récupérer une tâche par son ID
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

    // Vérifier que l'utilisateur est membre du projet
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

// Fermer une tâche (passer au statut "done")
export async function closeTask(taskId, userId) {
  try {
    const task = await Task.findById(taskId).populate("project");

    if (!task) {
      return { success: false, message: "Task not found" };
    }

    // Vérifier que l'utilisateur est membre du projet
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

    // Vérifier si la tâche n'est pas déjà fermée
    if (task.status === "done") {
      return { success: false, message: "Task is already done" };
    }

    // Mettre à jour la tâche
    task.status = "done";
    await task.save();

    // Mettre à jour les statistiques du projet
    try {
      await Project.findByIdAndUpdate(task.project._id, {
        $inc: { "stats.closedTasksCount": 1 },
        test: false, // Remettre test à false car une tâche a été fermée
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

// Rouvrir une tâche fermée (passer au statut "todo")
export async function reopenTask(taskId, userId) {
  try {
    const task = await Task.findById(taskId).populate("project");

    if (!task) {
      return { success: false, message: "Task not found" };
    }

    // Vérifier que l'utilisateur est membre du projet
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

    // Vérifier si la tâche n'est pas déjà ouverte
    if (task.status !== "done") {
      return { success: false, message: "Task is not done" };
    }

    // Mettre à jour la tâche
    task.status = "todo";
    await task.save();

    // Mettre à jour les statistiques du projet
    try {
      await Project.findByIdAndUpdate(task.project._id, {
        $inc: { "stats.closedTasksCount": -1 },
        test: false, // Remettre test à false car une tâche a été réouverte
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

// Désassigner une tâche
export async function unassignTask(taskId, userId) {
  try {
    const task = await Task.findById(taskId).populate("project");

    if (!task) {
      return { success: false, message: "Task not found" };
    }

    // Vérifier que l'utilisateur est membre du projet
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

    // Vérifier si la tâche est assignée
    if (!task.assignedTo) {
      return { success: false, message: "Task is not assigned to anyone" };
    }

    // Désassigner la tâche
    task.assignedTo = null;
    await task.save();

    // Remettre test à false car la tâche a été modifiée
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
