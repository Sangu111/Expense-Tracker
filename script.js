
// script.js
// Expense Tracker Functionality

// =============================
// DOM ELEMENT SELECTORS
// =============================
// Get references to all necessary DOM elements

// Selectors for DOM elements (updated for new features)
const transactionsList = document.getElementById('transactionList');
const balanceDisplay = document.getElementById('balance');
const form = document.getElementById('transactionForm');
const nameInput = document.getElementById('transactionName');
const amountInput = document.getElementById('transactionAmount');
const dateInput = document.getElementById('transactionDate');
const categoryInput = document.getElementById('transactionCategory');
const typeInput = document.getElementById('transactionType');
const filterDateFrom = document.getElementById('filterDateFrom');
const filterDateTo = document.getElementById('filterDateTo');
const filterCategory = document.getElementById('filterCategory');
const applyFiltersBtn = document.getElementById('applyFilters');
const clearFiltersBtn = document.getElementById('clearFilters');
const monthlySummaryDiv = document.getElementById('monthlySummary');

const exportCSVBtn = document.getElementById('exportCSV');
const categoryPieChartCanvas = document.getElementById('categoryPieChart');
const monthlyBarChartCanvas = document.getElementById('monthlyBarChart');
let categoryPieChart = null;
let monthlyBarChart = null;

// =============================
// DATA STORAGE
// =============================
// transactions: all transactions
// filteredTransactions: transactions after applying filters
let transactions = [];
let filteredTransactions = [];

// Load transactions from localStorage
// Called on app start to restore previous data
function loadTransactions() {
  const data = localStorage.getItem('transactions');
  transactions = data ? JSON.parse(data) : [];
}

// Save transactions to localStorage
// Called after any add/delete to persist data
function saveTransactions() {
  localStorage.setItem('transactions', JSON.stringify(transactions));
}

// Calculate and update balance
// Updates the balance display based on the provided list (all or filtered)
function updateSummary(list = transactions) {
  const amounts = list.map(t => t.amount);
  const total = amounts.reduce((acc, item) => acc + item, 0).toFixed(2);
  balanceDisplay.innerText = total;
}

// Render transactions to the DOM
// Displays the list of transactions (all or filtered) in the UI
function renderTransactions(list = transactions) {
  transactionsList.innerHTML = '';
  list.forEach((t) => {
    const sign = t.type === 'expense' ? '-' : '+';
    const item = document.createElement('li');
    item.classList.add('transaction-item', t.type);
    item.innerHTML = `
      <span>${t.name}</span>
      <span>${sign}$${Math.abs(t.amount)}</span>
      <span>${t.date}</span>
      <span>${t.category}</span>
      <button class="delete-btn" onclick="deleteTransaction(${t.id})">x</button>
    `;
    transactionsList.appendChild(item);
  });
  updateCharts(list);
}

// Add new transaction
// Handles form submission to add a new transaction
function addTransaction(e) {
  e.preventDefault();
  // Validate all fields
  if (
    nameInput.value.trim() === '' ||
    amountInput.value.trim() === '' ||
    dateInput.value.trim() === '' ||
    categoryInput.value.trim() === ''
  ) {
    alert('Please fill all fields');
    return;
  }
  // Prepare transaction object
  const amount = typeInput.value === 'expense' ? -Math.abs(+amountInput.value) : Math.abs(+amountInput.value);
  const transaction = {
    id: Date.now(),
    name: nameInput.value,
    amount: amount,
    date: dateInput.value,
    category: categoryInput.value,
    type: typeInput.value
  };
  transactions.push(transaction);
  saveTransactions();
  renderTransactions();
  updateSummary();
  updateMonthlySummary();
  // Reset form fields
  nameInput.value = '';
  amountInput.value = '';
  dateInput.value = '';
  categoryInput.value = '';
}

// Delete transaction
// Removes a transaction by id and updates UI/storage
function deleteTransaction(id) {
  transactions = transactions.filter(t => t.id !== id);
  saveTransactions();
  renderTransactions();
  updateSummary();
  updateMonthlySummary();
}


// Filter transactions by date and category
// Applies filters and updates the displayed list and summaries
function filterTransactions() {
  let list = [...transactions];
  if (filterDateFrom.value) {
    list = list.filter(t => t.date >= filterDateFrom.value);
  }
  if (filterDateTo.value) {
    list = list.filter(t => t.date <= filterDateTo.value);
  }
  if (filterCategory.value) {
    list = list.filter(t => t.category === filterCategory.value);
  }
  filteredTransactions = list;
  renderTransactions(filteredTransactions);
  updateSummary(filteredTransactions);
  updateMonthlySummary(filteredTransactions);
}

