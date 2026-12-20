import mongoose from "mongoose";

const revisionSchema = new mongoose.Schema(
  {
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Order",
      required: true,
      immutable: true,
      index: true,
    },
    versionNumber: {
      type: Number,
      required: true,
      min: 1,
      immutable: true,
    },
    previousSpecifications: {
      type: mongoose.Schema.Types.Mixed,
      required: true,
      immutable: true,
    },
    newSpecifications: {
      type: mongoose.Schema.Types.Mixed,
      required: true,
      immutable: true,
    },
    changeSummary: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 1000,
      immutable: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true,
      index: true,
    },
    status: {
      type: String,
      enum: ["Pending", "Approved", "Rejected"],
      default: "Pending",
      required: true,
    },
  },
  { timestamps: true }
);

revisionSchema.index({ order: 1, versionNumber: 1 }, { unique: true });

const Revision = mongoose.model("Revision", revisionSchema);

export default Revision;
