// Data State
let inventory = JSON.parse(localStorage.getItem('sm_inventory')) || [
  { id: 'RM1', name: 'Raw Fabric', type: 'raw', stock: 100, unit: 'meters', cost: 10 },
  { id: 'RM2', name: 'Buttons', type: 'raw', stock: 500, unit: 'pcs', cost: 0.5 },
  { id: 'FG1', name: 'Designer Shirt', type: 'finished', stock: 10, unit: 'pcs', price: 1500, formula: [{ id: 'RM1', qty: 2 }, { id: 'RM2', qty: 8 }] }
];

let transactions = JSON.parse(localStorage.getItem('sm_transactions')) || [];
let sales = JSON.parse(localStorage.getItem('sm_sales')) || [];
let currentSaleItems = [];

function saveData() {
  localStorage.setItem('sm_inventory', JSON.stringify(inventory));
  localStorage.setItem('sm_transactions', JSON.stringify(transactions));
  localStorage.setItem('sm_sales', JSON.stringify(sales));
}

// Helper: Get element safely
function getEl(id) {
  const el = document.getElementById(id);
  if (!el) console.warn(`Element with ID "${id}" not found.`);
  return el;
}

// Navigation
function initNavigation() {
  document.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const target = link.getAttribute('data-target');
      if (!target) return;

      document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
      link.classList.add('active');

      document.querySelectorAll('.page-section').forEach(s => s.classList.remove('active'));
      const section = document.getElementById(target);
      if (section) section.classList.add('active');

      renderPage(target);
    });
  });
}

function updateGlobalStats() {
  const totalStockValue = inventory.reduce((acc, item) => acc + (item.stock * (item.cost || 0)), 0);
  const totalSales = sales.reduce((acc, sale) => acc + sale.total, 0);

  const stockEl = getEl('stat-stock-value');
  const salesEl = getEl('stat-total-sales');
  const itemsEl = getEl('stat-total-items');

  if (stockEl) stockEl.textContent = `PKR ${totalStockValue.toLocaleString()}`;
  if (salesEl) salesEl.textContent = `PKR ${totalSales.toLocaleString()}`;
  if (itemsEl) itemsEl.textContent = inventory.length;
}

function renderPage(page) {
  updateGlobalStats();
  switch (page) {
    case 'dashboard': renderDashboard(); break;
    case 'inventory': renderInventory(); break;
    case 'purchases': renderPurchases(); break;
    case 'production': renderProduction(); break;
    case 'sales': renderSales(); break;
    case 'history': renderHistory(); break;
    case 'reports': renderReports(); break;
  }
}

// Dashboard
function renderDashboard() {
  const recentSales = sales.slice(-5).reverse();
  const tableBody = getEl('recent-sales-table');
  if (!tableBody) return;
  tableBody.innerHTML = recentSales.map(sale => `
    <tr>
      <td>${sale.id}</td>
      <td>${sale.customer}</td>
      <td>${new Date(sale.date).toLocaleDateString()}</td>
      <td>PKR ${sale.total.toFixed(2)}</td>
      <td><span class="badge badge-success">Completed</span></td>
    </tr>
  `).join('');
}

// Inventory
function renderInventory() {
  const tableBody = getEl('inventory-table');
  if (!tableBody) return;
  tableBody.innerHTML = inventory.map(item => `
    <tr>
      <td><span class="badge ${item.type === 'raw' ? 'badge-warning' : 'badge-success'}">${item.type.toUpperCase()}</span></td>
      <td>${item.id}</td>
      <td>${item.name}</td>
      <td>${item.stock} ${item.unit}</td>
      <td>PKR ${(item.cost || (item.price / 1.5)).toFixed(2)}</td>
      <td>PKR ${((item.stock * (item.cost || (item.price / 1.5)))).toLocaleString()}</td>
      <td>
        <button onclick="openEditModal('${item.id}')" class="btn btn-outline" style="padding: 0.25rem 0.5rem; font-size: 0.75rem;">Edit</button>
      </td>
    </tr>
  `).join('');
}

