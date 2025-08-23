import express from 'express';
import { CashInfo } from '../models/CashInfoModel.js';
import { Expense } from '../models/ExpenseModel.js';

const router = express.Router();

// get request to get all cash info

router.get('/', async (request, response) => {
    try {
        const cashInfos = await CashInfo.find({});
        return response.status(200).send({
            count : cashInfos.length,
            data : cashInfos,
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// post request to add a new cash info
router.post('/', async (request, response) => {
    try {
        const { totalSaleAmount, dueAmount, bankAmount, date } = request.body;
        if (totalSaleAmount < 0 || dueAmount < 0) {
            return response.status(400).send({ message: 'Amounts cannot be negative' });
        } 
        const [year,month , day] = date.split('-');
        // const newDate = new Date(year, month - 1, day);
        const start = new Date(year, month - 1, day);
        const end = new Date(year, month - 1, day); 
        end.setDate(end.getDate() + 1);
        const expenses = await Expense.find({
            date: { $gte: start, $lt: end }
        });  
        const totalExpense = expenses.reduce((acc, expense) => acc + expense.amount, 0);
        const newCashInfo = {
            totalSaleAmount,
            dueAmount,
            cashSaleAmount : totalSaleAmount- dueAmount,
            expense: totalExpense,
            bankAmount: bankAmount || 0,
            date: date || Date.now(),
            cash: totalSaleAmount - dueAmount - totalExpense-bankAmount
        };
        const cashInfo = await CashInfo.create(newCashInfo);    
        return response.status(201).send(cashInfo);
    } catch (error) {
        return response.status(500).send({ message: error.message });
    }
});

// put request to update a cash info
router.put('/:id', async (request, response) => {
    try {
        const { totalSaleAmount, dueAmount, bankAmount, date } = request.body;
        if (totalSaleAmount < 0 || dueAmount < 0) { 
            return response.status(400).send({ message: 'Amounts cannot be negative' });
        }
        const [year,month , day] = date.split('-');
        // const newDate = new Date(year, month - 1, day);
        const start = new Date(year, month - 1, day);
        const end = new Date(year, month - 1, day);
        end.setDate(end.getDate() + 1);
        const expenses = await Expense.find({
            date: { $gte: start, $lt: end }
        });
        const totalExpense = expenses.reduce((acc, expense) => acc + expense.amount, 0);
        const cashInfo = await CashInfo.findById(request.params.id);
        if (!cashInfo) {
            return response.status(404).send({ message: 'Cash info not found' });
        }
        const updatedCashInfoData = {
            totalSaleAmount,
            dueAmount,
            cashSaleAmount : totalSaleAmount - dueAmount,
            expense: totalExpense,
            bankAmount: bankAmount || 0,
            date: date || Date.now(),
            cash: totalSaleAmount - dueAmount - totalExpense - bankAmount
        };
        const updatedCashInfo = await CashInfo.findByIdAndUpdate(
            request.params.id,
            updatedCashInfoData,
            { new: true }
        );  
        return response.status(200).send({ message: 'Cash info updated successfully', data: updatedCashInfo });
    } catch (error) {
        return response.status(500).send({ message: error.message });
    }
});
// delete request to delete a cash info
router.delete('/:id', async (request, response) => {
    try {
        const cashInfo = await CashInfo.findById(request.params.id);
        if (!cashInfo) {
            return response.status(404).send({ message: 'Cash info not found' });
        }
        await CashInfo.findByIdAndDelete(request.params.id);
        return response.status(200).send({ message: 'Cash info deleted successfully' });
    } catch (error) {
        return response.status(500).send({ message: error.message });
    }
});

// get request to get a cash info by id
router.get('/:id', async (request, response) => {
    try {
        const cashInfo = await CashInfo.findById(request.params.id);
        if (!cashInfo) {
            return response.status(404).send({ message: 'Cash info not found' });
        }
        const date = cashInfo.date.toISOString().split('T')[0]; // format date to YYYY-MM-DD
        const [year, month, day] = date.split('-');
        const start = new Date(year, month - 1, day);
        const end = new Date(year, month - 1, day);
        end.setDate(end.getDate() + 1);
        const expenses = await Expense.find({
            date: { $gte: start, $lt: end }
        });
        const totalExpense = expenses.reduce((acc, expense) => acc + expense.amount, 0);


        return response.status(200).send({
            cashInfo,totalExpense, expenses
        });
    } catch (error) {
        return response.status(500).send({ message: error.message });
    }
});

// get total cash info by a date
router.get('/total/:date', async (request, response) => {
    try {
        const { date } = request.params;
        const [year, month, day] = date.split('-');
        const start = new Date(year, month - 1, day);
        const end = new Date(year, month - 1, day);
        end.setDate(end.getDate() + 1);
        const cashInfos = await CashInfo.find({
            date: { $gte: start, $lt: end }
        });
        const totalCashInfo = cashInfos.reduce((acc, cashInfo) => {
            return {
                totalSaleAmount: acc.totalSaleAmount + cashInfo.totalSaleAmount,
                dueAmount: acc.dueAmount + cashInfo.dueAmount,
                cashSaleAmount: acc.cashSaleAmount + cashInfo.cashSaleAmount,
                expense: acc.expense + cashInfo.expense,
                bankAmount: acc.bankAmount + (cashInfo.bankAmount || 0),
                cash: acc.cash + cashInfo.cash
            };
        }, {
            totalSaleAmount: 0,
            dueAmount: 0,
            cashSaleAmount: 0,
            expense: 0,
            bankAmount: 0,
            cash: 0
        });
        return response.status(200).send({ totalCashInfo, cashInfos });
    } catch (error) {
        return response.status(500).send({ message: error.message });
    }
});

// get request to get a expense by id
// router.get('/:id', async (request, response) => {
//     try {
//         const expense = await Expense.findById(request.params.id);
//         if (!expense) {
//             return response.status(404).send({ message: 'Data not found' });
//         }
//         return response.status(200).send(s);
//     } catch (error) {
//         return response.status(500).send({ message: error.message });
//     }
// });

// post request to add a new expense
// router.post('/', async (request, response) => {
//     try {
//         const description = request.body.description?.trim(); // trim the desc

//         const amount = request.body.amount;
//         if (amount < 0) {
//             return response.status(400).send({ message: 'Amount cannot be negative' });
//         }
//         if (!description) {
//             return response.status(400).send({ message: 'Please write description' });
//         }
//         const newExpense = {
//             description: description,
//             amount: amount,
//             date: request.body.date || Date.now()
//         };
//         const expense = await Expense.create(newExpense);
//         return response.status(201).send(expense);
//     } catch (error) {
//         return response.status(500).send({ message: error.message });
//     }
// });

// put request to update a expense
// router.put('/:id', async (request, response) => {
//     try {
//         const description = request.body.description?.trim();
//         const amount = request.body.amount;

//         if (amount < 0) {
//             return response.status(400).send({ message: 'Amount cannot be negative' });
//         }

//         const expense = await Expense.findById(request.params.id);
//         if (!expense) {
//             return response.status(404).send({ message: 'Data not found' });
//         }

//         if (!description) {
//             return response.status(400).send({ message: 'Please write description' });
//         }

//         const updatedExpenseData = {
//             description: description,
//             amount: amount,
//             date: request.body.date || Date.now()
//         };

//         const updatedExpense = await Expense.findByIdAndUpdate(
//             request.params.id,
//             updatedExpenseData,
//             { new: true }
//         );
//         return response.status(200).send({message: 'Expense updated successfully', data: updatedExpense});
//     } catch (error) {
//         return response.status(500).send({ message: error.message });
//     }
// });

// delete request to delete a expense
// router.delete('/:id', async (request, response) => {
//     try {
//         const expense = await Expense.findById(request.params.id);
//         if (!expense) {
//             return response.status(404).send({ message: 'Expense not found' });
//         }
//         await Expense.findByIdAndDelete(request.params.id);
//         return response.status(200).send({ message: 'Expense deleted successfully' });
//     } catch (error) {
//         return response.status(500).send({ message: error.message });
//     }
// });

// get total expense amount by a date
// router.get('/total/:date', async (request, response) => {
//     try {
//         const { date } = request.params;
//         const [year,month , day] = date.split('-');
//         // const newDate = new Date(year, month - 1, day);
//         const start = new Date(year, month - 1, day);
//         const end = new Date(year, month - 1, day); 
//         end.setDate(end.getDate() + 1);
//         const expenses = await Expense.find({
//             date: { $gte: start, $lt: end }
//         });
//         const totalExpense = expenses.reduce((acc, expense) => acc + expense.amount, 0);
//         return response.status(200).send({ totalExpense ,expenses});
//     } catch (error) {
//         return response.status(500).send({ message: error.message });
//     }
// });

export default router;
