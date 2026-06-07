import express from 'express';
import { Company } from '../models/companyModel.js';
import { SupplierLedger } from '../models/SupplierLedger.js';

const router = express.Router();

// Get single supplier ledger entry
router.get('/:id', async (req, res) => {

    try {

        const ledger = await SupplierLedger.findById(req.params.id);

        if (!ledger) {
            return res.status(404).send({
                message: 'Ledger entry not found'
            });
        }

        return res.status(200).send(ledger);

    } catch (error) {

        return res.status(500).send({
            message: error.message
        });

    }

});

// GET ALL SUPPLIER LEDGER

// router.get('/all/:companyId', async (req, res) => {

//     try {

//         const ledger = await SupplierLedger.find({
//             companyId: req.params.companyId
//         }).sort({ date: 1 });

//         return res.status(200).send({
//             count: ledger.length,
//             data: ledger,
//         });

//     } catch (error) {

//         return res.status(500).send({
//             message: error.message
//         });

//     }

// });


// UPDATE SUPPLIER LEDGER ENTRY

router.put('/:id', async (req, res) => {
  try {
    const { amount, description, date } = req.body;
    const ledger = await SupplierLedger.findById(req.params.id);
    if (!ledger) return res.status(404).json({ message: 'Ledger entry not found' });

    const company = await Company.findById(ledger.companyId);
    if (!company) return res.status(404).json({ message: 'Company not found' });

    // Adjust due amount based on previous ledger type
    if (ledger.type === 'payment' || ledger.type === 'advance') {
      company.totalDue += ledger.amount;  // rollback previous
      company.totalDue -= amount;         // apply new
    } else if (ledger.type === 'purchase') {
      company.totalDue -= ledger.amount;  // rollback previous
      company.totalDue += amount;         // apply new
    }

    // Ensure due doesn't go negative
    // company.totalDue = Math.max(0, company.totalDue);
    await company.save();

    // Update ledger fields
    ledger.amount = amount;
    ledger.description = description || ledger.description;
    ledger.date = date || ledger.date;
    await ledger.save();

    res.status(200).json(ledger);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// DELETE SUPPLIER LEDGER ENTRY
    

router.delete('/:id', async (req, res) => {
  try {
    const ledger = await SupplierLedger.findById(req.params.id);
    if (!ledger) return res.status(404).json({ message: 'Ledger entry not found' });

    const company = await Company.findById(ledger.companyId);
    if (!company) return res.status(404).json({ message: 'Company not found' });

    // Adjust total due
    if (ledger.type === 'payment' || ledger.type === 'advance') {
      company.totalDue += ledger.amount;
    } else if (ledger.type === 'purchase') {
      company.totalDue -= ledger.amount;
    }
    // company.totalDue = Math.max(0, company.totalDue);
    await company.save();

    await ledger.deleteOne();

    res.status(200).json({ message: 'Ledger entry deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});


// SUPPLIER PAYMENT

router.post('/payment', async (req, res) => {

    try {

        const company = await Company.findById(req.body.companyId);

        if (!company) {

            return res.status(404).send({
                message: 'Company not found'
            });

        }

        company.totalDue -= req.body.amount;

        // if (company.totalDue < 0) {
        //     company.totalDue = 0;
        // }

        await company.save();

        const ledger = await SupplierLedger.create({

            companyId: company._id,

            date: new Date(req.body.date),

            type: 'payment',

            amount: req.body.amount,

            description:
                req.body.description || `Payment Given : ${req.body.amount}`,

        });

        return res.status(201).send(ledger);

    } catch (error) {

        return res.status(500).send({
            message: error.message
        });

    }

});

router.post('/advance', async (req, res) => {
  try {
    const { companyId, amount, description, date } = req.body;

    const company = await Company.findById(companyId);
    if (!company) return res.status(404).json({ message: 'Company not found' });

    company.totalDue = company.totalDue - amount;
    await company.save();

    const ledgerEntry = await SupplierLedger.create({
      companyId: company._id,
      type: 'advance',
      amount,
      description: description || `Advance Given : ${amount}`,
      date: date || new Date()
    });

    res.status(200).json(ledgerEntry);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});


export default router;