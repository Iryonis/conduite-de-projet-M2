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
