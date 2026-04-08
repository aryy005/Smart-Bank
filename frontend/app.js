// app.js - Smart Banking Controller v2.0
const API_BASE = 'http://localhost:5000/api';

// State Management
let state = {
  user: null,
  token: null,
  data: null,
  isRegistering: false,
  currentView: 'dashboard'
};

// UI Selectors
const UI = {
  authScreen: document.getElementById('authScreen'),
  appShell: document.getElementById('appShell'),
  authForm: document.getElementById('authForm'),
  authTitle: document.getElementById('authTitle'),
  authBtn: document.getElementById('authBtn'),
  regFields: document.getElementById('regFields'),
  toggleAuth: document.getElementById('toggleAuth'),
  
  views: {
    dashboard: document.getElementById('dashboardView'),
    transactions: document.getElementById('transactionsView'),
    goals: document.getElementById('goalsView'),
    profile: null // Not implemented in markup yet but placeholder
  },
  
  userName: document.getElementById('userName'),
  userAvatar: document.getElementById('userAvatar'),
  totalBalance: document.getElementById('totalBalance'),
  accountsList: document.getElementById('accountsList'),
  recentTransactions: document.getElementById('recentTransactions'),
  goalsDisplay: document.getElementById('goalsDisplay'),
  
  modalOverlay: document.getElementById('modalOverlay'),
  closeModal: document.getElementById('closeModal'),
  newTransferBtn: document.getElementById('newTransferBtn'),
  transferForm: document.getElementById('transferForm'),
  transferFrom: document.getElementById('transferFrom'),
  
  navItems: document.querySelectorAll('.nav-item'),
  logoutBtn: document.getElementById('logoutBtn')
};

// --- Initialization ---

const init = () => {
  setupEventListeners();
  checkSession();
};

const setupEventListeners = () => {
  // Auth Toggle
  UI.toggleAuth.addEventListener('click', (e) => {
    e.preventDefault();
    state.isRegistering = !state.isRegistering;
    UI.authTitle.innerText = state.isRegistering ? 'Create Account' : 'Welcome Back';
    UI.authBtn.innerText = state.isRegistering ? 'Sign Up' : 'Sign In';
    UI.regFields.classList.toggle('hidden', !state.isRegistering);
    UI.toggleAuth.innerText = state.isRegistering ? 'Sign In' : 'Sign Up';
  });

  // Auth Submit
  UI.authForm.addEventListener('submit', handleAuth);

  // Navigation
  UI.navItems.forEach(item => {
    item.addEventListener('click', (e) => {
      e.preventDefault();
      switchView(item.dataset.view);
    });
  });

  // Logout
  UI.logoutBtn.addEventListener('click', logout);

  // Modal
  UI.newTransferBtn.addEventListener('click', () => {
    populateTransferAccountSelect();
    UI.modalOverlay.classList.remove('hidden');
  });
  UI.closeModal.addEventListener('click', () => UI.modalOverlay.classList.add('hidden'));
  UI.modalOverlay.addEventListener('click', (e) => {
    if(e.target === UI.modalOverlay) UI.modalOverlay.classList.add('hidden');
  });

  // Transfer Submit
  UI.transferForm.addEventListener('submit', handleTransfer);

  // Add Goal Submit
  document.getElementById('addGoalBtn')?.addEventListener('click', () => {
    const name = prompt('Goal Name:');
    const target = parseFloat(prompt('Target Amount (₹):'));
    const deadline = prompt('Deadline (YYYY-MM-DD):');
    if (name && target) handleAddGoal({ name, target, deadline });
  });
};

const handleAddGoal = async (goalData) => {
  try {
    const res = await fetch(`${API_BASE}/goals`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...goalData, userId: state.user.id })
    });
    if (res.ok) {
      showToast('New goal created!', 'success');
      fetchData();
    }
  } catch (err) {
    showToast('Failed to create goal', 'error');
  }
};

// --- View Logic ---

const switchView = (viewName) => {
  state.currentView = viewName;
  Object.keys(UI.views).forEach(v => {
    if(UI.views[v]) UI.views[v].classList.toggle('hidden', v !== viewName);
  });
  UI.navItems.forEach(item => {
    item.classList.toggle('active', item.dataset.view === viewName);
  });
  
  if (viewName === 'dashboard') fetchData();
  if (viewName === 'transactions') fetchFullTransactions();
};

const fetchFullTransactions = async () => {
  if (!state.user) return;
  try {
    const res = await fetch(`${API_BASE}/transactions/${state.user.id}`);
    const data = await res.json();
    renderFullTransactions(data.transactions);
  } catch (err) {
    showToast('Failed to fetch transaction history', 'error');
  }
};

const renderFullTransactions = (txs) => {
  const container = document.getElementById('fullTransactionList');
  if (!container) return;
  
  container.innerHTML = txs.map(tx => `
    <div class="transaction-item" style="margin-bottom: 12px">
      <div class="tx-info">
        <div class="tx-icon" style="background: rgba(255,255,255,0.05)">${tx.amount < 0 ? '🛍️' : '💰'}</div>
        <div class="tx-details">
          <h4>${tx.merchant || 'Transfer'}</h4>
          <p>${tx.category} • ${new Date(tx.date).toLocaleString()}</p>
        </div>
      </div>
      <div class="tx-amount ${tx.amount < 0 ? 'neg' : 'pos'}">
        ${tx.amount < 0 ? '-' : '+'}₹${Math.abs(tx.amount).toFixed(2)}
      </div>
    </div>
  `).join('');
};

const showToast = (message, type = 'info') => {
  const container = document.getElementById('toastContainer');
  const toast = document.createElement('div');
  toast.className = `toast glass ${type}`;
  toast.innerText = message;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 4000);
};

