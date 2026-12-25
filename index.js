import express from 'express';
import { PORT, mongoDBURL } from './config.js';
import cors from 'cors';
import mongoose from 'mongoose';
import categoryRoute from './routes/categoryRoute.js';
import companyRoute from './routes/companyRoute.js';
import itemRoute from './routes/itemRoute.js';
import stockInRoute from './routes/StockInRoute.js';
import stockOutRoute from './routes/stockOutRoute.js';
import authRouter from './routes/authRoute.js';
import adminRouter from './routes/adminsRoute.js'
import clientRoute from './routes/ClientsRoute.js';
import expenseRoute from './routes/expenseRoute.js';
import cashInfoRoute from './routes/cashInfoRoute.js';
import supplierLedgerRoutes from './routes/SupplierLedgerRoutes.js';

const app = express();
app.use(express.json());
app.use(cors());
app.use('/supplierledger', supplierLedgerRoutes);
app.use('/categories', categoryRoute);
app.use('/companies', companyRoute);
app.use('/items', itemRoute);
app.use('/stockin', stockInRoute);
app.use('/stockout', stockOutRoute);
app.use('/admins', adminRouter)
app.use('/auth',authRouter)
app.use('/clients', clientRoute);
app.use('/expenses', expenseRoute);
app.use('/cashinfo', cashInfoRoute);
app.get('/', (req, res) => {
  res.send('Hello World!');
});
// Connect to MongoDB without blocking the app export
mongoose
  .connect(mongoDBURL)
  .then(() => {
    console.log('Connected to MongoDB');
  })
  .catch((error) => {
    console.error('MongoDB connection error:', error);
  });

// Only run app.listen() when developing locally
if (process.env.NODE_ENV !== 'production') {
  app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
  });
}

// REQUIRED for Vercel with ES Modules ("import"):
export default app;
