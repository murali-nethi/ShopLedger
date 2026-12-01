'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const invoice = require('../lib/invoice');
const pricing = require('../lib/pricing');

function item(id, name, price, qty, hsn, gstRate) {
  return { id, name, sku: 'TEST-' + id, price, qty, hsn, gstRate };
}

function characterize(orderId, items, coupon, expectedInvoice, expectedPricing) {
  const order = { id: orderId, items, coupon };
  const actualInvoice = invoice.computeInvoiceFigures(order);
  const actualPricing = pricing.computeTotals(items, coupon);

  assert.deepEqual(actualInvoice, expectedInvoice, 'invoice figures');
  assert.deepEqual({
    subtotal: actualPricing.subtotal,
    discount: actualPricing.discount,
    taxable: actualPricing.taxable,
    tax: actualPricing.tax,
    cgst: actualPricing.cgst,
    sgst: actualPricing.sgst,
    total: actualPricing.total,
    lines: actualPricing.lines.map(({ discount, taxable, tax, net }) => ({ discount, taxable, tax, net }))
  }, expectedPricing, 'checkout pricing figures');
}

test('CURRENT BEHAVIOUR: order #1001 invoice for 5% and 12% items without coupon', () => {
  characterize(1001, [
    item(1, 'Rice', 640, 1, '1006', 5),
    item(6, 'Ghee', 450, 1, '0405', 12)
  ], '', {
    subtotal: 1090,
    discount: 0,
    tax: 86,
    cgst: 43,
    sgst: 43,
    total: 1176,
    rows: [
      { name: 'Rice', sku: 'TEST-1', hsn: '1006', qty: 1, price: 640, gstPercent: 5, line: 640, lineTax: 32 },
      { name: 'Ghee', sku: 'TEST-6', hsn: '0405', qty: 1, price: 450, gstPercent: 12, line: 450, lineTax: 54 }
    ]
  }, {
    subtotal: 1090,
    discount: 0,
    taxable: 1090,
    tax: 86,
    cgst: 43,
    sgst: 43,
    total: 1176,
    lines: [
      { discount: 0, taxable: 640, tax: 32, net: 672 },
      { discount: 0, taxable: 450, tax: 54, net: 504 }
    ]
  });
});

test('CURRENT BEHAVIOUR: order #1002 invoice applies SAVE10 before GST', () => {
  characterize(1002, [
    item(1, 'Rice', 640, 1, '1006', 5),
    item(6, 'Ghee', 450, 1, '0405', 12)
  ], 'SAVE10', {
    subtotal: 1090,
    discount: 109,
    tax: 77.4,
    cgst: 38.7,
    sgst: 38.7,
    total: 1058.4,
    rows: [
      { name: 'Rice', sku: 'TEST-1', hsn: '1006', qty: 1, price: 640, gstPercent: 5, line: 640, lineTax: 28.8 },
      { name: 'Ghee', sku: 'TEST-6', hsn: '0405', qty: 1, price: 450, gstPercent: 12, line: 450, lineTax: 48.6 }
    ]
  }, {
    subtotal: 1090,
    discount: 109,
    taxable: 981,
    tax: 77.4,
    cgst: 38.7,
    sgst: 38.7,
    total: 1058.4,
    lines: [
      { discount: 64, taxable: 576, tax: 28.8, net: 604.8 },
      { discount: 45, taxable: 405, tax: 48.6, net: 453.6 }
    ]
  });
});

test('CURRENT BEHAVIOUR: order #1004 invoice applies SAVE10 ₹150 cap before GST', () => {
  characterize(1004, [
    item(5, 'Groundnut Oil', 1120, 2, '1508', 5)
  ], 'SAVE10', {
    subtotal: 2240,
    discount: 150,
    tax: 104.5,
    cgst: 52.25,
    sgst: 52.25,
    total: 2194.5,
    rows: [
      { name: 'Groundnut Oil', sku: 'TEST-5', hsn: '1508', qty: 2, price: 1120, gstPercent: 5, line: 2240, lineTax: 104.5 }
    ]
  }, {
    subtotal: 2240,
    discount: 150,
    taxable: 2090,
    tax: 104.5,
    cgst: 52.25,
    sgst: 52.25,
    total: 2194.5,
    lines: [
      { discount: 150, taxable: 2090, tax: 104.5, net: 2194.5 }
    ]
  });
});

test('CURRENT BEHAVIOUR: order #1008 invoice for all 18% items without coupon', () => {
  characterize(1008, [
    item(8, 'Tea', 140, 1, '0902', 18),
    item(9, 'Coffee', 310, 1, '0901', 18),
    item(12, 'Sherbet', 180, 1, '2106', 18)
  ], '', {
    subtotal: 630,
    discount: 0,
    tax: 113.4,
    cgst: 56.7,
    sgst: 56.7,
    total: 743.4,
    rows: [
      { name: 'Tea', sku: 'TEST-8', hsn: '0902', qty: 1, price: 140, gstPercent: 18, line: 140, lineTax: 25.2 },
      { name: 'Coffee', sku: 'TEST-9', hsn: '0901', qty: 1, price: 310, gstPercent: 18, line: 310, lineTax: 55.8 },
      { name: 'Sherbet', sku: 'TEST-12', hsn: '2106', qty: 1, price: 180, gstPercent: 18, line: 180, lineTax: 32.4 }
    ]
  }, {
    subtotal: 630,
    discount: 0,
    taxable: 630,
    tax: 113.4,
    cgst: 56.7,
    sgst: 56.7,
    total: 743.4,
    lines: [
      { discount: 0, taxable: 140, tax: 25.2, net: 165.2 },
      { discount: 0, taxable: 310, tax: 55.8, net: 365.8 },
      { discount: 0, taxable: 180, tax: 32.4, net: 212.4 }
    ]
  });
});

test('invoice matches checkout HSN slabs and capped coupon before tax', () => {
  const items = [
    { id: 5, name: 'Groundnut Oil', sku: 'TEST-5', price: 1120, qty: 1, hsn: '1508' },
    { id: 6, name: 'Ghee', sku: 'TEST-6', price: 1120, qty: 1, hsn: '0405' }
  ];
  const order = { id: 1004, items, coupon: 'SAVE10' };
  const checkout = pricing.computeTotals(items, 'SAVE10');
  const actual = invoice.computeInvoiceFigures(order);

  assert.deepEqual({
    subtotal: actual.subtotal,
    discount: actual.discount,
    tax: actual.tax,
    cgst: actual.cgst,
    sgst: actual.sgst,
    total: actual.total
  }, {
    subtotal: 2240,
    discount: 150,
    tax: 177.65,
    cgst: 88.83,
    sgst: 88.82,
    total: 2267.65
  });
  assert.deepEqual(actual.rows.map(({ gstPercent, lineTax }) => ({ gstPercent, lineTax })), [
    { gstPercent: 5, lineTax: 52.25 },
    { gstPercent: 12, lineTax: 125.4 }
  ]);
  assert.deepEqual({
    subtotal: actual.subtotal,
    discount: actual.discount,
    tax: actual.tax,
    total: actual.total,
    lines: actual.rows.map(({ gstPercent, lineTax }) => ({ gstPercent, lineTax }))
  }, {
    subtotal: checkout.subtotal,
    discount: checkout.discount,
    tax: checkout.tax,
    total: checkout.total,
    lines: checkout.lines.map(({ gstPercent, tax }) => ({ gstPercent, lineTax: tax }))
  });
});
