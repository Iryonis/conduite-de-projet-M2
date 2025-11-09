import Project from '../models/projectsModel.js';

// Get all projects
export async function getAllProjects() {
    let total = await Project.countDocuments({});
    let limit = parseInt(total);

    try {
        const projects = await Project.find().limit(limit);
        return {
            success: true,
            data: projects,
            total: total.toString(),
        }
    } catch (err) {
        return { success: false, message: "Projects not found " + err };
    }
}

// Get project by Id
export async function getProjectById(id) {
    try {
        const project = await Project.findById(id);
        if (project) {
            return { success: true, data: project };
        } else {
            return { success: false, message: "Project not found" };
        }
    } catch (err) {
        return { success: false, message: "Error retrieving project: " + err };
    }
}

// Add a new project, returns the added project
export async function addProject(body) {
    try {
        const project = await Project.create(body);
        return { success: true, data: project };
    } catch (err) {
        return { success: false, message: "Error adding project: " + err };
    }
}

// Update an existing project
export async function updateProject(id, name = null, describe = null) {
    try {
        const project = await Project.findByIdAndUpdate(id, { name, describe }, { new: true });
        if (project) {
            return { success: true, data: project };
        } else {
            return { success: false, message: "Project not found" };
        }
    } catch (err) {
        return { success: false, message: "Error updating project: " + err };
    }
}

// Remove an existing project
export async function removeProject(id) {
    try {
        const project = await Project.findByIdAndDelete(id);
        if (project) {
            return { success: true, data: project };
        } else {
            return { success: false, message: "Project not found" };
        }
    } catch (err) {
        return { success: false, message: "Error removing project: " + err };
    }
}