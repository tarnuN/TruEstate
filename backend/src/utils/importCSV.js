// src/utils/importCsv.js  (memory-safe version)
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import csv from 'csv-parser';
import mongoose from 'mongoose';
import Sale from '../models/Sale.js';

dotenv.config();

const DEFAULT_CSV = path.resolve(process.cwd(), 'dataset.csv');
const BATCH_SIZE = 200; // small safe batch

function getVal(row, keys) {
  for (const k of keys) {
    if (row[k] !== undefined) return row[k];
    const found = Object.keys(row).find(x => x.toLowerCase() === k.toLowerCase());
    if (found) return row[found];
  }
  return undefined;
}

function parseNumber(v) {
  if (v === undefined || v === null || v === '') return null;
  const n = Number(String(v).replace(/[^0-9.\-]/g, ''));
  return Number.isNaN(n) ? null : n;
}

function parseTags(raw) {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw.map(s => String(s).trim()).filter(Boolean);
  return String(raw).split(/[;,|]/).map(s => s.trim()).filter(Boolean);
}

async function runImport(csvPath = DEFAULT_CSV, drop = false) {
  if (!process.env.MONGO_URI) {
    console.error('MONGO_URI not set in .env');
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected to MongoDB for import');

  if (drop) {
    try { await mongoose.connection.db.collection('sales').drop(); } catch(e) { /* ignore */ }
    console.log('Dropped existing sales collection');
  }

  if (!fs.existsSync(csvPath)) {
    console.error('CSV not found:', csvPath);
    process.exit(1);
  }

  const stream = fs.createReadStream(csvPath).pipe(csv({ mapHeaders: ({ header }) => header.trim() }));

  let batch = [];
  let total = 0;
  let paused = false;
  const flushBatch = async () => {
    if (!batch.length) return;
    const toInsert = batch;
    batch = [];
    try {
      await Sale.insertMany(toInsert, { ordered: false });
    } catch (err) {
      console.error('Insert error (continuing):', err.message || err);
    }
  };

  console.log('Starting import from:', csvPath);

  for await (const row of stream) {
    const transactionId = getVal(row, ['Transaction ID','transaction_id','TransactionId','transactionId']) || `txn_${Date.now()}_${Math.random().toString(36).slice(2,8)}`;
    const customerId = getVal(row, ['Customer ID','customer_id','customerId']) || '';
    const customerName = getVal(row, ['Customer Name','customer_name','customerName']) || '';
    const phoneNumber = getVal(row, ['Phone Number','phone_number','phone','Phone']) || '';
    const gender = getVal(row, ['Gender','gender']) || '';
    const age = parseNumber(getVal(row, ['Age','age'])) || null;
    const customerRegion = getVal(row, ['Customer Region','customer_region','Region','region']) || '';
    const customerType = getVal(row, ['Customer Type','customer_type']) || '';

    const productId = getVal(row, ['Product ID','product_id','productId']) || '';
    const productName = getVal(row, ['Product Name','product_name','productName']) || '';
    const brand = getVal(row, ['Brand','brand']) || '';
    const productCategory = getVal(row, ['Product Category','product_category','category']) || '';
    const tags = parseTags(getVal(row, ['Tags','tags','tag']));

    const quantity = parseNumber(getVal(row, ['Quantity','quantity','Qty'])) || 0;
    const pricePerUnit = parseNumber(getVal(row, ['Price per Unit','price_per_unit','price'])) || 0;
    const discountPercentage = parseNumber(getVal(row, ['Discount Percentage','discount_percentage','discount'])) || 0;
    const totalAmount = parseNumber(getVal(row, ['Total Amount','total_amount'])) || 0;
    const finalAmount = parseNumber(getVal(row, ['Final Amount','final_amount'])) || 0;

    const dateRaw = getVal(row, ['Date','date','Transaction Date','transaction_date']);
    const date = dateRaw ? new Date(dateRaw) : null;

    const paymentMethod = getVal(row, ['Payment Method','payment_method','Payment']) || '';
    const orderStatus = getVal(row, ['Order Status','order_status']) || '';
    const deliveryType = getVal(row, ['Delivery Type','delivery_type']) || '';

    const storeId = getVal(row, ['Store ID','store_id']) || '';
    const storeLocation = getVal(row, ['Store Location','store_location']) || '';
    const salespersonId = getVal(row, ['Salesperson ID','salesperson_id','sales_person_id']) || '';
    const employeeName = getVal(row, ['Employee Name','employee_name','employee']) || '';

    batch.push({
      transactionId, customerId, customerName, phoneNumber, gender, age, customerRegion, customerType,
      productId, productName, brand, productCategory, tags,
      quantity, pricePerUnit, discountPercentage, totalAmount, finalAmount,
      date, paymentMethod, orderStatus, deliveryType,
      storeId, storeLocation, salespersonId, employeeName
    });

    total++;

    if (batch.length >= BATCH_SIZE) {
      // Pause stream by awaiting flush (for-await loop already provides backpressure)
      await flushBatch();
    }
  } // end for-await

  // flush remaining
  await flushBatch();

  console.log('Import complete. Total rows:', total);
  await mongoose.disconnect();
  process.exit(0);
}

// CLI
const argv = process.argv.slice(2);
const csvPath = argv.find(a => !a.startsWith('--') && a.endsWith('.csv'));
const dropFlag = argv.includes('--drop');

runImport(csvPath, dropFlag).catch(err => {
  console.error('Import failed:', err);
  process.exit(1);
});