// --- Data Layer ---

const handleAuth = async (e) => {
  e.preventDefault();
  const endpoint = state.isRegistering ? '/register' : '/login';
  const payload = {
    email: UI.authForm.email.value,
    password: UI.authForm.password.value,
    ...(state.isRegistering && { name: UI.authForm.name.value })
  };

  try {
    const res = await fetch(`${API_BASE}${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();

    if (res.ok) {
      if (state.isRegistering) {
        showToast('Registration successful! Please login.', 'success');
        UI.toggleAuth.click();
      } else {
        login(data.user, data.token);
      }
    } else {
      showToast(data.error || 'Authentication failed', 'error');
    }
  } catch (err) {
    showToast('Connection error to server', 'error');
  }
};

const login = (user, token) => {
  state.user = user;
  state.token = token;
  localStorage.setItem('sb_user', JSON.stringify(user));
  localStorage.setItem('sb_token', token);
  
  UI.authScreen.classList.add('hidden');
  UI.appShell.classList.remove('hidden');
  UI.userName.innerText = user.name;
  UI.userAvatar.src = user.avatar;
  
  fetchData();
};

const logout = () => {
  state.user = null;
  state.token = null;
  localStorage.removeItem('sb_user');
  localStorage.removeItem('sb_token');
  UI.appShell.classList.add('hidden');
  UI.authScreen.classList.remove('hidden');
};

const checkSession = () => {
  const user = localStorage.getItem('sb_user');
  const token = localStorage.getItem('sb_token');
  if (user && token) login(JSON.parse(user), token);
};

const fetchData = async () => {
  if (!state.user) return;
  try {
    const res = await fetch(`${API_BASE}/summary/${state.user.id}`);
    const data = await res.json();
    state.data = data;
    renderDashboard(data);
  } catch (err) {
    showToast('Failed to fetch dashboard data', 'error');
  }
};

const handleTransfer = async (e) => {
  e.preventDefault();
  const payload = {
    userId: state.user.id,
    fromAccountId: document.getElementById('transferFrom').value,
    to: document.getElementById('transferTo').value,
    category: document.getElementById('transferCategory').value,
    amount: parseFloat(document.getElementById('transferAmount').value)
  };

  try {
    const res = await fetch(`${API_BASE}/transfer`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();

    if (res.ok) {
      showToast(`Paid ₹${payload.amount} to ${payload.to}`, 'success');
      UI.modalOverlay.classList.add('hidden');
      UI.transferForm.reset();
      fetchData(); // Refresh
    } else {
      showToast(data.error || 'Transfer failed', 'error');
    }
  } catch (err) {
    showToast('Server error during transfer', 'error');
  }
};

// --- Rendering ---

const renderDashboard = (data) => {
  UI.totalBalance.innerText = data.totalBalance.toLocaleString('en-IN', { minimumFractionDigits: 2 });
  
  // Calculate Insights
  const monthlyIncome = (data.recentTransactions || []).filter(t => t.amount > 0).reduce((s, t) => s + t.amount, 0);
  const monthlySpend = (data.recentTransactions || []).filter(t => t.amount < 0).reduce((s, t) => s + Math.abs(t.amount), 0);
  
  // Render Insights Widget
  const subtitleEl = UI.userName.closest('.subtitle');
  if (subtitleEl) {
    subtitleEl.innerHTML = `
      Welcome back, <span>${state.user.name}</span>! 
      <small style="display:block; margin-top:5px; color:#10b981">
        Income: +₹${monthlyIncome.toLocaleString()} | Spend: -₹${monthlySpend.toLocaleString()}
      </small>
    `;
  }

  // Render Accounts
  UI.accountsList.innerHTML = data.accounts.map(acc => `
    <div class="acc-item">
      <div>
        <strong>${acc.type}</strong>
        <p style="font-size: 11px; opacity: 0.6">#${acc.id}</p>
      </div>
      <div style="text-align: right">
        <strong>₹${acc.balance.toLocaleString()}</strong>
        <p style="font-size: 10px; color: ${acc.balance > 1000 ? '#10b981' : '#f43f5e'}">Active</p>
      </div>
    </div>
  `).join('');

  // Render Recent Transactions
  UI.recentTransactions.innerHTML = data.recentTransactions.map(tx => `
    <div class="transaction-item">
      <div class="tx-info">
        <div class="tx-icon" style="background: rgba(255,255,255,0.05)">${tx.amount < 0 ? '🛍️' : '💰'}</div>
        <div class="tx-details">
          <h4>${tx.merchant || 'General Transfer'}</h4>
          <p>${tx.category} • ${new Date(tx.date).toLocaleDateString()}</p>
        </div>
      </div>
      <div class="tx-amount ${tx.amount < 0 ? 'neg' : 'pos'}">
        ${tx.amount < 0 ? '-' : '+'}₹${Math.abs(tx.amount).toFixed(2)}
      </div>
    </div>
  `).join('');

  // Render Goals
  UI.goalsDisplay.innerHTML = data.goals.map(goal => {
    const perc = Math.min((goal.current / goal.target) * 100, 100);
    return `
      <div class="goal-card">
        <div style="display: flex; justify-content: space-between; font-size: 12px; margin-bottom: 4px">
          <span>${goal.name}</span>
          <span>${perc.toFixed(0)}%</span>
        </div>
        <div class="progress-bar"><div class="progress-fill" style="width: ${perc}%"></div></div>
      </div>
    `;
  }).join('');
};

const populateTransferAccountSelect = () => {
  if (!state.data) return;
  UI.transferFrom.innerHTML = state.data.accounts.map(acc => `
    <option value="${acc.id}">${acc.type} (₹${acc.balance.toLocaleString()})</option>
  `).join('');
};

// Start the app
init();