// Edit Inventory Logic
window.openEditModal = function(id) {
  const item = inventory.find(i => i.id === id);
  if (!item) return;

  getEl('edit-item-id').value = item.id;
  getEl('edit-item-name').value = item.name;
  getEl('edit-item-price').value = item.type === 'raw' ? (item.cost || 0) : (item.price || 0);
  getEl('edit-item-stock').value = item.stock;
  getEl('edit-item-price-label').textContent = item.type === 'raw' ? 'Cost Price (PKR)' : 'Selling Price (PKR)';

  getEl('edit-inventory-modal').classList.add('active');
};

window.saveInventoryEdit = function() {
  const id = getEl('edit-item-id').value;
  const newName = getEl('edit-item-name').value;
  const newPrice = parseFloat(getEl('edit-item-price').value);
  const newStock = parseFloat(getEl('edit-item-stock').value);

  if (!newName || isNaN(newPrice) || isNaN(newStock)) {
    return alert('Please enter valid details');
  }

  const item = inventory.find(i => i.id === id);
  if (!item) return;

  const stockDiff = newStock - item.stock;

  // Update Item
  item.name = newName;
  if (item.type === 'raw') {
    item.cost = newPrice;
  } else {
    item.price = newPrice;
  }
  
  if (stockDiff !== 0) {
    item.stock = newStock;
    transactions.push({
      id: 'ADJ-' + Date.now(),
      type: 'Adjustment',
      item: item.name,
      qty: stockDiff,
      date: new Date().toISOString(),
      details: `Manual adjustment from ${newStock - stockDiff} to ${newStock}`
    });
  }

  saveData();
  renderInventory();
  getEl('edit-inventory-modal').classList.remove('active');
  alert('Inventory updated!');
};

// Purchases
function renderPurchases() {
  const select = getEl('purchase-item-select');
  if (!select) return;
  const rawMaterials = inventory.filter(i => i.type === 'raw');
  select.innerHTML = '<option value="">Select Material</option>' +
    rawMaterials.map(i => `<option value="${i.id}">${i.name} (${i.unit})</option>`).join('');
}

// Production
function renderProduction() {
  const select = getEl('produce-item-select');
  if (!select) return;
  const finishedGoods = inventory.filter(i => i.type === 'finished');
  select.innerHTML = '<option value="">Select Product</option>' +
    finishedGoods.map(i => `<option value="${i.id}">${i.name}</option>`).join('');
}

// Sales
function renderSales() {
  const select = getEl('sale-item-select');
  if (!select) return;
  const finishedGoods = inventory.filter(i => i.type === 'finished');
  select.innerHTML = '<option value="">Select Product...</option>' +
    finishedGoods.map(i => `<option value="${i.id}">${i.name} (Stock: ${i.stock})</option>`).join('');
  
  const priceInput = getEl('sale-item-price');
  if (priceInput) priceInput.value = '';
  updateSaleTable();
}

function updateSalePriceDefault() {
  const select = getEl('sale-item-select');
  const priceInput = getEl('sale-item-price');
  if (!select || !priceInput) return;

  const itemId = select.value;
  if (!itemId) {
    priceInput.value = '';
    return;
  }
  const item = inventory.find(i => i.id === itemId);
  if (item) priceInput.value = item.price;
}

function updateSaleTable() {
  const container = getEl('current-sale-items');
  const totalEl = getEl('sale-total-display');
  if (!container || !totalEl) return;

  let total = 0;
  container.innerHTML = currentSaleItems.length > 0 
    ? currentSaleItems.map((item, index) => {
        total += item.subtotal;
        return `
          <div style="display: flex; justify-content: space-between; border-bottom: 1px solid #eee; padding: 0.5rem 0;">
            <div style="display: flex; flex-direction: column;">
                <span style="font-weight: 600;">${item.name}</span>
                <span style="font-size: 0.75rem; color: #666;">${item.qty} x PKR ${item.price}</span>
            </div>
            <div style="display: flex; align-items: center; gap: 0.5rem;">
                <span style="font-weight: 600;">PKR ${item.subtotal.toFixed(2)}</span>
                <button onclick="removeFromSale(${index})" style="background: none; border: none; color: #ef4444; cursor: pointer; padding: 0 4px;">&times;</button>
            </div>
          </div>
        `;
      }).join('')
    : '<p style="text-align: center; color: #999; font-size: 0.875rem;">No items in cart</p>';

  totalEl.textContent = `PKR ${total.toFixed(2)}`;
}

