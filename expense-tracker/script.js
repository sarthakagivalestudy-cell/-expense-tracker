/* =========================================================
   Expense Tracker — script.js
   Vanilla JavaScript. All data is saved in localStorage.
   ========================================================= */

/* ---------- Constants ---------- */
const CATEGORIES = {
  Food: '🍔',
  Transportation: '🚌',
  Education: '📚',
  Shopping: '🛍️',
  Entertainment: '🎬',
  Bills: '🧾',
  Healthcare: '🩺',
  Other: '📦',
};
const TXN_KEY = 'expenseTracker.transactions';
const BUDGET_KEY = 'expenseTracker.budget';
const WARN_AT = 0.8; // show a warning once 80% of the budget is spent

/* ---------- Helpers ---------- */
const $ = (id) => document.getElementById(id);
const round2 = (n) => Math.round(n * 100) / 100;
const money = (n) => new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 2,
}).format(n);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const pad = (n) => String(n).padStart(2, '0');

// Today's date as "YYYY-MM-DD" in local time
const todayISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
const thisMonth = () => todayISO().slice(0, 7); // "YYYY-MM"

// Build the date from its parts so timezones can't shift it by a day
function formatDate(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

// Show a money value and colour it red when negative
function setAmount(el, value) {
  el.textContent = money(value);
  el.classList.toggle('neg', value < 0);
}

/* ---------- Storage ---------- */
function load(key, fallback) {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return value ?? fallback;
  } catch {
    return fallback; // corrupted data: start fresh instead of crashing
  }
}

function persist(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    notify('Could not save your data. Browser storage may be full or blocked.', 'error');
  }
}

/* ---------- State ---------- */
let transactions = load(TXN_KEY, []);
let budget = load(BUDGET_KEY, 0);
if (!Array.isArray(transactions)) transactions = [];
if (typeof budget !== 'number') budget = 0;

