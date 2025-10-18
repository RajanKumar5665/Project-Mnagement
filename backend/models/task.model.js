import mongoose from "mongoose";

const commentSchema = new mongoose.Schema(
  {
    text: { type: String, required: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

const tskSchema = new mongoose.Schema({
    title:{
        type: String,
        required: true, 
        trim: true
    },
    description:{
        type: String,
        trim: true
    },
    projectId:{
        type: mongoose.Schema.Types.ObjectId,
        ref: "Project",
        required: true
    },
    assignedTo:{
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    status:{
        type: String,
        enum: ["pending", "in-progress", "done"],
        default: "pending"
    },
    priority:{
        type: String,
        enum: ["low", "medium", "high"],
        default: "medium"
    },
    deadline:{
        type: Date,
    },
    comments: [commentSchema],
}, { timestamps: true });

export default mongoose.model("Task", tskSchema);





