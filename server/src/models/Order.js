import mongoose from "mongoose";

const orderSchema = new mongoose.Schema(
  {
    orderNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 160,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: "",
    },
    specifications: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    revisionVersionCounter: {
      type: Number,
      default: 0,
      min: 0,
      select: false,
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
    },
    quotation: {
      type: Number,
      required: true,
      min: 0,
    },
    deadline: {
      type: Date,
      required: true,
    },
    status: {
      type: String,
      enum: ["Draft", "Open", "In Progress", "Completed", "Cancelled"],
      default: "Draft",
      required: true,
      index: true,
    },
    isArchived: {
      type: Boolean,
      default: false,
      index: true,
    },
    archivedAt: {
      type: Date,
      default: null,
    },
    deletedAt: {
      type: Date,
      default: null,
      index: true,
    },
    deletedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  { timestamps: true }
);

orderSchema.pre("validate", function assignOrderNumber() {
  if (!this.orderNumber) {
    const suffix = this._id.toString().slice(-8).toUpperCase();
    this.orderNumber = `OP-${suffix}`;
  }
});

orderSchema.index({ title: "text", description: "text", orderNumber: "text" });

const Order = mongoose.model("Order", orderSchema);

export default Order;
