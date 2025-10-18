import mongoose from "mongoose";

const activityLogSchema = new mongoose.Schema({
    action:{
        type: String,
        required: true, 
        trim: true
    },
    userId:{
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
    },
    projectId:{
        type: mongoose.Schema.Types.ObjectId,
        ref: "Project",
    },
    taskId:{
        type: mongoose.Schema.Types.ObjectId,
        ref: "Task",
    }
}, { timestamps: true });

export default mongoose.model("ActivityLog", activityLogSchema);