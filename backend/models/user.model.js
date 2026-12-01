import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
    name:{
        type: String,
        required: true,
        trim: true
    },
    email:{
        type: String,
        required: true,
        unique: true,
        trim: true,
        lowercase: true
    },
    password:{
        type: String,
        required: true,
    },
    resetPasswordToken: { type: String, select: false },
    resetPasswordExpires: { type: Date, select: false },
    authVersion: { type: Number, default: 0 },
    role:{
        type: String,
        enum: ["admin", "manager", "member"],
        default: "member"
    },
    // Job title shown to the team, e.g. "Team Leader", "Pod Leader", "Manager" (leaders set their own)
    title:{
        type: String,
        trim: true,
        default: ""
    },
    isActive:{
        type: Boolean,
        default: true
    },
    lastLogin:{
        type: Date,
        default: null
    },
    // The team leader / manager who added this person (their "team")
    createdBy:{
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        default: null
    },
    projects:[{
        type: mongoose.Schema.Types.ObjectId,
        ref: "Project"
    }]
}, { timestamps: true });

export default mongoose.model("User", userSchema);