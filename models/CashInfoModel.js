import mongoose from "mongoose";

const cashInfoSchema = mongoose.Schema(
    {
        totalSaleAmount : {
            type: Number,
            required: true,
            min: 0
        },
        dueAmount : {
            type: Number,
            required: true,
            min: 0
        },
        cashSaleAmount : {
            type: Number,
            required: true,
            min: 0
        },
        expense : {
            type: Number,
            required: true,
            min: 0
        },
        bankAmount : {
            type: Number,
            min: 0
        },
        date : {
            type: Date,
            required: true,
            default: Date.now
        },
        cash:{
            type: Number,
            required: true,
            min: 0
        }
    },
    {
        timestamps:true
    }
)
export const CashInfo = mongoose.model('CashInfo', cashInfoSchema);