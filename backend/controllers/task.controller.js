import Task from "../models/task.model.js";
import Project from "../models/project.model.js";

// Create a new task
export const createTask = async(req, res) =>{
    const { title, description, assignedTo, projectId, status, priority, deadline } = req.body;
    try {
        
        const project = await Project.findById(projectId);
        if(!project){
            return res.status(404).json({
                message: "Project not found",
                success: false
            });
        }
        const newTask = await Task.create({
            title,
            description,
            assignedTo,
            projectId,
            status,
            priority,
            deadline
        });
        return res.status(201).json({
            message: "Task created successfully",
            success: true,
            task: newTask
        });
    } catch (error) {
        return res.status(500).json({
            message: "Server error",
            success: false,
            error: error.message
        });
    }
}

//get task for a project
export const getProjectTasks = async(req, res) =>{
    try {
        const { projectId } = req.params;
        const tasks = await Task.find({ projectId }).populate('assignedTo', 'name email').populate('comments.createdBy', 'name email');
        return res.status(200).json({
            message: "Tasks fetched successfully",
            success: true,
            tasks
        });
    } catch (error) {
        return res.status(500).json({
            message: "Server error",
            success: false,
            error: error.message
        });
    }
};

//update task status
export const updateTaskStatus = async(req, res) =>{
    try {
        const { taskId } = req.params;
        const { status } = req.body;
        const task = await Task.findById(taskId);
        if(!task){
            return res.status(404).json({
                message: "Task not found",
                success: false
            });
        }
        task.status = status;
        await task.save();
        return res.status(200).json({
            message: "Task status updated successfully",
            success: true,
            task
        });
    } catch (error) {
        return res.status(500).json({
            message: "Server error",
            success: false,
            error: error.message
        });
    }
};

//update task
export const updateTask = async(req, res) =>{
    try {
        const { taskId } = req.params;
        const { title, description, assignedTo, status, priority, deadline } = req.body;
        
        const task = await Task.findById(taskId);
        if(!task){
            return res.status(404).json({
                message: "Task not found",
                success: false
            });
        }
        
        // Update task fields
        if (title) task.title = title;
        if (description) task.description = description;
        if (assignedTo) task.assignedTo = assignedTo;
        if (status) task.status = status;
        if (priority) task.priority = priority;
        if (deadline) task.deadline = deadline;
        
        await task.save();
        
        return res.status(200).json({
            message: "Task updated successfully",
            success: true,
            task
        });
    } catch (error) {
        return res.status(500).json({
            message: "Server error",
            success: false,
            error: error.message
        });
    }
};

//delete task
export const deleteTask = async(req, res) =>{
    try {
        const { taskId } = req.params;
        const task = await Task.findById(taskId);
        if(!task){
            return res.status(404).json({
                message: "Task not found",
                success: false
            });
        }
        await Task.findByIdAndDelete(taskId);
        return res.status(200).json({
            message: "Task deleted successfully",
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

//add comment to task
export const addCommentToTask = async(req, res) =>{
    try {
        const { taskId } = req.params;
        const { comment } = req.body;
        const userId = req.user.id;
        const task = await Task.findById(taskId);
        if(!task){
            return res.status(404).json({
                message: "Task not found",
                success: false
            });
        }
        task.comments.push({ comment, createdBy: userId });
        await task.save();
        return res.status(200).json({
            message: "Comment added successfully",
            success: true,
            task
        });
    } catch (error) {
        return res.status(500).json({
            message: "Server error",    
            success: false,
            error: error.message
        });
    }
};

// Get all tasks assigned to the current user
export const getMyTasks = async(req, res) => {
    try {
        const userId = req.user.id || req.user._id;
        const tasks = await Task.find({ assignedTo: userId })
            .populate('assignedTo', 'name email')
            .populate('comments.createdBy', 'name email')
            .populate('projectId', 'title description')
            .sort({ createdAt: -1 });
        
        return res.status(200).json({
            message: "My tasks fetched successfully",
            success: true,
            tasks
        });
    } catch (error) {
        return res.status(500).json({
            message: "Server error",
            success: false,
            error: error.message
        });
    }
};