window.removeFromSale = function(index) {
  currentSaleItems.splice(index, 1);
  updateSaleTable();
};

function generateInvoicePreview(sale) {
  const printArea = getEl('invoice-print-area');
  if (!printArea) return;
  printArea.innerHTML = `
    <div style="font-family: sans-serif; max-width: 800px; margin: auto; padding: 20px; border: 1px solid #eee;">
      <div style="display: flex; justify-content: space-between; border-bottom: 2px solid #333; padding-bottom: 1rem; margin-bottom: 2rem;">
        <div>
          <h1 style="color: #4f46e5; margin: 0;">StockMaster Pro</h1>
          <p style="margin: 0; color: #666;">Inventory & Production Experts</p>
        </div>
        <div style="text-align: right;">
          <h2 style="margin: 0;">INVOICE</h2>
          <p style="margin: 4px 0;">ID: ${sale.id}</p>
          <p style="margin: 0;">Date: ${new Date(sale.date).toLocaleDateString()}</p>
        </div>
      </div>
      
      <div style="margin-bottom: 2rem;">
        <strong style="color: #666;">BILL TO:</strong>
        <p style="font-size: 1.1rem; margin: 5px 0; font-weight: 600;">${sale.customer}</p>
      </div>
      
      <table style="width: 100%; border-collapse: collapse; margin-bottom: 2rem;">
        <thead>
          <tr style="background: #f8fafc;">
            <th style="padding: 12px; border: 1px solid #e2e8f0; text-align: left;">Item</th>
            <th style="padding: 12px; border: 1px solid #e2e8f0; text-align: right;">Price</th>
            <th style="padding: 12px; border: 1px solid #e2e8f0; text-align: right;">Qty</th>
            <th style="padding: 12px; border: 1px solid #e2e8f0; text-align: right;">Total</th>
          </tr>
        </thead>
        <tbody>
          ${sale.items.map(item => `
            <tr>
              <td style="padding: 12px; border: 1px solid #e2e8f0;">${item.name}</td>
              <td style="padding: 12px; border: 1px solid #e2e8f0; text-align: right;">PKR ${item.price.toLocaleString()}</td>
              <td style="padding: 12px; border: 1px solid #e2e8f0; text-align: right;">${item.qty}</td>
              <td style="padding: 12px; border: 1px solid #e2e8f0; text-align: right;">PKR ${item.subtotal.toLocaleString()}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
      
      <div style="text-align: right; font-size: 1.5rem; margin-top: 1rem;">
        <span style="color: #666; font-size: 1rem;">Grand Total:</span>
        <strong style="color: #4f46e5;">PKR ${sale.total.toLocaleString()}</strong>
      </div>
      
      <div style="margin-top: 4rem; text-align: center; color: #94a3b8; font-size: 0.875rem; border-top: 1px solid #e2e8f0; padding-top: 1rem;">
        <p>Thank you for your business! This is a computer-generated invoice.</p>
      </div>
    </div>
  `;
}

// Add New Inventory Item Logic
window.toggleFormulaField = function() {
  const type = getEl('new-item-type').value;
  const formulaContainer = getEl('formula-container');
  const priceLabel = getEl('new-item-price-label');
  
  if (type === 'finished') {
    formulaContainer.style.display = 'block';
    priceLabel.textContent = 'Selling Price (PKR)';
  } else {
    formulaContainer.style.display = 'none';
    priceLabel.textContent = 'Cost per unit (PKR)';
  }
};

window.saveNewInventoryItem = function() {
  const type = getEl('new-item-type').value;
  const name = getEl('new-item-name').value;
  const unit = getEl('new-item-unit').value;
  const stock = parseFloat(getEl('new-item-stock').value) || 0;
  const price = parseFloat(getEl('new-item-price').value);
  const formulaStr = getEl('new-item-formula').value;

  if (!name || !unit || isNaN(price)) return alert('Please fill required fields (Name, Unit, Price)');

  const id = (type === 'raw' ? 'RM' : 'FG') + (inventory.length + 1);
  const newItem = { id, name, type, stock, unit };
  
  if (type === 'raw') {
    newItem.cost = price;
  } else {
    newItem.price = price;
    try {
      newItem.formula = formulaStr ? JSON.parse(formulaStr) : [];
    } catch(e) {
      return alert('Formula must be a valid JSON array. e.g. [{"id":"RM1", "qty":2}]');
    }
  }

  inventory.push(newItem);
  saveData();
  renderInventory();
  getEl('add-item-modal').classList.remove('active');
  
  // Clear inputs
  getEl('new-item-name').value = '';
  getEl('new-item-unit').value = '';
  getEl('new-item-stock').value = '';
  getEl('new-item-price').value = '';
  getEl('new-item-formula').value = '';
  
  alert('Item added successfully!');
};

// History with Delete
function renderHistory() {
  const tableBody = getEl('history-table');
  if (!tableBody) return;
  tableBody.innerHTML = transactions.slice().reverse().map((t, idx) => {
    // Reverse index to get original index in transactions array
    const originalIdx = transactions.length - 1 - idx;
    return `
      <tr>
        <td>${new Date(t.date).toLocaleString()}</td>
        <td>${t.id}</td>
        <td><span class="badge ${t.type === 'Purchase' ? 'badge-warning' : (t.type === 'Sale' ? 'badge-success' : (t.type === 'Adjustment' ? 'badge-outline' : 'badge-danger'))}">${t.type}</span></td>
        <td>${t.item}</td>
        <td>${t.qty > 0 ? '+' : ''}${t.qty}</td>
        <td>${t.details}</td>
        <td>
          <button onclick="deleteTransaction(${originalIdx})" class="btn btn-outline" style="padding: 0.25rem 0.5rem; color: #ef4444; border-color: #fee2e2;">Delete</button>
        </td>
      </tr>
    `;
  }).join('');
}

window.deleteTransaction = function(index) {
  if (confirm('Are you sure you want to delete this historical record? This will not revert stock changes.')) {
    transactions.splice(index, 1);
    saveData();
    renderHistory();
  }
};

// Reports
function renderReports() {
  const totalPurchases = transactions.filter(t => t.type === 'Purchase').reduce((acc, t) => {
    const item = inventory.find(i => i.name === t.item);
    return acc + (t.qty * (item?.cost || 0));
  }, 0);
  const totalSales = sales.reduce((acc, s) => acc + s.total, 0);

  const salesEl = getEl('report-total-sales');
  const purchasesEl = getEl('report-total-purchases');
  const profitEl = getEl('report-gross-profit');

  if (salesEl) salesEl.textContent = `PKR ${totalSales.toLocaleString()}`;
  if (purchasesEl) purchasesEl.textContent = `PKR ${totalPurchases.toLocaleString()}`;
  if (profitEl) profitEl.textContent = `PKR ${(totalSales - totalPurchases).toLocaleString()}`;
}

// Event Listeners setup
function setupEventListeners() {
  console.log("Setting up event listeners...");

  // Purchases
  const addPurchaseBtn = getEl('add-purchase-btn');
  if (addPurchaseBtn) {
    addPurchaseBtn.addEventListener('click', () => {
      const itemId = getEl('purchase-item-select').value;
      const qty = parseFloat(getEl('purchase-qty').value);
      const cost = parseFloat(getEl('purchase-cost').value);
      if (!itemId || isNaN(qty) || isNaN(cost)) return alert('Please fill all fields');
      const item = inventory.find(i => i.id === itemId);
      item.stock += qty;
      item.cost = cost;
      transactions.push({ id: 'PUR-' + Date.now(), type: 'Purchase', item: item.name, qty: qty, date: new Date().toISOString(), details: `Added ${qty} ${item.unit}` });
      saveData();
      renderPurchases();
      renderPage('inventory'); // Ensure inventory table updates if navigated
      updateGlobalStats();
      
      // Reset inputs
      getEl('purchase-qty').value = "";
      getEl('purchase-cost').value = "";
      getEl('purchase-item-select').value = "";

      alert('Purchase added!');
    });
  }

  // Production
  const produceBtn = getEl('produce-btn');
  if (produceBtn) {
    produceBtn.addEventListener('click', () => {
      const productId = getEl('produce-item-select').value;
      const qty = parseInt(getEl('produce-qty').value);
      if (!productId || isNaN(qty)) return alert('Please fill all fields');
      const product = inventory.find(i => i.id === productId);
      let checkPassed = true;
      product.formula.forEach(req => {
        const material = inventory.find(m => m.id === req.id);
        if (material.stock < (req.qty * qty)) {
          checkPassed = false;
          alert(`Insufficient ${material.name}`);
        }
      });
      if (!checkPassed) return;
      product.formula.forEach(req => { inventory.find(m => m.id === req.id).stock -= (req.qty * qty); });
      product.stock += qty;
      transactions.push({ id: 'PRD-' + Date.now(), type: 'Production', item: product.name, qty: qty, date: new Date().toISOString(), details: `Produced ${qty} units` });
      saveData();
      renderProduction();
      updateGlobalStats();
      
      // Reset inputs
      getEl('produce-qty').value = "";
      getEl('produce-item-select').value = "";

      alert('Production complete!');
    });
  }

  // Sales Page Select Auto-Price
  const saleItemSelect = getEl('sale-item-select');
  if (saleItemSelect) {
    saleItemSelect.addEventListener('change', updateSalePriceDefault);
  }

  // Add to Sale Cart
  const addToSaleBtn = getEl('add-to-sale-btn');
  if (addToSaleBtn) {
    addToSaleBtn.addEventListener('click', () => {
      console.log("Add button clicked");
      const itemId = getEl('sale-item-select').value;
      const qty = parseInt(getEl('sale-qty').value);
      const price = parseFloat(getEl('sale-item-price').value);

      if (!itemId || isNaN(qty) || isNaN(price)) {
        return alert('Check item, qty, and price!');
      }

      const item = inventory.find(i => i.id === itemId);
      if (item.stock < qty) return alert('Insufficient stock!');

      currentSaleItems.push({
        id: item.id,
        name: item.name,
        qty: qty,
        price: price,
        subtotal: price * qty
      });

      console.log("Item added to cart:", currentSaleItems);
      updateSaleTable();
      
      // Reset inputs
      getEl('sale-qty').value = "1";
      getEl('sale-item-select').value = "";
      getEl('sale-item-price').value = "";
    });
  }

  // Complete Sale & Generate Invoice
  const completeSaleBtn = getEl('complete-sale-btn');
  if (completeSaleBtn) {
    completeSaleBtn.addEventListener('click', () => {
      console.log("Complete Sale clicked");
      const customer = getEl('customer-name').value;
      if (!customer || currentSaleItems.length === 0) {
        return alert('Customer name and items required');
      }

      const total = currentSaleItems.reduce((acc, i) => acc + i.subtotal, 0);
      const sale = {
        id: 'SAL-' + Date.now().toString().slice(-6),
        customer: customer,
        date: new Date().toISOString(),
        items: [...currentSaleItems],
        total: total
      };

      // Deduct Stock
      currentSaleItems.forEach(cartItem => {
        const item = inventory.find(i => i.id === cartItem.id);
        if (item) item.stock -= cartItem.qty;
      });

      sales.push(sale);
      transactions.push({ 
        id: sale.id, 
        type: 'Sale', 
        item: sale.items.map(i => i.name).join(', '), 
        qty: sale.items.reduce((acc, i) => acc + i.qty, 0), 
        date: sale.date, 
        details: `Customer: ${customer} | Total Items: ${sale.items.length}` 
      });

      saveData();
      generateInvoicePreview(sale);
      
      // Reset
      currentSaleItems = [];
      getEl('customer-name').value = '';
      updateSaleTable();
      alert('Sale Completed!');
    });
  }

  // Print Invoice
  const printInvoiceBtn = getEl('print-invoice-btn');
  if (printInvoiceBtn) {
    printInvoiceBtn.addEventListener('click', () => {
      window.print();
    });
  }

  // Calculator inputs removed: ['calc-cost', 'calc-margin'].forEach(id => {
  //   const el = getEl(id);
  //   if (el) el.addEventListener('input', calculatePrice);
  // });
}

// Global initialization
document.addEventListener('DOMContentLoaded', () => {
  initNavigation();
  setupEventListeners();
  renderPage('dashboard');
  
  // Expose global functions for HTML inline calls if needed
  window.updateSalePriceDefault = updateSalePriceDefault;
});
