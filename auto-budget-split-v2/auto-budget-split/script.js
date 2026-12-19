const STORAGE_KEY = 'auto_budget_split_data_v1';

const incomeInput = document.getElementById('incomeInput');
const needsRange = document.getElementById('needsRange');
const wantsRange = document.getElementById('wantsRange');
const savingsRange = document.getElementById('savingsRange');
const needsPctEl = document.getElementById('needsPct');
const wantsPctEl = document.getElementById('wantsPct');
const savingsPctEl = document.getElementById('savingsPct');

const needsAmountEl = document.getElementById('needsAmount');
const wantsAmountEl = document.getElementById('wantsAmount');
const savingsAmountEl = document.getElementById('savingsAmount');
const needsRemainingEl = document.getElementById('needsRemaining');
const wantsRemainingEl = document.getElementById('wantsRemaining');
const savingsRemainingEl = document.getElementById('savingsRemaining');

const expenseForm = document.getElementById('expenseForm');
const expenseName = document.getElementById('expenseName');
const expenseAmount = document.getElementById('expenseAmount');
const expenseCategory = document.getElementById('expenseCategory');
const expenseList = document.getElementById('expenseList');
const emptyState = document.getElementById('emptyState');
const exportBtn = document.getElementById('exportBtn');
const resetBtn = document.getElementById('resetBtn');
const presetBtns = document.querySelectorAll('.preset-btn');

let state = loadState();

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved) return saved;
  } catch (e) {}
  return {
    income: 0,
    needsPct: 50,
    wantsPct: 30,
    savingsPct: 20,
    expenses: []
  };
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function formatPHP(val) {
  return '₱' + Number(val || 0).toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

function syncUI() {
  incomeInput.value = state.income || '';
  needsRange.value = state.needsPct;
  wantsRange.value = state.wantsPct;
  savingsRange.value = state.savingsPct;

  needsPctEl.textContent = state.needsPct;
  wantsPctEl.textContent = state.wantsPct;
  savingsPctEl.textContent = state.savingsPct;

  const needsBudget = state.income * (state.needsPct / 100);
  const wantsBudget = state.income * (state.wantsPct / 100);
  const savingsBudget = state.income * (state.savingsPct / 100);

  let spentNeeds = 0;
  let spentWants = 0;
  let spentSavings = 0;

  state.expenses.forEach(item => {
    if (item.category === 'needs') spentNeeds += item.amount;
    if (item.category === 'wants') spentWants += item.amount;
    if (item.category === 'savings') spentSavings += item.amount;
  });

  needsAmountEl.textContent = formatPHP(needsBudget);
  wantsAmountEl.textContent = formatPHP(wantsBudget);
  savingsAmountEl.textContent = formatPHP(savingsBudget);

  needsRemainingEl.textContent = `Remaining: ${formatPHP(needsBudget - spentNeeds)}`;
  wantsRemainingEl.textContent = `Remaining: ${formatPHP(wantsBudget - spentWants)}`;
  savingsRemainingEl.textContent = `Saved: ${formatPHP(spentSavings)}`;

  renderExpenses();
}

function renderExpenses() {
  expenseList.innerHTML = '';
  emptyState.style.display = state.expenses.length === 0 ? 'block' : 'none';

  state.expenses.forEach((item, index) => {
    const li = document.createElement('li');
    li.className = 'expense-item';
    li.innerHTML = `
      <div class="expense-meta">
        <strong>${item.name}</strong>
        <span>${item.category} • ${item.date}</span>
      </div>
      <div class="expense-right">
        <strong>${formatPHP(item.amount)}</strong>
        <button class="delete-btn" data-index="${index}" title="Delete">✕</button>
      </div>
    `;
    expenseList.appendChild(li);
  });

  document.querySelectorAll('.delete-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const idx = Number(e.target.dataset.index);
      state.expenses.splice(idx, 1);
      saveState();
      syncUI();
    });
  });
}

function updateSplit(needs, wants) {
  let n = Math.min(90, Math.max(10, Number(needs)));
  let w = Math.min(100 - n, Math.max(0, Number(wants)));
  let s = 100 - n - w;

  state.needsPct = n;
  state.wantsPct = w;
  state.savingsPct = s;
  saveState();
  syncUI();
}

incomeInput.addEventListener('input', () => {
  state.income = Math.max(0, Number(incomeInput.value) || 0);
  saveState();
  syncUI();
});

needsRange.addEventListener('input', () => {
  presetBtns.forEach(b => b.classList.remove('active'));
  updateSplit(needsRange.value, state.wantsPct);
});

wantsRange.addEventListener('input', () => {
  presetBtns.forEach(b => b.classList.remove('active'));
  updateSplit(state.needsPct, wantsRange.value);
});

presetBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    presetBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    updateSplit(btn.dataset.needs, btn.dataset.wants);
  });
});

expenseForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const name = expenseName.value.trim();
  const amount = Number(expenseAmount.value);
  const category = expenseCategory.value;

  if (!name || amount <= 0) return;

  state.expenses.unshift({
    name,
    amount,
    category,
    date: new Date().toLocaleDateString('en-PH')
  });

  expenseName.value = '';
  expenseAmount.value = '';
  saveState();
  syncUI();
});

exportBtn.addEventListener('click', () => {
  if (state.expenses.length === 0) return;
  const rows = [['Date', 'Item', 'Category', 'Amount (PHP)']];
  state.expenses.forEach(item => {
    rows.push([item.date, `"${item.name.replace(/"/g, '""')}"`, item.category, item.amount]);
  });
  const csv = rows.map(r => r.join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'auto-budget-split.csv';
  a.click();
  URL.revokeObjectURL(url);
});

resetBtn.addEventListener('click', () => {
  if (confirm('Are you sure you want to clear all expenses?')) {
    state.expenses = [];
    saveState();
    syncUI();
  }
});

// Register Service Worker for Offline/PWA support
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  });
}

syncUI();