// Clear all filters and show all transactions
function clearFilters() {
  filterDateFrom.value = '';
  filterDateTo.value = '';
  filterCategory.value = '';
  renderTransactions();
  updateSummary();
  updateMonthlySummary();
}

// Monthly summary
// Updates the monthly summary table for the provided list
function updateMonthlySummary(list = transactions) {
  const summary = {};
  list.forEach(t => {
    const [year, month] = t.date.split('-');
    const key = `${year}-${month}`;
    if (!summary[key]) summary[key] = { income: 0, expense: 0 };
    if (t.type === 'income') summary[key].income += Math.abs(t.amount);
    else summary[key].expense += Math.abs(t.amount);
  });
  let html = '<table><tr><th>Month</th><th>Income</th><th>Expense</th></tr>';
  for (const key in summary) {
    html += `<tr><td>${key}</td><td>$${summary[key].income.toFixed(2)}</td><td>$${summary[key].expense.toFixed(2)}</td></tr>`;
  }
  html += '</table>';
  monthlySummaryDiv.innerHTML = html;
}

// Update charts
// Draws/updates the pie and bar charts for category and monthly breakdowns
function updateCharts(list = transactions) {
  // Pie chart: category breakdown (expenses only)
  const categoryTotals = {};
  list.filter(t => t.type === 'expense').forEach(t => {
    if (!categoryTotals[t.category]) categoryTotals[t.category] = 0;
    categoryTotals[t.category] += Math.abs(t.amount);
  });
  const pieLabels = Object.keys(categoryTotals);
  const pieData = Object.values(categoryTotals);
  if (categoryPieChart) categoryPieChart.destroy();
  categoryPieChart = new Chart(categoryPieChartCanvas, {
    type: 'pie',
    data: {
      labels: pieLabels,
      datasets: [{
        data: pieData,
        backgroundColor: [
          '#f44336', '#4caf50', '#2196f3', '#ff9800', '#9c27b0', '#607d8b'
        ]
      }]
    },
    options: {
      plugins: { legend: { position: 'bottom' } },
      responsive: false
    }
  });

  // Bar chart: monthly income/expense
  const monthly = {};
  list.forEach(t => {
    const [year, month] = t.date.split('-');
    const key = `${year}-${month}`;
    if (!monthly[key]) monthly[key] = { income: 0, expense: 0 };
    if (t.type === 'income') monthly[key].income += Math.abs(t.amount);
    else monthly[key].expense += Math.abs(t.amount);
  });
  const barLabels = Object.keys(monthly);
  const incomeData = barLabels.map(k => monthly[k].income);
  const expenseData = barLabels.map(k => monthly[k].expense);
  if (monthlyBarChart) monthlyBarChart.destroy();
  monthlyBarChart = new Chart(monthlyBarChartCanvas, {
    type: 'bar',
    data: {
      labels: barLabels,
      datasets: [
        {
          label: 'Income',
          data: incomeData,
          backgroundColor: '#4caf50'
        },
        {
          label: 'Expense',
          data: expenseData,
          backgroundColor: '#f44336'
        }
      ]
    },
    options: {
      responsive: false,
      plugins: { legend: { position: 'bottom' } },
      scales: { y: { beginAtZero: true } }
    }
  });
}

// Export as CSV
// Allows the user to download all (or filtered) transactions as a CSV file
function exportCSV() {
  const list = filteredTransactions.length ? filteredTransactions : transactions;
  const header = 'Name,Amount,Date,Category,Type\n';
  const rows = list.map(t => `${t.name},${t.amount},${t.date},${t.category},${t.type}`).join('\n');
  const csv = header + rows;
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'transactions.csv';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// Initialize app
// Loads data, renders UI, and sets up initial state
function init() {
  loadTransactions();
  renderTransactions();
  updateSummary();
  updateMonthlySummary();
}

// Event listeners for form, filters, and export
form.addEventListener('submit', addTransaction);
applyFiltersBtn.addEventListener('click', filterTransactions);
clearFiltersBtn.addEventListener('click', clearFilters);
exportCSVBtn.addEventListener('click', exportCSV);
// Expose deleteTransaction for inline button usage
window.deleteTransaction = deleteTransaction;
// Start the app
init();
