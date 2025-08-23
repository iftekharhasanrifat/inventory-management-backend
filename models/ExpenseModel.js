import mongoose from "mongoose";

const expenseSchema = mongoose.Schema(
    {
        description : {
            type: String,
            required: true,
            trim: true
        },
        amount : {
            type: Number,
            required: true,
            min: 0
        },
        date : {
            type: Date,
            required: true,
            default: Date.now
        }
    },
    {
        timestamps:true
    }
)
export const Expense = mongoose.model('Expense', expenseSchema);