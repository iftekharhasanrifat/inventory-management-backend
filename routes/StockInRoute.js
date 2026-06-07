import express from 'express';
import {StockIn} from '../models/StockInModel.js';
import { Item } from '../models/itemModel.js';
import { Company } from '../models/companyModel.js';
import { SupplierLedger } from '../models/SupplierLedger.js';

const router = express.Router();
const recalculateItem = async (itemId) => {

    const stockIns = await StockIn.find({
        ItemId: itemId
    });

    let totalQty = 0;

    let totalAmount = 0;




    for (const stock of stockIns) {

        totalQty += Number(stock.Quantity);

        totalAmount += (

            Number(stock.FinalPrice) *
            Number(stock.Quantity)

        );

    }




    const buyingPrice = totalQty > 0

        ? parseFloat(
            (totalAmount / totalQty).toFixed(2)
        )

        : 0;




    await Item.findByIdAndUpdate(

        itemId,

        {
            Quantity: totalQty,
            BuyingPrice: buyingPrice
        }

    );

};
// get request to get all stock in items
router.get('/', async (request, response) => {
    try {
        const items = await StockIn.find({});
        return response.status(200).send({
            count : items.length,
            data : items,
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

router.get('/totaltaka/:startDate/:endDate', async (req, res) => {
    try {
        const { startDate, endDate } = req.params;
        
        // Parse the start and end dates from dd/mm/yyyy to Date objects
        const [sYear,sMonth , sDay] = startDate.split('-');
        const start = new Date(sYear, sMonth - 1, sDay);
        
        const [eYear, eMonth, eDay] = endDate.split('-');
        const end = new Date(eYear, eMonth - 1, eDay);
        
        // First, get all stocks .
        const stocks = await StockIn.find({ });
        let sum = 0;
        
        // Filter stocks whose date falls between the start and end dates (inclusive)
        const filteredData = stocks.filter(stock => {
            const [year, month, day] = stock.Date.split('-');
            const stockDate = new Date(year, month - 1, day);
            if (stockDate >= start && stockDate <= end) {
                sum += stock.TotalCost;
                return true;
            }
            return false;
        });
        
        return res.status(200).send({
            totalCost: sum,
            count: filteredData.length,
            data: filteredData
        });
    } catch (error) {
        console.error(error);
        return res.status(500).send({ error: 'Internal Server Error' });
    }
});
router.get('/totaltaka/:item/:startDate/:endDate', async (req, res) => {
    try {
        const {item, startDate, endDate } = req.params;
        
        // Parse the start and end dates from dd/mm/yyyy to Date objects
        const [sYear,sMonth , sDay] = startDate.split('-');
        const start = new Date(sYear, sMonth - 1, sDay);
        
        const [eYear, eMonth, eDay] = endDate.split('-');
        const end = new Date(eYear, eMonth - 1, eDay);
        
        // First, get all stocks .
        const stocks = await StockIn.find({ Name: item});
        let sum = 0;
        
        // Filter stocks whose date falls between the start and end dates (inclusive)
        const filteredData = stocks.filter(stock => {
            const [year, month, day] = stock.Date.split('-');
            const stockDate = new Date(year, month - 1, day);
            if (stockDate >= start && stockDate <= end) {
                sum += stock.TotalCost;
                return true;
            }
            return false;
        });
        
        return res.status(200).send({
            totalCost: sum,
            count: filteredData.length,
            data: filteredData
        });
    } catch (error) {
        console.error(error);
        return res.status(500).send({ error: 'Internal Server Error' });
    }
});

// get request to get a stock in item by id
router.get('/:id', async (request, response) => {
    try {
        const item = await StockIn.findById(request.params.id);
        if (!item) {
            return response.status(404).send({ message: 'Stock in item not found' });
        }
        return response.status(200).send(item);
    } catch (error) {
        return response.status(500).send({ message: error.message });
    }
});

router.post('/', async (request, response) => {

    try {

        const price =
            request.body.PricePerUnit *
            request.body.Quantity;

        const labourCost =
            request.body.LabourCostPerUnit *
            request.body.Quantity;

        const totalCost = price + labourCost;

        const finalPrice = parseFloat(
            (totalCost / request.body.Quantity).toFixed(2)
        );



        const itemId = request.body.ItemId;

        const existingItem = await Item.findById(itemId);

        if (!existingItem) {

            return response.status(404).send({
                message: 'Item not found'
            });

        }



        const buyingPrice = parseFloat((

            (existingItem.BuyingPrice * existingItem.Quantity) +

            (finalPrice * request.body.Quantity)

        ) / (

            existingItem.Quantity + request.body.Quantity

        )).toFixed(2);




        // UPDATE ITEM

        const updatedItemData = {

            Quantity:
                existingItem.Quantity +
                request.body.Quantity,

            BuyingPrice: buyingPrice,

        };

        await Item.findByIdAndUpdate(
            itemId,
            updatedItemData,
            { new: true }
        );




        // CREATE STOCKIN

        const newItem = {

            ItemId: itemId,

            Name: request.body.Name,

            Company: request.body.Company,

            Category: request.body.Category,

            Quantity: request.body.Quantity,

            PricePerUnit:
                request.body.PricePerUnit,

            LabourCostPerUnit:
                request.body.LabourCostPerUnit,

            TotalCost: totalCost,

            FinalPrice: finalPrice,

            Date: request.body.Date,

        };



        const item = await StockIn.create(newItem);




        // FIND COMPANY

        const company = await Company.findOne({
            Name: request.body.Company.toLowerCase()
        });

        if (!company) {

            return response.status(404).send({
                message: 'Company not found'
            });

        }




        // UPDATE COMPANY DUE

        company.totalDue += request.body.PricePerUnit * request.body.Quantity;

        await company.save();




        // CREATE LEDGER

        await SupplierLedger.create({

            companyId: company._id,

            stockInId: item._id,

            date: new Date(request.body.Date),

            type: 'purchase',

            amount: request.body.PricePerUnit * request.body.Quantity,

            description:
                `Purchased ${request.body.Name} x ${request.body.Quantity} (PPU : ${request.body.PricePerUnit})`,

        });




        return response.status(201).send(item);

    } catch (error) {

        return response.status(500).send({
            message: error.message
        });

    }

});


// post request to add a new stock in item
// router.post('/', async (request, response) => {
//     try {
//         const price = request.body.PricePerUnit* request.body.Quantity;
//         const labourCost = request.body.LabourCostPerUnit * request.body.Quantity;
//         const totalCost = price + labourCost;
//         // const finalPrice = totalCost/request.body.Quantity;
//         const finalPrice = parseFloat((totalCost / request.body.Quantity).toFixed(2));

//         const itemId = request.body.ItemId;
//         const existingItem = await Item.findById(itemId);
//         if (!existingItem) {
//             return response.status(404).send({ message: 'Item not found' });
//         }

//         // const buyingPrice = ((existingItem.BuyingPrice * existingItem.Quantity)+(finalPrice* request.body.Quantity))/(existingItem.Quantity + request.body.Quantity);
//     const buyingPrice = parseFloat((
//     (existingItem.BuyingPrice * existingItem.Quantity) +
//     (finalPrice * request.body.Quantity)
//     ) / (existingItem.Quantity + request.body.Quantity)).toFixed(2);

//         const updatedItemData = {
//             Quantity: existingItem.Quantity + request.body.Quantity,
//             BuyingPrice: buyingPrice,
//         };

//         const updatedItem =  await Item.findByIdAndUpdate(itemId, updatedItemData, { new: true });

//         const newItem = {
//             ItemId: itemId,
//             Name: request.body.Name,
//             Company: request.body.Company,
//             Category: request.body.Category,
//             Quantity: request.body.Quantity,
//             PricePerUnit: request.body.PricePerUnit,
//             LabourCostPerUnit: request.body.LabourCostPerUnit,
//             TotalCost: totalCost,
//             FinalPrice: finalPrice,
//             Date: request.body.Date,
//         };

//         const item = await StockIn.create(newItem);
//         return response.status(201).send(item);
//     } catch (error) {
//         return response.status(500).send({ message: error.message });
//     }
// });


// router.put('/:id', async (request, response) => {

//     try {

//         const stockInId = request.params.id;

//         const existingStockIn =
//             await StockIn.findById(stockInId);

//         if (!existingStockIn) {

//             return response.status(404).send({
//                 message: 'StockIn entry not found'
//             });

//         }

//         // OLD COMPANY

//         const oldCompany = await Company.findOne({
//             Name: existingStockIn.Company.toLowerCase()
//         });

//         if (oldCompany) {

//             oldCompany.totalDue -=
//             existingStockIn.PricePerUnit *
//             existingStockIn.Quantity;

//             // oldCompany.totalDue -= existingStockIn.TotalCost;

//             if (oldCompany.totalDue < 0) {
//                 oldCompany.totalDue = 0;
//             }

//             await oldCompany.save();

//         }




//         // DELETE OLD LEDGER

//         await SupplierLedger.deleteMany({
//             stockInId: stockInId
//         });




//         // FIND ITEM

//         const item = await Item.findById(
//             existingStockIn.ItemId
//         );

//         if (!item) {

//             return response.status(404).send({
//                 message: 'Item not found'
//             });

//         }




//         // REVERSE OLD STOCK

//         item.Quantity -= existingStockIn.Quantity;

//         if (item.Quantity < 0) {
//             item.Quantity = 0;
//         }




//         // NEW VALUES

//         const newQty = request.body.Quantity;

//         const totalCost =

//             (request.body.PricePerUnit * newQty) +

//             (request.body.LabourCostPerUnit * newQty);

//         const finalPrice = parseFloat(
//             (totalCost / newQty).toFixed(2)
//         );




//         // APPLY NEW STOCK

//         item.Quantity += newQty;

//         item.BuyingPrice = finalPrice;

//         await item.save();




//         // UPDATE STOCKIN

//         const updatedStock =
//             await StockIn.findByIdAndUpdate(

//                 stockInId,

//                 {

//                     Quantity: newQty,

//                     PricePerUnit:
//                         request.body.PricePerUnit,

//                     LabourCostPerUnit:
//                         request.body.LabourCostPerUnit,

//                     TotalCost: totalCost,

//                     FinalPrice: finalPrice,

//                     Date: request.body.Date,

//                     Company: request.body.Company,

//                 },

//                 { new: true }

//             );




//         // NEW COMPANY

//         const newCompany = await Company.findOne({
//             Name: request.body.Company.toLowerCase()
//         });

//         if (newCompany) {

//             newCompany.totalDue += totalCost;

//             await newCompany.save();

//         }




//         // NEW LEDGER

//         await SupplierLedger.create({

//             companyId: newCompany._id,

//             stockInId: updatedStock._id,

//             date: new Date(request.body.Date),

//             type: 'purchase',

//             amount: request.body.PricePerUnit * newQty,

//             description:
//                 `Updated purchase ${updatedStock.Name} x ${newQty}`,

//         });




//         return response.status(200).send(updatedStock);

//     } catch (error) {

//         return response.status(500).send({
//             message: error.message
//         });

//     }

// });
// router.put('/:id', async (request, response) => {

//     try {

//         const stockInId = request.params.id;

//         const existingStockIn =
//             await StockIn.findById(stockInId);

//         if (!existingStockIn) {

//             return response.status(404).send({
//                 message: 'StockIn entry not found'
//             });

//         }




//         // FIND ITEM

//         const item = await Item.findById(
//             existingStockIn.ItemId
//         );

//         if (!item) {

//             return response.status(404).send({
//                 message: 'Item not found'
//             });

//         }




//         // FIND OLD COMPANY

//         const oldCompany = await Company.findOne({
//             Name: existingStockIn.Company.toLowerCase()
//         });




//         // REMOVE OLD COMPANY DUE

//         if (oldCompany) {

//             oldCompany.totalDue = Number(
//                 oldCompany.totalDue
//             ) - Number(

//                 existingStockIn.PricePerUnit *
//                 existingStockIn.Quantity

//             );

//             if (oldCompany.totalDue < 0) {
//                 oldCompany.totalDue = 0;
//             }

//             await oldCompany.save();

//         }




//         // DELETE OLD LEDGER

//         await SupplierLedger.deleteMany({
//             stockInId: stockInId
//         });




//         // REVERSE OLD STOCK

//         item.Quantity =
//             Number(item.Quantity) -
//             Number(existingStockIn.Quantity);

//         if (item.Quantity < 0) {
//             item.Quantity = 0;
//         }




//         // NEW VALUES

//         const newQty = Number(request.body.Quantity);

//         const price =
//             Number(request.body.PricePerUnit) *
//             newQty;

//         const labourCost =
//             Number(request.body.LabourCostPerUnit) *
//             newQty;

//         const totalCost = price + labourCost;

//         const finalPrice = parseFloat(
//             (totalCost / newQty).toFixed(2)
//         );




//         // UPDATE BUYING PRICE

//         const buyingPrice = parseFloat(((

//             item.BuyingPrice * item.Quantity +

//             finalPrice * newQty

//         ) / (

//             item.Quantity + newQty

//         )).toFixed(2));




//         // APPLY NEW STOCK

//         item.Quantity =
//             Number(item.Quantity) + newQty;

//         item.BuyingPrice = buyingPrice;

//         await item.save();




//         // UPDATE STOCKIN

//         const updatedStock =
//             await StockIn.findByIdAndUpdate(

//                 stockInId,

//                 {

//                     Quantity: newQty,

//                     PricePerUnit:
//                         request.body.PricePerUnit,

//                     LabourCostPerUnit:
//                         request.body.LabourCostPerUnit,

//                     TotalCost: totalCost,

//                     FinalPrice: finalPrice,

//                     Date: request.body.Date,

//                     Company: request.body.Company,

//                 },

//                 { new: true }

//             );




//         // FIND NEW COMPANY

//         const newCompany = await Company.findOne({
//             Name: request.body.Company.toLowerCase()
//         });

//         if (!newCompany) {

//             return response.status(404).send({
//                 message: 'Company not found'
//             });

//         }




//         // ADD NEW COMPANY DUE

//         newCompany.totalDue = Number(
//             newCompany.totalDue
//         ) + Number(price);

//         await newCompany.save();




//         // CREATE NEW LEDGER

//         await SupplierLedger.create({

//             companyId: newCompany._id,

//             stockInId: updatedStock._id,

//             date: new Date(request.body.Date),

//             type: 'purchase',

//             amount: price,

//             description:
//                 `Updated purchase ${updatedStock.Name} x ${newQty}`,

//         });




//         return response.status(200).send(updatedStock);

//     } catch (error) {

//         return response.status(500).send({
//             message: error.message
//         });

//     }

// });
router.put('/:id', async (request, response) => {

    try {

        const stockInId = request.params.id;




        // FIND STOCKIN

        const existingStockIn =
            await StockIn.findById(stockInId);

        if (!existingStockIn) {

            return response.status(404).send({
                message: 'StockIn entry not found'
            });

        }




        // FIND OLD COMPANY

        const oldCompany = await Company.findOne({
            Name: existingStockIn.Company.toLowerCase()
        });




        // REMOVE OLD COMPANY DUE

        if (oldCompany) {

            oldCompany.totalDue = Number(
                oldCompany.totalDue
            ) - Number(

                existingStockIn.PricePerUnit *
                existingStockIn.Quantity

            );

            if (oldCompany.totalDue < 0) {
                oldCompany.totalDue = 0;
            }

            await oldCompany.save();

        }




        // DELETE OLD LEDGER

        await SupplierLedger.deleteMany({
            stockInId: stockInId
        });




        // NEW VALUES

        const newQty = Number(request.body.Quantity);

        const price =
            Number(request.body.PricePerUnit) *
            newQty;

        const labourCost =
            Number(request.body.LabourCostPerUnit) *
            newQty;

        const totalCost = price + labourCost;

        const finalPrice = parseFloat(
            (totalCost / newQty).toFixed(2)
        );




        // UPDATE STOCKIN

        const updatedStock =
            await StockIn.findByIdAndUpdate(

                stockInId,

                {

                    Quantity: newQty,

                    PricePerUnit:
                        request.body.PricePerUnit,

                    LabourCostPerUnit:
                        request.body.LabourCostPerUnit,

                    TotalCost: totalCost,

                    FinalPrice: finalPrice,

                    Date: request.body.Date,

                    Company: request.body.Company,

                },

                { new: true }

            );




        // RECALCULATE ITEM

        await recalculateItem(
            existingStockIn.ItemId
        );




        // FIND NEW COMPANY

        const newCompany = await Company.findOne({
            Name: request.body.Company.toLowerCase()
        });

        if (!newCompany) {

            return response.status(404).send({
                message: 'Company not found'
            });

        }




        // ADD NEW COMPANY DUE

        newCompany.totalDue = Number(
            newCompany.totalDue
        ) + Number(price);

        await newCompany.save();




        // CREATE NEW LEDGER

        await SupplierLedger.create({

            companyId: newCompany._id,

            stockInId: updatedStock._id,

            date: new Date(request.body.Date),

            type: 'purchase',

            amount: price,

            description:
                `Updated purchase ${updatedStock.Name} x ${newQty} (PPU : ${request.body.PricePerUnit})`,

        });




        return response.status(200).send(updatedStock);

    } catch (error) {

        return response.status(500).send({
            message: error.message
        });

    }

});
// router.put('/:id', async (request, response) => {
//   try {
//     const stockInId = request.params.id;

//     // Step 1: Fetch the existing stock-in entry
//     const existingStockIn = await StockIn.findById(stockInId);
//     if (!existingStockIn) {
//       return response.status(404).send({ message: 'StockIn entry not found' });
//     }

//     const previousItemId = existingStockIn.ItemId; // Old item
//     const newItemId = request.body.ItemId;         // New item (could be same)

//     const previousQty = existingStockIn.Quantity;
//     const previousFinalPrice = existingStockIn.FinalPrice;
//     const previousTotalValue = previousQty * previousFinalPrice;

//     const newQty = request.body.Quantity;
//     const newPrice = request.body.PricePerUnit;
//     const newLabour = request.body.LabourCostPerUnit;
//     const newTotalCost = newQty * newPrice + newQty * newLabour;
//     const newFinalPrice = parseFloat((newTotalCost / newQty).toFixed(2));

//     // Step 2: Handle rod quantity if this is a transformation (e.g. fittings from rod)
//     if (existingStockIn.Category.toLowerCase() === 'haru') {
//       const sourceItem = await Item.findOne({ Company: existingStockIn.Company, Category: 'rod' });

//       if (!sourceItem) {
//         return response.status(404).send({ message: 'Rod source item not found for transformation reversal' });
//       }

//       const updatedSourceItemQty = sourceItem.Quantity + previousQty - newQty;

//       if (updatedSourceItemQty < 0) {
//         return response.status(400).send({ message: 'Insufficient rod quantity to update transformation' });
//       }

//       sourceItem.Quantity = updatedSourceItemQty;
//       await sourceItem.save();
//     }

//     // Step 3: Reverse old stock effect from previous item
//     const previousItem = await Item.findById(previousItemId);
//     if (!previousItem) {
//       return response.status(404).send({ message: 'Previous item not found' });
//     }

//     const prevQty = previousItem.Quantity;
//     const prevValue = previousItem.BuyingPrice * prevQty;

//     const updatedPreviousQty = prevQty - previousQty;
//     const updatedPreviousValue = prevValue - previousTotalValue;

//     if (updatedPreviousQty < 0) {
//       return response.status(400).send({ message: 'Invalid quantity after reversing old stock' });
//     }

//     await Item.findByIdAndUpdate(previousItemId, {
//       Quantity: updatedPreviousQty,
//       BuyingPrice: updatedPreviousQty > 0 ? parseFloat((updatedPreviousValue / updatedPreviousQty).toFixed(2)) : 0
//     });

//     // Step 4: Apply new stock to the new item
//     const newItem = await Item.findById(newItemId);
//     if (!newItem) {
//       return response.status(404).send({ message: 'New item not found' });
//     }

//     const currentQty = newItem.Quantity;
//     const currentValue = newItem.BuyingPrice * currentQty;

//     const updatedQty = currentQty + newQty;
//     const updatedValue = currentValue + (newFinalPrice * newQty);

//     await Item.findByIdAndUpdate(newItemId, {
//       Quantity: updatedQty,
//       BuyingPrice: parseFloat((updatedValue / updatedQty).toFixed(2)),
//     });

//     // Step 5: Update StockIn entry
//     const updatedStock = await StockIn.findByIdAndUpdate(
//       stockInId,
//       {
//         Name: request.body.Name,
//         Company: request.body.Company,
//         Category: request.body.Category,
//         ItemId: newItemId,
//         Quantity: newQty,
//         PricePerUnit: newPrice,
//         LabourCostPerUnit: newLabour,
//         TotalCost: newTotalCost,
//         FinalPrice: newFinalPrice,
//         Date: request.body.Date,
//       },
//       { new: true }
//     );

//     return response.status(200).send(updatedStock);
//   } catch (error) {
//     return response.status(500).send({ message: error.message });
//   }
// });


// post request to transform rod into new item
router.post('/transform', async (request, response) => {
    try {
        const { Name, Company, Category, Quantity, LabourCostPerUnit, Date } = request.body;
        const itemId = request.body.ItemId;


        // Find source item to deduct (Rod from same Company)
        const sourceItem = await Item.findOne({ Company, Category: 'rod' });

        if (!sourceItem) {
            return response.status(404).send({ message: 'Source item (Rod) not found for this company' });
        }

        if (sourceItem.Quantity < Quantity) {
            return response.status(400).send({ message: 'Insufficient rod quantity to create new item' });
        }

        // Deduct quantity from source item (Rod)
        sourceItem.Quantity -= Quantity;
        await sourceItem.save();
        // Compute cost
        const PricePerUnit = sourceItem.BuyingPrice;
        const materialCost = sourceItem.BuyingPrice * Quantity;
        const labourCost = LabourCostPerUnit * Quantity;
        const totalCost = materialCost + labourCost;
        const finalPrice = parseFloat((totalCost / Quantity).toFixed(2));

        // Update or Create the new item (like ksrm haru)
        let newItem = await Item.findOne({ Name });
            // If it already exists, update quantity and recalculate average price
            const totalQty = newItem.Quantity + Quantity;
            const totalValue = (newItem.BuyingPrice * newItem.Quantity) + (finalPrice * Quantity);
            newItem.BuyingPrice = parseFloat((totalValue / totalQty).toFixed(2));
            newItem.Quantity = totalQty;
            await newItem.save();
        

        // Log the stock-in
        const stockInRecord = await StockIn.create({
            ItemId: itemId,
            Name,
            Company,
            Category,
            Quantity,
            PricePerUnit,
            LabourCostPerUnit,
            TotalCost: totalCost,
            FinalPrice: finalPrice,
            Date,
        });

        return response.status(201).send(stockInRecord);

    } catch (error) {
        return response.status(500).send({ message: error.message });
    }
});

// router.delete('/:id', async (request, response) => {

//     try {

//         const stockInId = request.params.id;

//         const stockIn =
//             await StockIn.findById(stockInId);

//         if (!stockIn) {

//             return response.status(404).send({
//                 message: 'StockIn not found'
//             });

//         }

//         // UPDATE ITEM

//         const item = await Item.findById(
//             stockIn.ItemId
//         );

//         if (item) {

//             item.Quantity -= stockIn.Quantity;

//             if (item.Quantity < 0) {
//                 item.Quantity = 0;
//             }
//             item.BuyingPrice = item.Quantity > 0 ? item.BuyingPrice : 0;
//             await item.save();

//         }




//         // UPDATE COMPANY DUE

//         const company = await Company.findOne({
//             Name: stockIn.Company.toLowerCase()
//         });

//         if (company) {

//             company.totalDue -= stockIn.TotalCost;

//             if (company.totalDue < 0) {
//                 company.totalDue = 0;
//             }

//             await company.save();

//         }




//         // DELETE LEDGER

//         await SupplierLedger.deleteMany({
//             stockInId: stockIn._id
//         });




//         // DELETE STOCKIN

//         await StockIn.findByIdAndDelete(stockInId);




//         return response.status(200).send({
//             message: 'StockIn deleted successfully'
//         });

//     } catch (error) {

//         return response.status(500).send({
//             message: error.message
//         });

//     }

// });

// router.delete('/:id', async (request, response) => {

//     try {

//         const stockInId = request.params.id;




//         // FIND STOCKIN

//         const existingStockIn =
//             await StockIn.findById(stockInId);

//         if (!existingStockIn) {

//             return response.status(404).send({
//                 message: 'StockIn entry not found'
//             });

//         }




//         // FIND ITEM

//         const item = await Item.findById(
//             existingStockIn.ItemId
//         );

//         if (!item) {

//             return response.status(404).send({
//                 message: 'Item not found'
//             });

//         }




//         // REVERSE ITEM STOCK

//         item.Quantity =
//             Number(item.Quantity) -
//             Number(existingStockIn.Quantity);

//         if (item.Quantity < 0) {
//             item.Quantity = 0;
//         }




//         // UPDATE BUYING PRICE

//         if (item.Quantity === 0) {

//             item.BuyingPrice = 0;

//         }

//         await item.save();




//         // FIND COMPANY

//         const company = await Company.findOne({
//             Name: existingStockIn.Company.toLowerCase()
//         });




//         // REMOVE COMPANY DUE

//         if (company) {

//             const amount =

//                 Number(existingStockIn.PricePerUnit) *
//                 Number(existingStockIn.Quantity);

//             company.totalDue =
//                 Number(company.totalDue) - amount;

//             if (company.totalDue < 0) {
//                 company.totalDue = 0;
//             }

//             await company.save();

//         }




//         // DELETE LEDGER ENTRIES

//         await SupplierLedger.deleteMany({
//             stockInId: stockInId
//         });




//         // DELETE STOCKIN

//         await StockIn.findByIdAndDelete(stockInId);




//         return response.status(200).send({
//             message: 'StockIn deleted successfully'
//         });

//     } catch (error) {

//         return response.status(500).send({
//             message: error.message
//         });

//     }

// });
// router.delete('/:id', async (request, response) => {

//     try {

//         const stockInId = request.params.id;




//         // FIND STOCKIN

//         const existingStockIn =
//             await StockIn.findById(stockInId);

//         if (!existingStockIn) {

//             return response.status(404).send({
//                 message: 'StockIn entry not found'
//             });

//         }




//         // FIND COMPANY

//         const company = await Company.findOne({
//             Name: existingStockIn.Company.toLowerCase()
//         });




//         // REMOVE COMPANY DUE

//         if (company) {

//             const amount =

//                 Number(existingStockIn.PricePerUnit) *
//                 Number(existingStockIn.Quantity);

//             company.totalDue =
//                 Number(company.totalDue) - amount;

//             if (company.totalDue < 0) {
//                 company.totalDue = 0;
//             }

//             await company.save();

//         }




//         // DELETE LEDGER

//         await SupplierLedger.deleteMany({
//             stockInId: stockInId
//         });




//         // DELETE STOCKIN

//         await StockIn.findByIdAndDelete(
//             stockInId
//         );




//         // RECALCULATE ITEM

//         await recalculateItem(
//             existingStockIn.ItemId
//         );




//         return response.status(200).send({
//             message: 'StockIn deleted successfully'
//         });

//     } catch (error) {

//         return response.status(500).send({
//             message: error.message
//         });

//     }

// });
// router.delete('/:id', async (request, response) => {
//     try {

//         const stockInId = request.params.id;

//         // FIND STOCKIN
//         const existingStockIn = await StockIn.findById(stockInId);

//         if (!existingStockIn) {
//             return response.status(404).send({
//                 message: 'StockIn entry not found'
//             });
//         }

//         // FIND COMPANY
//         const company = await Company.findOne({
//             Name: existingStockIn.Company.toLowerCase()
//         });

//         // REMOVE COMPANY DUE
//         if (company) {

//             const amount =
//                 Number(existingStockIn.PricePerUnit) *
//                 Number(existingStockIn.Quantity);

//             company.totalDue =
//                 Number(company.totalDue) - amount;

//             if (company.totalDue < 0) {
//                 company.totalDue = 0;
//             }

//             await company.save();
//         }

//         // DELETE LEDGER
//         await SupplierLedger.deleteMany({
//             stockInId: stockInId
//         });

//         // HARU REVERSAL
//         if (
//             existingStockIn.Category &&
//             existingStockIn.Category.toLowerCase() === 'haru'
//         ) {

//             const rodItem = await Item.findOne({
//                 Company: existingStockIn.Company.toLowerCase(),
//                 Category: 'rod'
//             });

//             if (rodItem) {

//                 rodItem.Quantity += Number(existingStockIn.Quantity);

//                 await rodItem.save();
//             }
//         }

//         // DELETE STOCKIN
//         await StockIn.findByIdAndDelete(stockInId);

//         // RECALCULATE THE DELETED ITEM
//         await recalculateItem(existingStockIn.ItemId);

//         return response.status(200).send({
//             message: 'StockIn deleted successfully'
//         });

//     } catch (error) {

//         console.error(error);

//         return response.status(500).send({
//             message: error.message
//         });
//     }
// });
router.delete('/:id', async (request, response) => {
    try {

        const stockInId = request.params.id;

        // FIND STOCKIN
        const existingStockIn = await StockIn.findById(stockInId);

        if (!existingStockIn) {
            return response.status(404).send({
                message: 'StockIn entry not found'
            });
        }

        const isHaru =
            existingStockIn.Category &&
            existingStockIn.Category.toLowerCase() === 'haru';

        // ONLY FOR NON-HARU ITEMS
        if (!isHaru) {

            // FIND COMPANY
            const company = await Company.findOne({
                Name: existingStockIn.Company.toLowerCase()
            });

            // REMOVE COMPANY DUE
            if (company) {

                const amount =
                    Number(existingStockIn.PricePerUnit) *
                    Number(existingStockIn.Quantity);

                company.totalDue =
                    Number(company.totalDue) - amount;

                if (company.totalDue < 0) {
                    company.totalDue = 0;
                }

                await company.save();
            }

            // DELETE SUPPLIER LEDGER
            await SupplierLedger.deleteMany({
                stockInId: stockInId
            });
        }

        // HARU REVERSAL
        if (isHaru) {

            const rodItem = await Item.findOne({
                Company: existingStockIn.Company.toLowerCase(),
                Category: 'rod'
            });

            if (rodItem) {

                rodItem.Quantity += Number(existingStockIn.Quantity);

                await rodItem.save();
            }
        }

        // DELETE STOCKIN RECORD
        await StockIn.findByIdAndDelete(stockInId);

        // RECALCULATE ITEM
        await recalculateItem(
            existingStockIn.ItemId
        );

        return response.status(200).send({
            message: 'StockIn deleted successfully'
        });

    } catch (error) {

        console.error(error);

        return response.status(500).send({
            message: error.message
        });
    }
});
// router.delete('/:id', async (request, response) => {
//   try {
//     const stockInId = request.params.id;

//     // Step 1: Find the StockIn record to delete
//     const stockInRecord = await StockIn.findById(stockInId);
//     if (!stockInRecord) {
//       return response.status(404).send({ message: 'StockIn record not found' });
//     }

//     const { ItemId, Quantity, FinalPrice, Category, Company } = stockInRecord;

//     // Step 2: Find the item from the stock-in
//     const item = await Item.findById(ItemId);
//     if (!item) {
//       return response.status(404).send({ message: 'Associated item not found' });
//     }

//     // Step 3: Calculate values to revert
//     const stockValue = FinalPrice * Quantity;
//     const updatedQty = item.Quantity - Quantity;

//     if (updatedQty < 0) {
//       return response.status(400).send({ message: 'Cannot delete: insufficient item quantity in stock' });
//     }

//     let newBuyingPrice = 0;
//     if (updatedQty === 0) {
//       newBuyingPrice = 0;
//     } else {
//       const totalValue = item.BuyingPrice * item.Quantity - stockValue;
//       newBuyingPrice = parseFloat((totalValue / updatedQty).toFixed(2));
//     }

//     // Step 4: Update the item
//     await Item.findByIdAndUpdate(ItemId, {
//       Quantity: updatedQty,
//       BuyingPrice: newBuyingPrice,
//     });

//     // Step 5: If this was a transformation, return the rod quantity
//     if (Category.toLowerCase() === 'haru') {
//       const rodItem = await Item.findOne({ Company, Category: 'rod' });

//       if (!rodItem) {
//         return response.status(404).send({ message: 'Rod source item not found for reversal' });
//       }

//       rodItem.Quantity += Quantity;
//       await rodItem.save();
//     }

//     // Step 6: Delete the stock-in record
//     await StockIn.findByIdAndDelete(stockInId);

//     return response.status(200).send({ message: 'StockIn record deleted and item updated successfully' });
//   } catch (error) {
//     return response.status(500).send({ message: error.message });
//   }
// });


// router.delete('/:id', async (request, response) => {
//     try {
//         const item = await StockIn.findById(request.params.id);
//         if (!item) {
//             return response.status(404).send({ message: 'Stock in item not found' });
//         }
//         await StockIn.findByIdAndDelete(request.params.id);
//         return response.status(200).send({ message: 'Stock in item deleted successfully' });
//     } catch (error) {
//         return response.status(500).send({ message: error.message });
//     }
// });

export default router;