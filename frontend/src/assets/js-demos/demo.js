/* Module 12 - JavaScript fundamentals. Small, framework-free helpers used by index.html. */

// Variables and functions -------------------------------------------------
const TAX_RATE = 0.05;                       // const: cannot be re-assigned
let counter = 0;                             // let: block scoped, can change

function formatPrice(value, currency = 'RS') {   // default parameter
  return `${currency}${Number(value).toFixed(2)}`; // template literal
}
const addTax = (price) => price * (1 + TAX_RATE);   // arrow function

// Arrays / objects / JSON ----------------------------------------------------
const sampleCart = [
  { name: 'Paracetamol 500mg', price: 3.5, qty: 2 },
  { name: 'Vitamin C 500mg', price: 8.95, qty: 1 },
];
const cartTotal = (items) => items.reduce((sum, i) => sum + i.price * i.qty, 0);

// Promises + async/await -----------------------------------------------------
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function fakeStockCheckPromise(name) {
  return new Promise((resolve, reject) => {
    setTimeout(() => (name ? resolve({ name, inStock: true }) : reject(new Error('Name required'))), 300);
  });
}

async function checkStock(name) {
  try {
    const result = await fakeStockCheckPromise(name);   // await pauses until the promise settles
    return `${result.name}: ${result.inStock ? 'in stock' : 'out of stock'}`;
  } catch (error) {
    return `Error: ${error.message}`;
  }
}

// Fetch API + JSON -----------------------------------------------------------
async function searchMedicines(term) {
  const response = await fetch(`/api/medicines?search=${encodeURIComponent(term)}&pageSize=5`);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const data = await response.json();                   // JSON -> JavaScript object
  return data.items.map((m) => `${m.name} - ${formatPrice(m.price)}`);
}

// DOM + events ---------------------------------------------------------------
function log(message) {
  const output = document.getElementById('output');
  const line = document.createElement('div');           // create DOM node
  line.textContent = message;                           // textContent is XSS-safe
  output.prepend(line);
}

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('btn-count').addEventListener('click', () => log(`Button clicked ${++counter} time(s)`));
  document.getElementById('btn-total').addEventListener('click', () =>
    log(`Cart total: ${formatPrice(cartTotal(sampleCart))} (with tax ${formatPrice(addTax(cartTotal(sampleCart)))})`));
  document.getElementById('btn-json').addEventListener('click', () => {
    const text = JSON.stringify(sampleCart);            // object -> JSON string
    log(`JSON.stringify: ${text}`);
    log(`JSON.parse again: ${JSON.parse(text)[0].name}`);
  });
  document.getElementById('btn-async').addEventListener('click', async () => {
    log('Checking stock...');
    log(await checkStock('Ibuprofen 400mg'));
    await wait(200);
    log(await checkStock(''));
  });
  document.getElementById('search-form').addEventListener('submit', async (event) => {
    event.preventDefault();                             // stop the page reload
    const term = document.getElementById('term').value.trim();
    try {
      (await searchMedicines(term)).forEach(log);
    } catch (error) {
      log(`Fetch failed (is the API running?): ${error.message}`);
    }
  });
});
