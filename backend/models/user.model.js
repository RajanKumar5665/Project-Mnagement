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
    role:{
        type: String,
        enum: ["admin", "manager", "member"],
        default: "member"
    },
    isActive:{
        type: Boolean,
        default: true
    },
    lastLogin:{
        type: Date,
        default: null
    },
    projects:[{
        type: mongoose.Schema.Types.ObjectId,
        ref: "Project"
    }]
}, { timestamps: true });

export default mongoose.model("User", userSchema);