/* ---------- Notifications ---------- */
let toastTimer;
function notify(message, type = 'success') {
  const toast = $('toast');
  toast.textContent = message;
  toast.className = `toast show ${type}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (toast.className = 'toast'), 2600);
}

/* ---------- Calculations ---------- */
// Adds up income and expenses for a list of transactions
function totalsOf(list) {
  return list.reduce(
    (acc, t) => {
      acc[t.type] = round2(acc[t.type] + t.amount);
      return acc;
    },
    { income: 0, expense: 0 }
  );
}

/* ---------- Add / edit form ---------- */
const form = $('txn-form');

// Reads the form and checks every required field
function readForm() {
  const title = $('title').value.trim();
  const rawAmount = $('amount').value;
  const amount = parseFloat(rawAmount);
  const category = $('category').value;
  const date = $('date').value;
  const errors = {};

  if (!title) errors.title = 'Please enter a title.';
  if (rawAmount === '' || Number.isNaN(amount)) errors.amount = 'Please enter an amount.';
  else if (amount <= 0) errors.amount = 'Amount must be greater than zero.';
  if (!category) errors.category = 'Please choose a category.';
  if (!date) errors.date = 'Please pick a date.';

  return {
    errors,
    data: {
      title,
      amount: round2(amount),
      type: $('type').value,
      category,
      date,
      description: $('description').value.trim(),
    },
  };
}

// Shows the error under each field (pass nothing to clear them)
function showErrors(errors = {}) {
  document.querySelectorAll('.err').forEach((el) => {
    el.textContent = errors[el.dataset.for] || '';
  });
}

// Returns the form to "add" mode
function resetForm() {
  form.reset();
  $('edit-id').value = '';
  $('date').value = todayISO();
  $('form-title').textContent = 'Add Transaction';
  $('submit-btn').textContent = 'Add Transaction';
  $('cancel-btn').hidden = true;
  showErrors();
}

form.addEventListener('submit', (e) => {
  e.preventDefault();
  const { data, errors } = readForm();
  showErrors(errors);

  if (Object.keys(errors).length) {
    notify('Please fix the highlighted fields.', 'error');
    return;
  }

  const editId = $('edit-id').value;
  if (editId) {
    // Update the existing record so no duplicate is created
    transactions = transactions.map((t) => (t.id === editId ? { ...t, ...data } : t));
    notify('Transaction updated');
  } else {
    transactions.push({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      ...data,
    });
    notify('Transaction added');
  }

  persist(TXN_KEY, transactions);
  resetForm();
  render();
});

$('cancel-btn').addEventListener('click', resetForm);

// Loads a transaction into the form for editing
function startEdit(id) {
  const t = transactions.find((x) => x.id === id);
  if (!t) return;

  $('edit-id').value = t.id;
  $('title').value = t.title;
  $('amount').value = t.amount;
  $('type').value = t.type;
  $('category').value = t.category;
  $('date').value = t.date;
  $('description').value = t.description || '';

  $('form-title').textContent = 'Edit Transaction';
  $('submit-btn').textContent = 'Update Transaction';
  $('cancel-btn').hidden = false;
  showErrors();
  window.scrollTo({ top: 0, behavior: 'smooth' });
  $('title').focus();
}

// Removes a transaction after the user confirms
function deleteTxn(id) {
  const t = transactions.find((x) => x.id === id);
  if (!t || !confirm(`Delete "${t.title}"? This cannot be undone.`)) return;

  transactions = transactions.filter((x) => x.id !== id);
  persist(TXN_KEY, transactions);
  if ($('edit-id').value === id) resetForm();
  render();
  notify('Transaction deleted');
}

// One listener handles every Edit and Delete button in the list
$('list').addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-action]');
  if (!btn) return;
  if (btn.dataset.action === 'edit') startEdit(btn.dataset.id);
  else deleteTxn(btn.dataset.id);
});

/* ---------- Budget ---------- */
$('budget-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const value = parseFloat($('budget-input').value);
  if (!(value > 0)) {
    notify('Enter a budget greater than zero.', 'error');
    return;
  }

  budget = round2(value);
  persist(BUDGET_KEY, budget);
  $('budget-input').value = '';
  render();
  notify('Monthly budget saved');
});

// Shows the remaining budget and any warning, given this month's spending
function renderBudget(spent) {
  const remainingEl = $('remaining');
  const alertEl = $('alert');
  const barEl = $('budget-bar');
  const pct = budget ? spent / budget : 0;

  $('budget-input').placeholder = budget ? `Current: ${money(budget)}` : 'e.g. 20000';
  barEl.firstElementChild.style.width = `${Math.min(pct, 1) * 100}%`;
  barEl.className = pct > 1 ? 'over' : pct >= WARN_AT ? 'warn' : '';

  if (!budget) {
    remainingEl.textContent = 'Not set';
    remainingEl.classList.remove('neg');
    $('budget-text').textContent = 'No monthly budget set yet.';
    alertEl.hidden = true;
    return;
  }

  setAmount(remainingEl, round2(budget - spent));
  $('budget-text').textContent =
    `${money(spent)} spent of ${money(budget)} this month (${Math.round(pct * 100)}%).`;

  if (pct > 1) {
    showAlert('danger', `You are over budget by ${money(round2(spent - budget))} this month.`);
  } else if (pct >= WARN_AT) {
    showAlert('warn', `You have used ${Math.round(pct * 100)}% of your monthly budget.`);
  } else {
    alertEl.hidden = true;
  }
}

function showAlert(type, text) {
  const alertEl = $('alert');
  alertEl.className = `alert ${type}`;
  alertEl.textContent = text;
  alertEl.hidden = false;
}

/* ---------- Transaction history ---------- */
// Applies search, filters and sorting, then draws the list
function renderHistory() {
  const listEl = $('list');

  if (!transactions.length) {
    listEl.innerHTML = '<li class="empty">No transactions yet. Add your first one above.</li>';
    return;
  }

  const query = $('search').value.trim().toLowerCase();
  const category = $('filter-category').value;
  const type = $('filter-type').value;
  const dir = $('sort').value === 'oldest' ? 1 : -1;

  const visible = transactions
    .filter((t) =>
      t.title.toLowerCase().includes(query) &&
      (!category || t.category === category) &&
      (!type || t.type === type))
    .sort((a, b) => dir * a.date.localeCompare(b.date));

  if (!visible.length) {
    listEl.innerHTML = '<li class="empty">No transactions match your search or filters.</li>';
    return;
  }

  listEl.innerHTML = visible.map((t) => {
    const isIncome = t.type === 'income';
    return `
      <li class="txn">
        <span class="icon" aria-hidden="true">${CATEGORIES[t.category] || '📦'}</span>
        <div class="txn-info">
          <strong>${esc(t.title)}</strong>
          <div class="meta">
            <span>${isIncome ? 'Income' : 'Expense'}</span>
            <span>${esc(t.category)}</span>
            <span>${formatDate(t.date)}</span>
            ${t.description ? `<span>${esc(t.description)}</span>` : ''}
          </div>
        </div>
        <span class="amt ${isIncome ? 'pos' : 'neg'}">${isIncome ? '+' : '−'}${money(t.amount)}</span>
        <div class="actions">
          <button class="btn ghost small" data-action="edit" data-id="${t.id}">Edit</button>
          <button class="btn ghost small del" data-action="delete" data-id="${t.id}">Delete</button>
        </div>
      </li>`;
  }).join('');
}

/* ---------- Monthly summary ---------- */
// Totals and category breakdown for the month chosen in the picker
function renderSummary() {
  const month = $('summary-month').value || thisMonth();
  const list = transactions.filter((t) => t.date.startsWith(month));
  const { income, expense } = totalsOf(list);

  $('m-income').textContent = money(income);
  $('m-expense').textContent = money(expense);
  setAmount($('m-savings'), round2(income - expense));

  // Sum expenses per category
  const byCategory = {};
  list
    .filter((t) => t.type === 'expense')
    .forEach((t) => {
      byCategory[t.category] = round2((byCategory[t.category] || 0) + t.amount);
    });

  const rows = Object.entries(byCategory).sort((a, b) => b[1] - a[1]);

  $('categories').innerHTML = rows.length
    ? rows.map(([cat, amt]) => {
        const share = expense ? (amt / expense) * 100 : 0;
        return `
          <li>
            <div class="cat-head">
              <span>${CATEGORIES[cat] || '📦'} ${esc(cat)}</span>
              <span>${money(amt)} (${Math.round(share)}%)</span>
            </div>
            <div class="bar"><div style="width:${share}%"></div></div>
          </li>`;
      }).join('')
    : '<li class="empty">No expenses recorded for this month.</li>';
}

/* ---------- Render everything ---------- */
function render() {
  const all = totalsOf(transactions);
  const spentThisMonth = totalsOf(
    transactions.filter((t) => t.date.startsWith(thisMonth()))
  ).expense;

  setAmount($('balance'), round2(all.income - all.expense));
  $('income').textContent = money(all.income);
  $('expenses').textContent = money(all.expense);

  renderBudget(spentThisMonth);
  renderHistory();
  renderSummary();
}

/* ---------- Start up ---------- */
function init() {
  const options = Object.entries(CATEGORIES)
    .map(([name, icon]) => `<option value="${name}">${icon} ${name}</option>`)
    .join('');
  $('category').insertAdjacentHTML('beforeend', options);
  $('filter-category').insertAdjacentHTML('beforeend', options);

  $('summary-month').value = thisMonth();

  $('search').addEventListener('input', renderHistory);
  ['filter-category', 'filter-type', 'sort'].forEach((id) =>
    $(id).addEventListener('change', renderHistory));
  $('summary-month').addEventListener('change', renderSummary);

  resetForm();
  render();
}

init();
