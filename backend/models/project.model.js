import mongoose from "mongoose";

const projectSchema = new mongoose.Schema({
    title:{
        type: String,
        required: true, 
        trim: true
    },
    description:{
        type: String,
        trim: true
    },
    createdBy:{
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    members:[{
        type: mongoose.Schema.Types.ObjectId,   
        ref: "User"
    }],
    tasks:[{
        type: mongoose.Schema.Types.ObjectId,
        ref: "Task"
    }],
    status:{
        type: String,
        enum: ["not started", "in progress", "completed"],
        default: "not started"
    },
    deadline:{
        type: Date,
    }
}, { timestamps: true });

export default mongoose.model("Project", projectSchema);

