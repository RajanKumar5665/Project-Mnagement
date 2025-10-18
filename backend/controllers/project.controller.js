import Project from "../models/project.model.js";
import User from "../models/user.model.js";

// Create a new project

export const createProject = async(req, res) =>{
    try {
        const { title, description, members, deadline } = req.body;
        const userId = req.user._id; // Get user from auth middleware
        
        console.log('Creating project for user:', userId);
        
        const newProject = await Project.create({
            title,
            description,
            createdBy: userId,
            members: members || [],
            deadline
        });

        return res.status(201).json({
            message: "Project created successfully",
            success: true,
            project: newProject
        });
    } catch (error) {
        return res.status(500).json({
            message: "Server error",
            success: false,
            error: error.message
        });
    }
}

//get all projects logged in user

export const getUserProjects = async(req, res) =>{
    try {
        const userId = req.user._id || req.user.id;
        const projects = await Project.find({
            $or: [
                { createdBy: userId },
                { members: userId }
            ]
        }).populate('createdBy', 'name email').populate('members', 'name email').populate('tasks');
        return res.status(200).json({
            message: "Projects fetched successfully",
            success: true,
            projects
        });
    }
    catch (error) {
        return res.status(500).json({
            message: "Server error",
            success: false,
            error: error.message
        });
    }
};

//get single project by id
export const getProjectById = async(req, res) =>{
    try {
        const { id } = req.params;
        const userId = req.user._id || req.user.id;
        const project = await Project.findById(id)
            .populate('createdBy', 'name email')
            .populate('members', 'name email')
            .populate({
                path: 'tasks',
                populate: {
                    path: 'assignedTo',
                    select: 'name email'
                }
            });
        if(!project){
            return res.status(404).json({
                message: "Project not found",   
                success: false
            });
        }
        return res.status(200).json({
            message: "Project fetched successfully",
            success: true,
            project
        });
    } catch (error) {
        return res.status(500).json({
            message: "Server error",
            success: false,
            error: error.message
        });
    }
};

//delete project by id
export const deleteProjectById = async(req, res) =>{
    try {
        const { id } = req.params;
        const userId = req.user.id;
        const project = await Project.findById(id);
        if(!project){
            return res.status(404).json({
                message: "Project not found",   
                success: false
            });
        }
        if(project.createdBy.toString() !== userId){
            return res.status(403).json({
                message: "Not authorized to delete this project",   
                success: false
            });
        }
        await project.remove();
        return res.status(200).json({
            message: "Project deleted successfully",
            success: true
        });
    } catch (error) {
        return res.status(500).json({
            message: "Server error",
            success: false,
            error: error.message
        });
    }
};