import activityLog from "../models/activitylog.model.js";

// Log an activity
export const logActivity = async(req, res) =>{
    try {
        const { action, projectId, taskId } = req.body;
        const { id: userId } = req.user;

        const activity = await activityLog.create({
            action,
            userId,
            projectId,
            taskId
        });
        return res.status(201).json({
            message: "Activity logged successfully",
            success: true,
            activity
        });
    }   catch (error) {
        return res.status(500).json({
            message: "Server error",    
            success: false,
            error: error.message
        });
    }
}

//get activity logs for a project
export const getProjectActivityLogs = async(req, res) =>{
    try {
        const { projectId } = req.params;
        const logs = await activityLog.find({ projectId
        }).populate('userId', 'name email').populate('taskId', 'title');
        return res.status(200).json({
            message: "Activity logs fetched successfully",  
            success: true,
            logs
        });
    } catch (error) {
        return res.status(500).json({
            message: "Server error",    
            success: false,
            error: error.message
        });
    }   
}
