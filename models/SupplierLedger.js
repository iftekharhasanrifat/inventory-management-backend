import mongoose from "mongoose";

const supplierLedgerSchema = mongoose.Schema(
  {
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Company",
      required: true,
    },

    stockInId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "StockIn",
    },

    date: {
      type: Date,
      required: true,
    },

    type: {
      type: String,
      enum: ["purchase", "payment","advance"],
      required: true,
    },

    amount: {
      type: Number,
      required: true,
    },

    description: {
      type: String,
    },
  },
  {
    timestamps: true,
  }
);

export const SupplierLedger = mongoose.model(
  "SupplierLedger",
  supplierLedgerSchema
);