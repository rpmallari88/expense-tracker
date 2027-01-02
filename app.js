const SUPABASE_URL = "https://rdvrrayllyvvbaojycis.supabase.co";
const SUPABASE_KEY = "sb_publishable_yw0QInSEFsxTUlm5r7uTpA_Gn6LeWN2"; 

const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

const loginForm = document.getElementById('loginForm');
const loginModal = document.getElementById('loginModal');
const appContainer = document.getElementById('appContainer');
const loginError = document.getElementById('loginError');

const form = document.getElementById('expenseForm');
const editForm = document.getElementById('editForm');
const dateInput = document.getElementById('date');
const monthPicker = document.getElementById('monthPicker');
const kfhMonthPicker = document.getElementById('kfhMonthPicker');
const txMonthPicker = document.getElementById('txMonthPicker');
const bbkMonthPicker = document.getElementById('bbkMonthPicker');
const bbkSavingsMonthPicker = document.getElementById('bbkSavingsMonthPicker');
const reportMonthPicker = document.getElementById('reportMonthPicker');
const historyMonthPicker = document.getElementById('historyMonthPicker');
const txContainer = document.getElementById('transactionsContainer');
const historyContainer = document.getElementById('historyContainer');
const editModal = document.getElementById('editModal');

if (document.getElementById('method')) {
  document.getElementById('method').addEventListener('change', function() {
    const isPaidContainer = document.getElementById('isPaidContainer');
    if (this.value === 'Dolp' || this.value === 'Monse') {
      isPaidContainer.style.display = 'flex';
    } else {
      isPaidContainer.style.display = 'none';
      document.getElementById('isPaid').checked = false;
    }
  });
}

if (document.getElementById('editMethod')) {
  document.getElementById('editMethod').addEventListener('change', function() {
    const isPaidContainer = document.getElementById('editIsPaidContainer');
    if (this.value === 'Dolp' || this.value === 'Monse') {
      isPaidContainer.style.display = 'flex';
    } else {
      isPaidContainer.style.display = 'none';
      document.getElementById('editIsPaid').checked = false;
    }
  });
}

let allTransactions = [];
let monthFilteredTransactions = [];
let allHistory = [];

// Store Celebrations
let celebrations = [];

// BBK per-month object
let bbkMonthlyData = {};

async function fetchCelebrations() {
  const { data, error } = await supabaseClient.from('celebrations').select('*');
  if (data) {
    celebrations = data;
  }
}

const today = new Date();
const currentYearMonth = today.toISOString().substring(0, 7);

if (monthPicker) monthPicker.value = currentYearMonth;
if (kfhMonthPicker) kfhMonthPicker.value = currentYearMonth;
if (txMonthPicker) txMonthPicker.value = currentYearMonth;
if (bbkMonthPicker) bbkMonthPicker.value = currentYearMonth;
if (bbkSavingsMonthPicker) bbkSavingsMonthPicker.value = currentYearMonth;
if (reportMonthPicker) reportMonthPicker.value = currentYearMonth;
if (historyMonthPicker) historyMonthPicker.value = currentYearMonth;
if (dateInput) dateInput.value = today.toISOString().split('T')[0];

async function checkAuthSession() {
  const { data: { session } } = await supabaseClient.auth.getSession();
  if (session) {
    loginModal.style.display = 'none';
    appContainer.style.display = 'block';
    
    await fetchTransactions();
    await fetchBBKMonthlyData();
    await fetchBBKSavingsData();
    await fetchCelebrations();
    await fetchTrackerItems();
    await fetchWarranties();
    await fetchFuelLogs();
    await fetchCarServices();
    await fetchInventoryItems();
    await fetchInventoryHistory();
    await fetchSarTransactions();
    await fetchBpLogs();
    await fetchHistory();

    syncAndApplyFilters(currentYearMonth);
    await renderBBKTab();
    renderBBKSavingsTab();
    calculateBatelco();

    if (window.location.hash === '#maintenance') {
      switchTab('maintenanceTab');
    } else {
      switchTab('dashboardTab', document.querySelector('.nav-tabs .tab-btn'));
    }
  } else {
    loginModal.style.display = 'flex';
    appContainer.style.display = 'none';
  }
}

async function fetchBBKMonthlyData() {
  const { data, error } = await supabaseClient
    .from('bbk_monthly_data')
    .select('*');

  if (error) {
    console.error('Error fetching BBK monthly data:', error.message);
    return;
  }

  bbkMonthlyData = {};
  if (data && data.length > 0) {
    data.forEach(row => {
      bbkMonthlyData[row.year_month] = {
        monthlySavings: Number(row.monthly_savings) || 0,
        travelFund: Number(row.travel_fund) || 0,
        transportProfits: Number(row.transport_profits) || 0,
        asOfDate: row.as_of_date,
        currentAmount: Number(row.current_amount) || 0,
        exactAmountOverride: row.exact_amount_override !== null && row.exact_amount_override !== undefined 
          ? Number(row.exact_amount_override) 
          : undefined
      };
    });
  }

  if (!bbkMonthlyData["2026-08"] || bbkMonthlyData["2026-08"].currentAmount === 0) {
    bbkMonthlyData["2026-08"] = {
      monthlySavings: bbkMonthlyData["2026-08"]?.monthlySavings || 0,
      travelFund: bbkMonthlyData["2026-08"]?.travelFund || 0,
      transportProfits: bbkMonthlyData["2026-08"]?.transportProfits || 0,
      asOfDate: "31-Jul-2026",
      currentAmount: 133.145,
      exactAmountOverride: bbkMonthlyData["2026-08"]?.exactAmountOverride
    };
  }

  await renderBBKTab();
  calculateSummaries();
}

if (loginForm) {
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const input = document.getElementById('loginEmail').value.trim().toLowerCase();
    const password = document.getElementById('loginPassword').value;

    loginError.style.display = 'none';

    const userMap = {
      "dolp": "rpmallari88@gmail.com",
      "monse": "monsemurosbh@gmail.com"
    };

    const finalEmail = userMap[input] || input;

    const { data, error } = await supabaseClient.auth.signInWithPassword({
      email: finalEmail,
      password: password,
    });

    if (error) {
      loginError.innerText = error.message;
      loginError.style.display = 'block';
    } else {
      checkAuthSession();
    }
  });
}

async function handleLogout() {
  await supabaseClient.auth.signOut();
  checkAuthSession();
}

function switchTab(tabId, btnElement) {
  const tabs = document.querySelectorAll('.tab-content');
  tabs.forEach(tab => tab.classList.remove('active'));

  const buttons = document.querySelectorAll('.tab-btn');
  buttons.forEach(btn => btn.classList.remove('active'));

  const activeTab = document.getElementById(tabId);
  if (activeTab) activeTab.classList.add('active');

  if (btnElement) {
    btnElement.classList.add('active');
  } else {
    const activeBtn = document.querySelector(`[onclick*="${tabId}"]`);
    if (activeBtn) activeBtn.classList.add('active');
  }

  if (tabId === 'dashboardTab') calculateSummaries();
  if (tabId === 'billsTab') calculateSummaries();
  if (tabId === 'batelcoTab') calculateBatelco();
  if (tabId === 'bbkTab') renderBBKTab();
  if (tabId === 'bbkSavingsTab') renderBBKSavingsTab();
  if (tabId === 'reportsTab' && typeof updateReportSummary === 'function') updateReportSummary();
  if (tabId === 'transactionsTab' && typeof renderTransactions === 'function') renderTransactions();
  if (tabId === 'historyTab' && typeof renderHistory === 'function') renderHistory();
  if (tabId === 'maintenanceTab') {
    if (typeof renderMaintenanceTab === 'function') renderMaintenanceTab();
    if (typeof renderWarranties === 'function') renderWarranties();
  }
  if (tabId === 'carTab') {
    if (typeof renderFuelLogs === 'function') renderFuelLogs();
    if (typeof renderCarServices === 'function') renderCarServices();
    if (typeof updateCarMetrics === 'function') updateCarMetrics();
  }
  if (tabId === 'inventoryTab') {
    if (typeof renderInventory === 'function') renderInventory();
  }
  if (tabId === 'sarCashTab') {
    if (typeof renderSarCashTab === 'function') renderSarCashTab();
  }
  if (tabId === 'bpTab') {
    if (typeof setBpDefaultDateTime === 'function' && !editBpId) setBpDefaultDateTime();
    if (typeof renderBpTab === 'function') renderBpTab();
  }
}

async function fetchTransactions() {
  const { data, error } = await supabaseClient
    .from('transactions')
    .select('*')
    .order('date', { ascending: false });

  if (error) {
    if (txContainer) txContainer.innerHTML = `<p style="color:red;">Error loading: ${error.message}</p>`;
    return;
  }

  allTransactions = data || [];
}

async function fetchHistory() {
  const { data, error } = await supabaseClient
    .from('transaction_history')
    .select('*')
    .order('timestamp', { ascending: false });

  if (error) {
    console.error('Error fetching transaction history:', error.message);
    allHistory = [];
    return;
  }

  allHistory = data || [];
}

async function logTransactionHistory(action, txData, details = '') {
  try {
    const { data: { user } } = await supabaseClient.auth.getUser();
    const userEmail = user ? user.email : 'Unknown User';
    
    await supabaseClient.from('transaction_history').insert([{
      action: action, // 'CREATED', 'UPDATED', 'DELETED'
      transaction_id: txData.id || txData.transaction_id || null,
      description: txData.description || '',
      amount: txData.amount || 0,
      payment_method: txData.payment_method || '',
      date: txData.date || '',
      user_email: userEmail,
      details: details,
      timestamp: new Date().toISOString()
    }]);
    await fetchHistory();
  } catch (err) {
    console.error('Failed to log history:', err);
  }
}

function syncAndApplyFilters(selectedMonth) {
  if (monthPicker) monthPicker.value = selectedMonth;
  if (kfhMonthPicker) kfhMonthPicker.value = selectedMonth;
  if (txMonthPicker) txMonthPicker.value = selectedMonth;
  if (bbkMonthPicker) bbkMonthPicker.value = selectedMonth;
  if (bbkSavingsMonthPicker) bbkSavingsMonthPicker.value = selectedMonth;
  if (reportMonthPicker) reportMonthPicker.value = selectedMonth;
  if (historyMonthPicker) historyMonthPicker.value = selectedMonth;

  applyFilters();
}

function applyFilters() {
  const selectedMonth = monthPicker ? monthPicker.value : currentYearMonth;
  
  const billsLabel = document.getElementById('billsMonthLabel');
  if (billsLabel) billsLabel.innerText = `(${selectedMonth})`;

  monthFilteredTransactions = allTransactions.filter(tx => {
    if (!tx.date) return false;
    return tx.date.substring(0, 7) === selectedMonth;
  });

  renderBBKTab();
  renderBBKSavingsTab();
  calculateSummaries();
  renderTransactions();
  updateReportSummary();
  renderHistory();
}

function isEmergencyTx(tx) {
  const legacyKeywords = ['decathlon', 'virgin sim', 'anwar phones', 'ksa insurance', 'ksa tollgate', 'ksa-uae trip', 'visa', 'monse withdraw'];
  const desc = (tx.description || '').toLowerCase();
  return tx.is_emergency === true || legacyKeywords.some(k => desc.includes(k));
}

function isSavingExpenseTx(tx) {
  const method = (tx.payment_method || '').toLowerCase().trim();
  return method === 'saving expense' || method === 'savings expense';
}

function isGasTx(tx) {
  const desc = (tx.description || '').toLowerCase();
  return desc.includes('gas') || desc.includes('bapco');
}

function isGroceryTx(tx) {
  if (tx.is_grocery === true) return true;
  const desc = (tx.description || '').toLowerCase();
  const groceryKeywords = ['lulu', 'carrefour', 'hypermarket', 'supermarket', 'cold store', 'grocery', 'groceries', 'al jazira', 'al osra', 'nestoo', 'al hilli'];
  return groceryKeywords.some(k => desc.includes(k));
}

function calculateSummaries() {
  let ccTotal = 0;
  let emergencyTotal = 0;
  let gasTotal = 0;
  let groceryCC = 0;
  let cashSpentTotal = 0;
  let withdrawTotal = 0;
  let benefitPayTotal = 0;

  monthFilteredTransactions.forEach(tx => {
    const amt = Number(tx.amount) || 0;
    const desc = (tx.description || '').toLowerCase();
    const method = tx.payment_method || '';

    const isEmergency = isEmergencyTx(tx);
    const isGas = desc.includes('gas') || desc.includes('bapco');
    const isSarExchange = desc.startsWith('sar exchange:') ||
      (typeof sarTransactions !== 'undefined' && Array.isArray(sarTransactions) && sarTransactions.some(s => s.linked_tx_id && String(s.linked_tx_id) === String(tx.id)));

    if (isEmergency && !isSarExchange) {
      emergencyTotal += amt;
    }

    if (method === 'Credit Card') {
      ccTotal += amt;

      if (!isEmergency) {
        if (isGas) {
          gasTotal += amt;
        } else {
          groceryCC += amt;
        }
      }
    } else if (method === 'Withdraw') {
      if (!isEmergency) {
        withdrawTotal += amt;
      }
    } else if (method === 'BenefitPay') {
      if (!isEmergency) {
        benefitPayTotal += amt;
      }
    } else if (method === 'Cash') {
      if (!isEmergency) {
        cashSpentTotal += amt;
      }
    }
  });

  let cumulativeWithdraw = 0;
  let cumulativeCashSpent = 0;
  const targetMonth = monthPicker ? monthPicker.value : currentYearMonth;
  
  allTransactions.forEach(t => {
    if (!t.date) return;
    if (t.date.substring(0, 7) <= targetMonth) {
      const amt = Number(t.amount) || 0;
      const method = t.payment_method || '';
      const isEmergency = isEmergencyTx(t);
      if (!isEmergency) {
        if (method === 'Withdraw') cumulativeWithdraw += amt;
        else if (method === 'Cash') cumulativeCashSpent += amt;
      }
    }
  });

  const cashOnHand = cumulativeWithdraw - cumulativeCashSpent;
  const benefitPayAndWithdraw = benefitPayTotal + withdrawTotal;
  const batelcoAmount = getBatelcoSendToJoyVal();

  const rent = 280.000;
  const carLoan = 123.000;
  const carCleaning = 8.000;
  const coop = 31.000;
  const hsbc = 100.000;
  const bbk = 100.000;

  const monthlyTotal = rent + groceryCC + benefitPayAndWithdraw + batelcoAmount + carLoan + gasTotal + carCleaning + coop + hsbc + bbk;
  const actualNonSavingsExpenses = rent + groceryCC + benefitPayAndWithdraw + batelcoAmount + carLoan + gasTotal + carCleaning;
  const availableExpenseBudget = 590.000;
  const totalSavings = availableExpenseBudget - actualNonSavingsExpenses;

  const selectedMonthStr = monthPicker ? monthPicker.value : currentYearMonth;
  const currentMonthData = bbkMonthlyData[selectedMonthStr] || {};
  const emergencyTxList = monthFilteredTransactions.filter(tx => isEmergencyTx(tx));
  const deductionsTotal = emergencyTxList.reduce((sum, tx) => sum + (Number(tx.amount) || 0), 0);
  
  const subtotal = (currentMonthData.monthlySavings || 0) + (currentMonthData.travelFund || 0) + (currentMonthData.transportProfits || 0) + (currentMonthData.currentAmount || 0);
  const monthEndTotal = subtotal - deductionsTotal;
  const exactBBKAmount = currentMonthData.exactAmountOverride !== undefined ? currentMonthData.exactAmountOverride : monthEndTotal;

  if (document.getElementById('dashTotalExpenses')) document.getElementById('dashTotalExpenses').innerText = `BHD ${monthlyTotal.toFixed(3)}`;
  if (document.getElementById('dashTotalSavings')) document.getElementById('dashTotalSavings').innerText = `BHD ${totalSavings.toFixed(3)}`;
  if (document.getElementById('dashBBKCurrentAmount')) document.getElementById('dashBBKCurrentAmount').innerText = `BHD ${Number(exactBBKAmount).toFixed(3)}`;
  
  const currentSavingsData = bbkSavingsData[selectedMonthStr] || {};
  const currentSavingsTxList = monthFilteredTransactions.filter(tx => isSavingExpenseTx(tx));
  const currentSavingsTxExpenses = currentSavingsTxList.reduce((sum, tx) => sum + (Number(tx.amount) || 0), 0);
  const effectiveSavingsExpenses = (currentSavingsData.expenses !== undefined && currentSavingsData.expenses > 0)
    ? currentSavingsData.expenses
    : currentSavingsTxExpenses;
  const savingsCalcTotal = (currentSavingsData.monthlySavings || 0) + (currentSavingsData.currentAmount || 0) - effectiveSavingsExpenses;
  const exactSavingsAmount = (currentSavingsData.exactAmountOverride !== undefined && currentSavingsData.exactAmountOverride !== null) ? currentSavingsData.exactAmountOverride : savingsCalcTotal;
  if (document.getElementById('dashBBKSavingsAmount')) document.getElementById('dashBBKSavingsAmount').innerText = `BHD ${Number(exactSavingsAmount).toFixed(3)}`;

  if (document.getElementById('kpiCC')) document.getElementById('kpiCC').innerText = `BHD ${ccTotal.toFixed(3)}`;
  if (document.getElementById('kpiEmergency')) document.getElementById('kpiEmergency').innerText = `BHD ${emergencyTotal.toFixed(3)}`;
  if (document.getElementById('kpiGas')) document.getElementById('kpiGas').innerText = `BHD ${gasTotal.toFixed(3)}`;
  if (document.getElementById('kpiGroceryCC')) document.getElementById('kpiGroceryCC').innerText = `BHD ${groceryCC.toFixed(3)}`;
  
  if (document.getElementById('kpiGroceryCash')) {
    document.getElementById('kpiGroceryCash').innerText = `BHD ${benefitPayAndWithdraw.toFixed(3)}`;
  }
  
  if (document.getElementById('kpiCashOnHand')) {
    document.getElementById('kpiCashOnHand').innerText = `BHD ${cashOnHand.toFixed(3)}`;
  }

  if (document.getElementById('billGroceryCC')) document.getElementById('billGroceryCC').innerText = groceryCC.toFixed(3);
  if (document.getElementById('billGroceryCash')) document.getElementById('billGroceryCash').innerText = benefitPayAndWithdraw.toFixed(3);
  if (document.getElementById('billBatelco')) document.getElementById('billBatelco').innerText = batelcoAmount.toFixed(3);
  if (document.getElementById('billGas')) document.getElementById('billGas').innerText = gasTotal.toFixed(3);
  if (document.getElementById('billMonthlyTotal')) document.getElementById('billMonthlyTotal').innerText = monthlyTotal.toFixed(3);
  if (document.getElementById('billExtras')) document.getElementById('billExtras').innerText = totalSavings.toFixed(3);
}

function getElementValue(id) {
  const el = document.getElementById(id);
  return el ? parseFloat(el.value) || 0 : 0;
}

function getBatelcoSendToJoyVal() {
  const share = getElementValue('bShare');
  const installment = getElementValue('bInstallment');
  const dolp = getElementValue('bDolp');
  const monse = getElementValue('bMonse');
  
  const total = share + installment + dolp + monse;
  return total / 3;
}

function calculateBatelco() {
  const share = getElementValue('bShare');
  const installment = getElementValue('bInstallment');
  const dolp = getElementValue('bDolp');
  const monse = getElementValue('bMonse');
  const offset = getElementValue('bOffset');

  const fixedPayable = share + installment;
  const subTotal = dolp + monse;
  const total = fixedPayable + subTotal;
  const divBy3 = total / 3;
  const offsetTotal = offset;
  const sendToJoy = total - offsetTotal;

  if (document.getElementById('bFixedPayable')) document.getElementById('bFixedPayable').innerText = `BHD ${fixedPayable.toFixed(3)}`;
  if (document.getElementById('bSubTotal')) document.getElementById('bSubTotal').innerText = `BHD ${subTotal.toFixed(3)}`;
  if (document.getElementById('bTotal')) document.getElementById('bTotal').innerText = `BHD ${total.toFixed(3)}`;
  if (document.getElementById('bDivBy3')) document.getElementById('bDivBy3').innerText = `BHD ${divBy3.toFixed(3)}`;
  if (document.getElementById('bOffsetTotal')) document.getElementById('bOffsetTotal').innerText = `BHD ${offsetTotal.toFixed(3)}`;
  if (document.getElementById('bSendToJoy')) document.getElementById('bSendToJoy').innerText = `BHD ${sendToJoy.toFixed(3)}`;

  calculateSummaries();
}

function getFormattedPreviousMonthEnd(yearMonthStr) {
  const [year, month] = yearMonthStr.split('-').map(Number);
  const date = new Date(year, month - 1, 0); 
  const day = String(date.getDate()).padStart(2, '0');
  const monthName = date.toLocaleString('default', { month: 'short' });
  return `${day}-${monthName}-${date.getFullYear()}`;
}

async function toggleBBKFieldEdit(inputId, btnId) {
  const inputElem = document.getElementById(inputId);
  const btnElem = document.getElementById(btnId);
  
  if (!inputElem || !btnElem) return;

  const selectedMonthStr = bbkMonthPicker ? bbkMonthPicker.value : currentYearMonth;
  if (!bbkMonthlyData[selectedMonthStr]) {
    bbkMonthlyData[selectedMonthStr] = {
      monthlySavings: 0,
      travelFund: 0,
      transportProfits: 0,
      currentAmount: selectedMonthStr === "2026-08" ? 133.145 : 0,
      asOfDate: getFormattedPreviousMonthEnd(selectedMonthStr)
    };
  }

  const isReadOnly = inputElem.hasAttribute('readonly');

  if (isReadOnly) {
    inputElem.removeAttribute('readonly');
    inputElem.focus();
    inputElem.select();
    btnElem.innerText = 'Save';
    btnElem.classList.add('btn-saving');
  } else {
    inputElem.setAttribute('readonly', 'true');
    btnElem.innerText = 'Edit';
    btnElem.classList.remove('btn-saving');

    const newValue = parseFloat(inputElem.value) || 0;

    if (inputId === 'bbkMonthlySavings') {
      bbkMonthlyData[selectedMonthStr].monthlySavings = newValue;
    } else if (inputId === 'bbkTravelFund') {
      bbkMonthlyData[selectedMonthStr].travelFund = newValue;
    } else if (inputId === 'bbkTransportProfits') {
      bbkMonthlyData[selectedMonthStr].transportProfits = newValue;
    } else if (inputId === 'bbkCurrentAmount') {
      bbkMonthlyData[selectedMonthStr].currentAmount = newValue;
    } else if (inputId === 'bbkExactAmount') {
      bbkMonthlyData[selectedMonthStr].exactAmountOverride = newValue;
    }

    const mData = bbkMonthlyData[selectedMonthStr];

    const { error } = await supabaseClient
      .from('bbk_monthly_data')
      .upsert({
        year_month: selectedMonthStr,
        monthly_savings: mData.monthlySavings,
        travel_fund: mData.travelFund,
        transport_profits: mData.transportProfits,
        as_of_date: mData.asOfDate || getFormattedPreviousMonthEnd(selectedMonthStr),
        current_amount: mData.currentAmount,
        exact_amount_override: mData.exactAmountOverride !== undefined ? mData.exactAmountOverride : null,
        updated_at: new Date().toISOString()
      });

    if (error) {
      alert("Error saving to database: " + error.message);
    } else {
      await fetchBBKMonthlyData();
    }
  }
}

async function renderBBKTab() {
  const selectedMonthStr = bbkMonthPicker && bbkMonthPicker.value ? bbkMonthPicker.value : (monthPicker ? monthPicker.value : currentYearMonth);
  const [selectedYear, selectedMonth] = selectedMonthStr.split('-');
  
  const dateObj = new Date(`${selectedMonthStr}-01`);
  const monthName = dateObj.toLocaleString('default', { month: 'long' }).toUpperCase();

  const labelElem = document.getElementById('bbkHeaderMonthLabel');
  if (labelElem) labelElem.innerText = `${monthName} ${selectedYear}`;

  const defaultAsOfDate = getFormattedPreviousMonthEnd(selectedMonthStr);

  const chronologicalMonths = [];
  let currY = 2026;
  let currM = 8;
  const [targetY, targetM] = selectedMonthStr.split('-').map(Number);

  while (currY < targetY || (currY === targetY && currM <= targetM)) {
    const formattedM = String(currM).padStart(2, '0');
    chronologicalMonths.push(`${currY}-${formattedM}`);
    currM++;
    if (currM > 12) {
      currM = 1;
      currY++;
    }
  }

  if (!bbkMonthlyData["2026-08"]) {
    bbkMonthlyData["2026-08"] = {
      monthlySavings: 0,
      travelFund: 0,
      transportProfits: 0,
      asOfDate: "31-Jul-2026",
      currentAmount: 133.145
    };
  } else if (bbkMonthlyData["2026-08"].currentAmount === 0) {
    bbkMonthlyData["2026-08"].currentAmount = 133.145;
  }

  for (let i = 0; i < chronologicalMonths.length; i++) {
    const mKey = chronologicalMonths[i];

    if (!bbkMonthlyData[mKey]) {
      bbkMonthlyData[mKey] = {
        monthlySavings: 0,
        travelFund: 0,
        transportProfits: 0,
        asOfDate: getFormattedPreviousMonthEnd(mKey),
        currentAmount: 0
      };
    }

    if (i > 0) {
      const prevKey = chronologicalMonths[i - 1];
      const prevData = bbkMonthlyData[prevKey];

      const prevTxList = allTransactions.filter(tx => tx.date && tx.date.substring(0, 7) === prevKey && isEmergencyTx(tx));
      const prevDeductions = prevTxList.reduce((sum, tx) => sum + (Number(tx.amount) || 0), 0);

      const prevSubtotal = (prevData.monthlySavings || 0) + 
                           (prevData.travelFund || 0) + 
                           (prevData.transportProfits || 0) + 
                           (prevData.currentAmount || 0);

      const prevMonthEndTotal = prevSubtotal - prevDeductions;
      const prevFinal = (prevData.exactAmountOverride !== undefined && prevData.exactAmountOverride !== null)
        ? prevData.exactAmountOverride
        : prevMonthEndTotal;
        
      const hasPrevActivity = (prevData.monthlySavings || 0) > 0 || (prevData.travelFund || 0) > 0 || (prevData.transportProfits || 0) > 0 || prevDeductions > 0 || (prevData.exactAmountOverride !== undefined && prevData.exactAmountOverride !== null);
      if (hasPrevActivity || prevFinal !== 0) {
        bbkMonthlyData[mKey].currentAmount = prevFinal;
      }
    }
  }

  const currentMonthData = bbkMonthlyData[selectedMonthStr] || {
    monthlySavings: 0,
    travelFund: 0,
    transportProfits: 0,
    asOfDate: defaultAsOfDate,
    currentAmount: 0
  };

  if (document.getElementById('bbkMonthlySavings')) document.getElementById('bbkMonthlySavings').value = (currentMonthData.monthlySavings || 0).toFixed(3);
  if (document.getElementById('bbkTravelFund')) document.getElementById('bbkTravelFund').value = (currentMonthData.travelFund || 0).toFixed(3);
  if (document.getElementById('bbkTransportProfits')) document.getElementById('bbkTransportProfits').value = (currentMonthData.transportProfits || 0).toFixed(3);
  if (document.getElementById('bbkAsOfDate')) document.getElementById('bbkAsOfDate').innerText = currentMonthData.asOfDate || defaultAsOfDate;
  if (document.getElementById('bbkCurrentAmount')) document.getElementById('bbkCurrentAmount').value = (currentMonthData.currentAmount || 0).toFixed(3);

  const celebContainer = document.getElementById('celebrationsListContainer');
  const monthCelebs = celebrations
    .filter(c => {
      const celebMonth = c.date.length >= 7 ? c.date.substring(5, 7) : c.date.substring(0, 2);
      return celebMonth === selectedMonth;
    })
    .sort((a, b) => {
      const dayA = parseInt(a.date.split('-').pop(), 10);
      const dayB = parseInt(b.date.split('-').pop(), 10);
      return dayA - dayB;
    });

  if (celebContainer) {
    if (monthCelebs.length === 0) {
      celebContainer.innerHTML = `<p style="color: #888; font-size: 0.9rem;">No recurring celebrations recorded for ${monthName}.</p>`;
    } else {
      celebContainer.innerHTML = `
        <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 10px;">
          ${monthCelebs.map(c => {
            const dayNum = parseInt(c.date.split('-').pop(), 10);
            const dateDisplay = `${dayNum}-${dateObj.toLocaleString('default', { month: 'short' })}`;
            
            let displayPurpose = c.purpose;
            if (displayPurpose.includes('{AGE}')) {
              const eventYear = parseInt(c.date.split('-')[0], 10);
              const viewYear = parseInt(selectedMonthStr.split('-')[0], 10);
              const age = viewYear - eventYear;
              
              let ordinal = age + "TH";
              if (age > 0) {
                const s = ["TH", "ST", "ND", "RD"];
                const v = age % 100;
                ordinal = age + (s[(v - 20) % 10] || s[v] || s[0]);
              } else {
                ordinal = age.toString();
              }
              displayPurpose = displayPurpose.replace('{AGE}', ordinal);
            }

            return `
              <div style="background: rgba(255, 255, 255, 0.1); padding: 8px 12px; border-radius: 6px; border-left: 4px solid #facc15; display:flex; justify-content:space-between; align-items:center;">
                <div>
                  <strong style="display:block; font-size:0.85rem; color:#f8fafc;">${displayPurpose}</strong>
                  <span style="font-size:0.75rem; color:#cbd5e1;">${dateDisplay}</span>
                </div>
                <div style="display:flex; gap: 8px;"><button onclick="editCelebration('${c.id}')" style="background:none; border:none; color:#38bdf8; cursor:pointer; font-weight:bold; font-size: 0.8rem;">Edit</button><button onclick="deleteCelebration('${c.id}')" style="background:none; border:none; color:#ef4444; cursor:pointer; font-weight:bold; font-size: 0.8rem;">X</button></div>
              </div>
            `;
          }).join('')}
        </div>
      `;
    }
  }

  const tbody = document.getElementById('bbkEmergencyTableBody');
  const emergencyTxList = monthFilteredTransactions.filter(tx => isEmergencyTx(tx));
  
  let deductionsTotal = 0;

  if (tbody) {
    let html = '';

    emergencyTxList.forEach(tx => {
      const amt = Number(tx.amount) || 0;
      deductionsTotal += amt;
      const d = tx.date ? new Date(tx.date) : null;
      const dateStr = d ? `${d.getDate()}-${d.toLocaleString('default', { month: 'short' })}` : '';

      html += `
        <tr>
          <td>${tx.description}</td>
          <td style="text-align:center;">${dateStr}</td>
          <td style="text-align:right; font-weight:bold; color:#1e293b;">BHD ${amt.toFixed(3)}</td>
        </tr>
      `;
    });

    if (emergencyTxList.length === 0) {
      html = `<tr><td colspan="3" style="text-align:center; color:#888; padding:15px;">No emergency deductions recorded for ${monthName} ${selectedYear}.</td></tr>`;
    }

    tbody.innerHTML = html;
  }

  const subtotal = (currentMonthData.monthlySavings || 0) + (currentMonthData.travelFund || 0) + (currentMonthData.transportProfits || 0) + (currentMonthData.currentAmount || 0);
  const monthEndTotal = subtotal - deductionsTotal;

  if (document.getElementById('bbkTotalDeductions')) document.getElementById('bbkTotalDeductions').innerText = deductionsTotal.toFixed(3);
  if (document.getElementById('bbkSubtotal')) document.getElementById('bbkSubtotal').innerText = subtotal.toFixed(3);
  if (document.getElementById('bbkMonthEndTotal')) document.getElementById('bbkMonthEndTotal').innerText = monthEndTotal.toFixed(3);

  const exactAmountInput = document.getElementById('bbkExactAmount');
  if (exactAmountInput) {
    const finalExactAmount = currentMonthData.exactAmountOverride !== undefined ? currentMonthData.exactAmountOverride : monthEndTotal;
    exactAmountInput.value = Number(finalExactAmount).toFixed(3);
  }
}

async function deleteCelebration(id) {
  const c = celebrations.find(x => String(x.id) === String(id));
  const name = c ? c.purpose : 'this celebrant';
  if (!confirm(`Are you sure you want to delete "${name}"?`)) return;

  const { error } = await supabaseClient.from('celebrations').delete().eq('id', id);
  if (!error) {
    await fetchCelebrations();
    await fetchTrackerItems();
    renderBBKTab();
  }
}

function clearTxSearch() {
  const searchInput = document.getElementById('txSearchInput');
  if (searchInput) {
    searchInput.value = '';
    renderTransactions();
  }
}

function renderTransactions() {
  const container = document.getElementById('transactionsContainer');
  const filterElement = document.getElementById('filterMethod');
  const filterMethod = filterElement ? filterElement.value : 'ALL';
  const filteredTotalDisplay = document.getElementById('filteredTotalDisplay');
  const filteredCountDisplay = document.getElementById('filteredCountDisplay');
  const searchInput = document.getElementById('txSearchInput');
  const clearBtn = document.getElementById('txSearchClearBtn');
  const searchAllMonthsChk = document.getElementById('txSearchAllMonths');

  if (!container) return;

  const searchQuery = searchInput ? searchInput.value.trim().toLowerCase() : '';
  const searchAllMonths = searchAllMonthsChk ? searchAllMonthsChk.checked : false;

  // Toggle clear search button visibility
  if (clearBtn) {
    clearBtn.style.display = searchQuery ? 'inline-block' : 'none';
  }

  // Base list: either all history or current month
  let list = (searchQuery && searchAllMonths) ? allTransactions : monthFilteredTransactions;

  // Apply payment method / category filter
  if (filterMethod === 'EMERGENCY') {
    list = list.filter(tx => isEmergencyTx(tx));
  } else if (filterMethod === 'GAS') {
    list = list.filter(tx => isGasTx(tx));
  } else if (filterMethod === 'GROCERY') {
    list = list.filter(tx => isGroceryTx(tx));
  } else if (filterMethod !== 'ALL') {
    list = list.filter(tx => tx.payment_method === filterMethod);
  }

  // Apply search query filter (matches description, payment method, date, or amount)
  if (searchQuery) {
    list = list.filter(tx => {
      const desc = (tx.description || '').toLowerCase();
      const method = (tx.payment_method || '').toLowerCase();
      const date = (tx.date || '').toLowerCase();
      const amount = String(tx.amount || '');
      return desc.includes(searchQuery) || method.includes(searchQuery) || date.includes(searchQuery) || amount.includes(searchQuery);
    });
  }

  const totalAmount = list.reduce((sum, tx) => sum + Number(tx.amount || 0), 0);
  
  if (filteredTotalDisplay) {
    filteredTotalDisplay.innerText = `BHD ${totalAmount.toFixed(3)}`;
  }
  if (filteredCountDisplay) {
    const scopeNote = (searchQuery && searchAllMonths) ? ' (All Months)' : '';
    filteredCountDisplay.innerText = `${list.length} ${list.length === 1 ? 'Item' : 'Items'}${scopeNote}`;
  }

  if (list.length === 0) {
    const emptyMsg = searchQuery 
      ? `No transactions matching "${searchQuery}" found${searchAllMonths ? ' across all months' : ' for this month'}.`
      : 'No transactions found for this filter.';
    container.innerHTML = `<p style="text-align: center; color: #cbd5e1; padding: 25px 0;">&#x1F50D; ${emptyMsg}</p>`;
    return;
  }

  container.innerHTML = list.map(tx => {
    const isEmerg = isEmergencyTx(tx);
    const isGroc = isGroceryTx(tx);

    let displayDesc = tx.description || 'No Description';
    if (searchQuery) {
      const idx = displayDesc.toLowerCase().indexOf(searchQuery);
      if (idx !== -1) {
        const before = displayDesc.substring(0, idx);
        const match = displayDesc.substring(idx, idx + searchQuery.length);
        const after = displayDesc.substring(idx + searchQuery.length);
        displayDesc = `${before}<mark style="background:#facc15; color:#000; padding:1px 3px; border-radius:3px; font-weight:bold;">${match}</mark>${after}`;
      }
    }

    return `
      <div class="tx-card ${isEmerg ? 'is-emergency' : ''}">
        <div class="tx-info">
          <span class="tx-desc">
            ${displayDesc}
            ${isEmerg ? '<span class="emergency-badge">Emergency</span>' : ''}
            ${(!isEmerg && isGroc) ? '<span style="background: rgba(74, 222, 128, 0.2); color: #4ade80; border: 1px solid #4ade80; font-size: 0.7rem; padding: 1px 6px; border-radius: 10px; margin-left: 6px; font-weight: bold;">Grocery</span>' : ''}
          </span>
          <span class="tx-meta">
            ${tx.date || ''} &bull; ${tx.payment_method || ''} 
            ${(tx.payment_method === 'Dolp' || tx.payment_method === 'Monse') ? (tx.is_paid === true ? '<span style="color:#16a34a; font-weight:bold; margin-left:5px;">[PAID]</span>' : '<span style="color:#dc2626; font-weight:bold; margin-left:5px;">[NOT PAID]</span>') : ''}
          </span>
        </div>
        <div class="tx-right">
          <span class="tx-amount">${Number(tx.amount).toFixed(3)} BHD</span>
          <button class="edit-btn" onclick="openEditModal('${tx.id}')">Edit</button>
          <button class="delete-btn" onclick="deleteTransaction('${tx.id}')">&times;</button>
        </div>
      </div>
    `;
  }).join('');
}


function renderHistory() {
  const container = document.getElementById('historyContainer');
  const historyMonthPicker = document.getElementById('historyMonthPicker');
  const selectedMonth = historyMonthPicker ? historyMonthPicker.value : currentYearMonth;

  if (!container) return;

  const filteredHistory = allHistory.filter(h => {
    if (!h.timestamp) return false;
    return h.timestamp.substring(0, 7) === selectedMonth;
  });

  if (filteredHistory.length === 0) {
    container.innerHTML = `<p style="text-align: center; color: #888; padding: 20px 0;">No tracking history logs found for ${selectedMonth}.</p>`;
    return;
  }

  container.innerHTML = filteredHistory.map(h => {
    const actionColor = h.action === 'CREATED' ? '#4ade80' : h.action === 'UPDATED' ? '#fbbf24' : '#f87171';
    const actionBg = h.action === 'CREATED' ? 'rgba(74, 222, 128, 0.15)' : h.action === 'UPDATED' ? 'rgba(251, 191, 36, 0.15)' : 'rgba(248, 113, 113, 0.15)';
    const dateFormatted = new Date(h.timestamp).toLocaleString();

    return `
      <div style="background: ${actionBg}; border-left: 4px solid ${actionColor}; padding: 12px 16px; border-radius: 6px; margin-bottom: 10px; display: flex; justify-content: space-between; align-items: flex-start; gap: 10px; flex-wrap: wrap;">
        <div>
          <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 4px;">
            <span style="background: ${actionColor}; color: #0f172a; padding: 2px 8px; border-radius: 4px; font-size: 0.7rem; font-weight: bold; text-transform: uppercase;">${h.action}</span>
            <strong style="font-size: 0.95rem; color: #f8fafc;">${h.description || 'No Description'}</strong>
          </div>
          <div style="font-size: 0.82rem; color: #bae6fd;">
            <span>Amount: <strong>${Number(h.amount || 0).toFixed(3)} BHD</strong></span> • 
            <span>Method: <strong>${h.payment_method || 'N/A'}</strong></span> • 
            <span>Date: <strong>${h.date || 'N/A'}</strong></span>
          </div>
          ${h.details ? `<div style="font-size: 0.8rem; color: #cbd5e1; margin-top: 4px; font-style: italic;">Note: ${h.details}</div>` : ''}
        </div>
        <div style="text-align: right; font-size: 0.75rem; color: #94a3b8;">
          <div>By: <strong>${h.user_email || 'User'}</strong></div>
          <div>${dateFormatted}</div>
        </div>
      </div>
    `;
  }).join('');
}

function openEditModal(id) {
  const tx = allTransactions.find(t => t.id === id);
  if (!tx) return;

  document.getElementById('editId').value = tx.id;
  document.getElementById('editDate').value = tx.date;
  document.getElementById('editDesc').value = tx.description;
  document.getElementById('editAmount').value = tx.amount;
  document.getElementById('editMethod').value = tx.payment_method;
  document.getElementById('editIsEmergency').checked = isEmergencyTx(tx);
  if (document.getElementById('editIsGrocery')) {
    document.getElementById('editIsGrocery').checked = isGroceryTx(tx);
  }
  
  const isPaidContainer = document.getElementById('editIsPaidContainer');
  if (tx.payment_method === 'Dolp' || tx.payment_method === 'Monse') {
    isPaidContainer.style.display = 'flex';
    document.getElementById('editIsPaid').checked = tx.is_paid === true;
  } else {
    isPaidContainer.style.display = 'none';
    document.getElementById('editIsPaid').checked = false;
  }

  editModal.style.display = 'flex';
}

function closeEditModal() {
  editModal.style.display = 'none';
}

if (editForm) {
  editForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('editId').value;
    const date = document.getElementById('editDate').value;
    const description = document.getElementById('editDesc').value;
    const amount = parseFloat(document.getElementById('editAmount').value);
    const payment_method = document.getElementById('editMethod').value;
    const is_emergency = document.getElementById('editIsEmergency').checked;
    const is_grocery = document.getElementById('editIsGrocery') ? document.getElementById('editIsGrocery').checked : false;
    const is_paid = document.getElementById('editIsPaid').checked;
    const year_month = date.substring(0, 7);

    const oldTx = allTransactions.find(t => t.id === id) || {};

    const { data, error } = await supabaseClient
      .from('transactions')
      .update({ 
        date: date, 
        description: description, 
        amount: amount, 
        payment_method: payment_method, 
        is_emergency: is_emergency,
        is_grocery: is_grocery,
        is_paid: is_paid,
        year_month: year_month 
      })
      .eq('id', id)
      .select();

    if (error) {
      alert("Error updating transaction: " + error.message);
    } else {
      await logTransactionHistory('UPDATED', { id, description, amount, payment_method, date }, `Changed from [${oldTx.description}, ${oldTx.amount} BHD] to [${description}, ${amount} BHD]`);
      closeEditModal();
      await fetchTransactions();
      syncAndApplyFilters(year_month);
    }
  });
}

async function deleteTransaction(id) {
  if (!confirm("Are you sure you want to delete this expense?")) return;

  const txToDelete = allTransactions.find(t => t.id === id) || {};

  const { error } = await supabaseClient
    .from('transactions')
    .delete()
    .eq('id', id);

  if (error) {
    alert("Error deleting transaction: " + error.message);
  } else {
    await logTransactionHistory('DELETED', txToDelete, `Deleted transaction: ${txToDelete.description} (${txToDelete.amount} BHD)`);
    await fetchTransactions();
    applyFilters();
  }
}

if (form) {
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const date = dateInput.value;
    const description = document.getElementById('desc').value;
    const amount = parseFloat(document.getElementById('amount').value);
    const payment_method = document.getElementById('method').value;
    const is_emergency = document.getElementById('isEmergency').checked;
    const is_grocery = document.getElementById('isGrocery') ? document.getElementById('isGrocery').checked : false;
    const is_paid = document.getElementById('isPaid').checked;
    const year_month = date.substring(0, 7);

    const { data: { user } } = await supabaseClient.auth.getUser();

    const { data, error } = await supabaseClient.from('transactions').insert([
      { date, description, amount, payment_method, is_emergency, is_grocery, is_paid, year_month, user_id: user.id }
    ]).select();

    if (error) {
      alert("Error adding expense: " + error.message);
    } else {
      const newTx = data && data.length > 0 ? data[0] : { description, amount, payment_method, date };
      await logTransactionHistory('CREATED', newTx, `Added new transaction: ${description} (${amount} BHD)`);
      form.reset();
      dateInput.value = new Date().toISOString().split('T')[0];
      await fetchTransactions();
      syncAndApplyFilters(year_month);
    }
  });
}

function updateReportSummary() {
  const selectedMonth = monthPicker ? monthPicker.value : currentYearMonth;
  const list = document.getElementById('reportSummaryList');
  const tableBody = document.getElementById('reportTxTableBody');
  const txCountLabel = document.getElementById('reportTxCount');
  
  if (!list || !tableBody) return;

  const totalExp = document.getElementById('dashTotalExpenses') ? document.getElementById('dashTotalExpenses').innerText : 'BHD 0.000';
  const totalSav = document.getElementById('dashTotalSavings') ? document.getElementById('dashTotalSavings').innerText : 'BHD 0.000';
  const ccPay = document.getElementById('kpiCC') ? document.getElementById('kpiCC').innerText : 'BHD 0.000';
  const emergency = document.getElementById('kpiEmergency') ? document.getElementById('kpiEmergency').innerText : 'BHD 0.000';

  list.innerHTML = `
    <li><strong>Selected Period:</strong> ${selectedMonth}</li>
    <li><strong>Total Monthly Expenses:</strong> ${totalExp}</li>
    <li><strong>Total Estimated Savings:</strong> ${totalSav}</li>
    <li><strong>Credit Card Payable:</strong> ${ccPay}</li>
    <li><strong>Emergency Fund Deductions:</strong> ${emergency}</li>
    <li><strong>Total Transactions Logged:</strong> ${monthFilteredTransactions.length} items</li>
  `;

  if (txCountLabel) txCountLabel.innerText = `${monthFilteredTransactions.length} Items`;

  if (monthFilteredTransactions.length === 0) {
    tableBody.innerHTML = `<tr><td colspan="5" style="text-align:center; color:#94a3b8; padding:15px;">No transactions recorded for this month.</td></tr>`;
    return;
  }

  tableBody.innerHTML = monthFilteredTransactions.map(tx => {
    const isEmerg = isEmergencyTx(tx);
    const badgeStyle = isEmerg 
      ? 'background: #fee2e2; color: #991b1b; padding: 2px 6px; border-radius: 4px; font-size: 0.75rem; font-weight: bold;' 
      : 'background: #f1f5f9; color: #475569; padding: 2px 6px; border-radius: 4px; font-size: 0.75rem;';

    return `
      <tr>
        <td>${tx.date}</td>
        <td><strong>${tx.description}</strong></td>
        <td>${tx.payment_method}</td>
        <td><span style="${badgeStyle}">${isEmerg ? '🚨 Emergency' : 'Standard'}</span></td>
        <td style="text-align:right; font-weight:bold; color: #0f172a;">${Number(tx.amount).toFixed(3)}</td>
      </tr>
    `;
  }).join('');
}

function exportToExcel() {
  const selectedMonth = monthPicker ? monthPicker.value : currentYearMonth;
  
  const dataToExport = monthFilteredTransactions.map(tx => ({
    Date: tx.date,
    Description: tx.description,
    "Amount (BHD)": Number(tx.amount).toFixed(3),
    "Payment Method": tx.payment_method,
    Emergency: isEmergencyTx(tx) ? "Yes" : "No"
  }));

  if (dataToExport.length === 0) {
    alert("No transactions available for the selected month to export.");
    return;
  }

  const worksheet = XLSX.utils.json_to_sheet(dataToExport);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Transactions");

  XLSX.writeFile(workbook, `Expense_Report_${selectedMonth}.xlsx`);
}

function exportToPDF() {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF();
  const selectedMonth = monthPicker ? monthPicker.value : currentYearMonth;

  doc.setFontSize(16);
  doc.text(`Monthly Expense Report (${selectedMonth})`, 14, 15);
  
  doc.setFontSize(10);
  doc.text(`Total Expenses: ${document.getElementById('dashTotalExpenses').innerText}`, 14, 23);
  doc.text(`Total Savings: ${document.getElementById('dashTotalSavings').innerText}`, 14, 29);

  const tableRows = monthFilteredTransactions.map(tx => [
    tx.date,
    tx.description,
    `${Number(tx.amount).toFixed(3)} BHD`,
    tx.payment_method,
    isEmergencyTx(tx) ? "Emergency" : "Standard"
  ]);

  doc.autoTable({
    startY: 35,
    head: [['Date', 'Description', 'Amount', 'Method', 'Type']],
    headStyles: { fillColor: [0, 82, 204] },
    alternateRowStyles: { fillColor: [245, 247, 250] }
  });

  doc.save(`Expense_Report_${selectedMonth}.pdf`);
}

const celebrationForm = document.getElementById('celebrationForm');
if (celebrationForm) {
  celebrationForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const purpose = document.getElementById('celebPurpose').value.trim();
    const date = document.getElementById('celebDate').value;

    if (!purpose || !date) return;

    if (editCelebrationId) {
      const { error } = await supabaseClient.from('celebrations').update({
        date: date,
        purpose: purpose.toUpperCase()
      }).eq('id', editCelebrationId);

      if (!error) {
        await fetchCelebrations();
    await fetchTrackerItems();
        cancelEditCelebration();
        renderBBKTab();
      } else {
        alert("Error updating celebration: " + error.message);
      }
    } else {
      const newId = Math.floor(Math.random() * 2100000000).toString();
      const { error } = await supabaseClient.from('celebrations').insert([{
        id: newId,
        date: date,
        purpose: purpose.toUpperCase()
      }]);

      if (!error) {
        await fetchCelebrations();
    await fetchTrackerItems();
        celebrationForm.reset();
        renderBBKTab();
      } else {
        alert("Error adding celebration: " + error.message);
      }
    }
  });
}

checkAuthSession();


// ================= BBK SAVINGS LOGIC =================
let bbkSavingsData = {};

async function fetchBBKSavingsData() {
  const { data, error } = await supabaseClient
    .from('bbk_savings_data')
    .select('*');

  if (error) {
    console.error('Error fetching BBK savings data:', error.message);
    return;
  }

  bbkSavingsData = {};
  if (data) {
    data.forEach(row => {
      bbkSavingsData[row.year_month] = {
        monthlySavings: row.monthly_savings || 0,
        expenses: row.expenses || 0,
        currentAmount: row.current_amount || 0,
        asOfDate: row.as_of_date || getFormattedPreviousMonthEnd(row.year_month),
        exactAmountOverride: row.exact_amount_override
      };
    });
  }
}

function renderBBKSavingsTab() {
  const selectedMonthStr = bbkSavingsMonthPicker && bbkSavingsMonthPicker.value ? bbkSavingsMonthPicker.value : (monthPicker ? monthPicker.value : currentYearMonth);
  const [selectedYear, selectedMonth] = selectedMonthStr.split('-');
  
  const dateObj = new Date(`${selectedMonthStr}-01`);
  const monthName = dateObj.toLocaleString('default', { month: 'long' }).toUpperCase();

  const labelElem = document.getElementById('bbkSavingsHeaderMonthLabel');
  if (labelElem) labelElem.innerText = `${monthName} ${selectedYear}`;

  const chronologicalMonths = [];
  let currY = 2026;
  let currM = 8;
  const [targetY, targetM] = selectedMonthStr.split('-').map(Number);

  while (currY < targetY || (currY === targetY && currM <= targetM)) {
    const formattedM = String(currM).padStart(2, '0');
    chronologicalMonths.push(`${currY}-${formattedM}`);
    currM++;
    if (currM > 12) { currM = 1; currY++; }
  }

  for (let i = 0; i < chronologicalMonths.length; i++) {
    const mKey = chronologicalMonths[i];
    if (!bbkSavingsData[mKey]) {
      bbkSavingsData[mKey] = {
        monthlySavings: 0,
        expenses: 0,
        currentAmount: 0,
        asOfDate: getFormattedPreviousMonthEnd(mKey),
      };
    }

    if (i > 0) {
      const prevKey = chronologicalMonths[i - 1];
      const prevData = bbkSavingsData[prevKey];
      
      const prevTxList = allTransactions.filter(tx => tx.date && tx.date.substring(0, 7) === prevKey && isSavingExpenseTx(tx));
      const prevTxExpenses = prevTxList.reduce((sum, tx) => sum + (Number(tx.amount) || 0), 0);
      const prevEffectiveExpenses = (prevData.expenses !== undefined && prevData.expenses > 0) ? prevData.expenses : prevTxExpenses;

      const prevCalculated = (prevData.monthlySavings + prevData.currentAmount) - prevEffectiveExpenses;
      const prevFinal = (prevData.exactAmountOverride !== undefined && prevData.exactAmountOverride !== null)
        ? prevData.exactAmountOverride
        : prevCalculated;
        
      const hasPrevActivity = prevData.monthlySavings > 0 || prevEffectiveExpenses > 0 || (prevData.exactAmountOverride !== undefined && prevData.exactAmountOverride !== null);
      if (hasPrevActivity || prevFinal !== 0) {
        bbkSavingsData[mKey].currentAmount = prevFinal;
      }
    }
  }

  const mData = bbkSavingsData[selectedMonthStr];

  // Render Saving Expense breakdown table
  const savingsExpenseTbody = document.getElementById('bbkSavingsExpenseTableBody');
  const savingsExpenseTxList = allTransactions.filter(tx => tx.date && tx.date.substring(0, 7) === selectedMonthStr && isSavingExpenseTx(tx));
  let savingsDeductionsTotal = 0;

  if (savingsExpenseTbody) {
    let html = '';
    savingsExpenseTxList.forEach(tx => {
      const amt = Number(tx.amount) || 0;
      savingsDeductionsTotal += amt;
      const d = tx.date ? new Date(tx.date) : null;
      const dateStr = d ? `${d.getDate()}-${d.toLocaleString('default', { month: 'short' })}` : '';

      html += `
        <tr style="border-bottom: 1px solid rgba(255,255,255,0.05);">
          <td style="padding: 8px 10px; color: #f8fafc;">${tx.description}</td>
          <td style="text-align:center; padding: 8px 10px; color: #cbd5e1;">${dateStr}</td>
          <td style="text-align:right; font-weight:bold; color: #fca5a5; padding: 8px 10px;">BHD ${amt.toFixed(3)}</td>
        </tr>
      `;
    });

    if (savingsExpenseTxList.length === 0) {
      html = `<tr><td colspan="3" style="text-align:center; color:#94a3b8; padding:15px;">No saving expense deductions recorded for ${monthName} ${selectedYear}.</td></tr>`;
    }

    savingsExpenseTbody.innerHTML = html;
  }

  if (document.getElementById('bbkSavingsTotalDeductions')) {
    document.getElementById('bbkSavingsTotalDeductions').innerText = savingsDeductionsTotal.toFixed(3);
  }

  // If mData.expenses is 0 or unset but there are Saving Expense transactions, auto-populate expenses with transaction total
  const effectiveExpenses = (mData.expenses !== undefined && mData.expenses > 0) ? mData.expenses : savingsDeductionsTotal;

  const mSavingsElem = document.getElementById('bbkSavingsMonthly');
  const cAmountElem = document.getElementById('bbkSavingsCurrentAmount');
  const cDateElem = document.getElementById('bbkSavingsCurrentDate');
  const exactElem = document.getElementById('bbkSavingsExactAmount');
  const totalElem = document.getElementById('bbkSavingsMonthEndTotal');

  if (mSavingsElem) mSavingsElem.value = mData.monthlySavings.toFixed(3);
  if (cAmountElem) cAmountElem.value = mData.currentAmount.toFixed(3);
  
  if (cDateElem) {
    const rawDate = mData.asOfDate;
    if (rawDate && rawDate.match(/^\d{2}-[a-zA-Z]{3}-\d{4}$/)) {
      const parts = rawDate.split('-');
      const mNames = {jan:'01',feb:'02',mar:'03',apr:'04',may:'05',jun:'06',jul:'07',aug:'08',sep:'09',oct:'10',nov:'11',dec:'12'};
      const y = parts[2];
      const m = mNames[parts[1].toLowerCase()];
      const d = parts[0];
      cDateElem.value = `${y}-${m}-${d}`;
    } else {
      cDateElem.value = rawDate;
    }
  }

  // MONTH END TOTAL = strictly the calculated amount
  const calculatedTotal = (mData.monthlySavings + mData.currentAmount) - effectiveExpenses;
  
  if (totalElem) {
    totalElem.innerText = calculatedTotal.toFixed(3);
  }

  // EXACT AMOUNT = explicitly overridden amount, OR calculated total if not overridden
  const finalTotal = (mData.exactAmountOverride !== undefined && mData.exactAmountOverride !== null) 
    ? mData.exactAmountOverride 
    : calculatedTotal;
    
  if (exactElem) {
    exactElem.value = finalTotal.toFixed(3);
  }
}

async function toggleBBKSavingsFieldEdit(inputId, btnId, dateInputId = null) {
  const inputElem = document.getElementById(inputId);
  const btnElem = document.getElementById(btnId);
  const dateElem = dateInputId ? document.getElementById(dateInputId) : null;
  
  if (!inputElem || !btnElem) return;

  const selectedMonthStr = bbkSavingsMonthPicker && bbkSavingsMonthPicker.value ? bbkSavingsMonthPicker.value : (monthPicker ? monthPicker.value : currentYearMonth);
  if (!bbkSavingsData[selectedMonthStr]) {
    bbkSavingsData[selectedMonthStr] = {
      monthlySavings: 0,
      expenses: 0,
      currentAmount: 0,
      asOfDate: getFormattedPreviousMonthEnd(selectedMonthStr)
    };
  }

  const isReadOnly = inputElem.hasAttribute('readonly');

  if (isReadOnly) {
    inputElem.removeAttribute('readonly');
    inputElem.focus();
    inputElem.select();
    if (dateElem) dateElem.removeAttribute('readonly');
    btnElem.innerText = 'Save';
    btnElem.classList.add('btn-saving');
  } else {
    inputElem.setAttribute('readonly', 'true');
    if (dateElem) dateElem.setAttribute('readonly', 'true');
    btnElem.innerText = 'Edit';
    btnElem.classList.remove('btn-saving');

    const newValue = parseFloat(inputElem.value) || 0;

    if (inputId === 'bbkSavingsMonthly') {
      bbkSavingsData[selectedMonthStr].monthlySavings = newValue;
    } else if (inputId === 'bbkSavingsExpenses') {
      bbkSavingsData[selectedMonthStr].expenses = newValue;
    } else if (inputId === 'bbkSavingsCurrentAmount') {
      bbkSavingsData[selectedMonthStr].currentAmount = newValue;
      if (dateElem && dateElem.value) {
        const dObj = new Date(dateElem.value);
        if (!isNaN(dObj)) {
          const day = String(dObj.getDate()).padStart(2, '0');
          const mName = dObj.toLocaleString('default', { month: 'short' });
          bbkSavingsData[selectedMonthStr].asOfDate = `${day}-${mName}-${dObj.getFullYear()}`;
        }
      }
    } else if (inputId === 'bbkSavingsExactAmount') {
      bbkSavingsData[selectedMonthStr].exactAmountOverride = inputElem.value === '' ? null : newValue;
    }

    const mData = bbkSavingsData[selectedMonthStr];

    const { error } = await supabaseClient
      .from('bbk_savings_data')
      .upsert({
        year_month: selectedMonthStr,
        monthly_savings: mData.monthlySavings,
        expenses: mData.expenses,
        current_amount: mData.currentAmount,
        as_of_date: mData.asOfDate || getFormattedPreviousMonthEnd(selectedMonthStr),
        exact_amount_override: mData.exactAmountOverride !== undefined ? mData.exactAmountOverride : null,
        updated_at: new Date().toISOString()
      });

    if (error) {
      alert("Error saving to database: " + error.message);
    } else {
      await fetchBBKSavingsData();
      renderBBKSavingsTab();
    }
  }
}


let editCelebrationId = null;

function editCelebration(id) {
  const c = celebrations.find(x => String(x.id) === String(id));
  if (!c) return;
  editCelebrationId = id;
  document.getElementById('celebPurpose').value = c.purpose;
  document.getElementById('celebDate').value = c.date;
  document.getElementById('celebSubmitBtn').innerText = 'Update Event';
  document.getElementById('celebCancelBtn').style.display = 'inline-block';
}

function cancelEditCelebration() {
  editCelebrationId = null;
  document.getElementById('celebrationForm').reset();
  document.getElementById('celebSubmitBtn').innerText = 'Add Event';
  document.getElementById('celebCancelBtn').style.display = 'none';
}

// ================= MAINTENANCE / ITEM TRACKER =================
let trackerItems = [];
let replenishmentHistory = [];
let editMaintenanceId = null;

function getLocalReplenishHistory() {
  try {
    return JSON.parse(localStorage.getItem('replenishment_history') || '[]');
  } catch (e) {
    return [];
  }
}

function saveLocalReplenishHistory(hist) {
  try {
    localStorage.setItem('replenishment_history', JSON.stringify(hist));
  } catch (e) {
    console.warn('Could not save to localStorage', e);
  }
}

async function fetchTrackerItems() {
  const { data, error } = await supabaseClient.from('item_tracker').select('*');
  if (data) {
    trackerItems = data.sort((a, b) => {
      const getTarget = (item) => {
        if (!item.lifespan_months || item.lifespan_months <= 0) return Infinity;
        const d = new Date(item.last_replaced);
        if (item.lifespan_unit === 'days') d.setDate(d.getDate() + Number(item.lifespan_months));
        else d.setMonth(d.getMonth() + Number(item.lifespan_months));
        return d.getTime();
      };
      
      const targetA = getTarget(a);
      const targetB = getTarget(b);
      
      if (targetA !== targetB) return targetA - targetB;
      return new Date(a.last_replaced) - new Date(b.last_replaced);
    });
    updateMaintenanceBadge();
  }
  
  await fetchReplenishmentHistory();
}

async function fetchReplenishmentHistory() {
  try {
    const { data, error } = await supabaseClient
      .from('replenishment_history')
      .select('*')
      .order('replaced_date', { ascending: false });
    if (!error && data) {
      replenishmentHistory = data;
      saveLocalReplenishHistory(data);
    } else {
      // Fallback to local storage
      replenishmentHistory = getLocalReplenishHistory();
    }
  } catch (e) {
    replenishmentHistory = getLocalReplenishHistory();
  }
}

function formatDurationDays(days) {
  if (days === 0) return 'Same day';
  if (days === 1) return '1 day';
  if (days < 30) return `${days} days`;
  const months = Math.floor(days / 30.4);
  const remDays = Math.round(days % 30.4);
  if (remDays === 0) return months === 1 ? '1 month' : `${months} months`;
  return `${months}m ${remDays}d (${days} days)`;
}

function renderMaintenanceTab() {
  const container = document.getElementById('maintenanceListContainer');
  if (!container) return;
  
  if (trackerItems.length === 0) {
    container.innerHTML = '<p style="color:#cbd5e1; grid-column: 1/-1; text-align:center;">No items tracked yet.</p>';
    return;
  }
  
  const today = new Date();
  today.setHours(0,0,0,0);
  
  let urgentCount = 0;
  
  container.innerHTML = trackerItems.map(item => {
    const lastReplaced = new Date(item.last_replaced);
    lastReplaced.setHours(0,0,0,0);
    const diffTime = today - lastReplaced;
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    
    // Check replacement history for this item
    const itemHistory = replenishmentHistory.filter(h => 
      String(h.item_id) === String(item.id) || 
      (h.item_name && h.item_name.toLowerCase().trim() === item.item_name.toLowerCase().trim())
    );
    const historyCount = itemHistory.length;
    const latestHistory = historyCount > 0 ? itemHistory[0] : null;
    
    let historySnippet = '';
    if (latestHistory && latestHistory.days_lasted !== undefined && latestHistory.days_lasted !== null) {
      const durText = formatDurationDays(Number(latestHistory.days_lasted));
      historySnippet = `
        <div style="margin-top: 6px; padding: 6px 10px; background: rgba(56, 189, 248, 0.08); border-left: 3px solid #38bdf8; border-radius: 4px; font-size: 0.8rem; color: #bae6fd;">
          &#x1F4CA; Previous piece lasted: <strong>${durText}</strong>
          <span style="color: #94a3b8; font-size: 0.75rem;">(${latestHistory.start_date || 'prev'} &rarr; ${latestHistory.replaced_date})</span>
        </div>
      `;
    }
    
    let statusHtml = '';
    
    if (item.lifespan_months && item.lifespan_months > 0) {
      // Calculate target date
      const targetDate = new Date(lastReplaced);
      if (item.lifespan_unit === 'days') {
        targetDate.setDate(targetDate.getDate() + Number(item.lifespan_months));
      } else {
        targetDate.setMonth(targetDate.getMonth() + Number(item.lifespan_months));
      }
      
      const targetDiffTime = targetDate - today;
      const targetDiffDays = Math.ceil(targetDiffTime / (1000 * 60 * 60 * 24));
      
      if (targetDiffDays < 0) {
        urgentCount++;
        statusHtml = `<div style="color: #ef4444; font-weight: bold; margin-top: 5px;">&#x26A0;&#xFE0F; OVERDUE by ${Math.abs(targetDiffDays)} days</div>`;
      } else if (targetDiffDays <= 7) {
        urgentCount++;
        statusHtml = `<div style="color: #facc15; font-weight: bold; margin-top: 5px;">&#x26A0;&#xFE0F; Replace in ${targetDiffDays} days</div>`;
      } else {
        statusHtml = `<div style="color: #4ade80; margin-top: 5px;">Replace in ${targetDiffDays} days</div>`;
      }
      statusHtml += `<div style="font-size: 0.75rem; color: #cbd5e1;">Target: ${targetDate.toISOString().split('T')[0]} (Active: ${diffDays} days)</div>`;
    } else {
      statusHtml = `<div style="color: #38bdf8; font-weight: bold; margin-top: 5px;">Active for ${diffDays} days</div>`;
    }

    // Linked Inventory Stock badge
    let invBadgeHtml = '';
    const linkedInvId = getLinkedInventoryId(item);
    if (linkedInvId && typeof inventoryItems !== 'undefined' && Array.isArray(inventoryItems)) {
      const invItem = inventoryItems.find(x => String(x.id) === String(linkedInvId));
      if (invItem) {
        const qty = Number(invItem.quantity) || 0;
        const minStock = invItem.min_stock !== null && invItem.min_stock !== undefined ? Number(invItem.min_stock) : 1;
        const unit = invItem.unit || 'pcs';
        let badgeColor = '#4ade80';
        let badgeBg = 'rgba(74, 222, 128, 0.14)';
        let badgeBorder = 'rgba(74, 222, 128, 0.35)';
        if (qty <= 0) {
          badgeColor = '#f87171';
          badgeBg = 'rgba(239, 68, 68, 0.18)';
          badgeBorder = 'rgba(239, 68, 68, 0.5)';
        } else if (qty <= minStock) {
          badgeColor = '#facc15';
          badgeBg = 'rgba(250, 204, 21, 0.15)';
          badgeBorder = 'rgba(250, 204, 21, 0.45)';
        }
        invBadgeHtml = `<div style="margin-top: 8px; display: inline-flex; align-items: center; gap: 5px; background: ${badgeBg}; border: 1px solid ${badgeBorder}; color: ${badgeColor}; padding: 3px 9px; border-radius: 12px; font-size: 0.76rem; font-weight: 600;">&#x1F4E6; ${invItem.item_name}: ${qty} ${unit} left</div>`;
      }
    }
    
    return `
      <div style="background: rgba(0, 0, 0, 0.45); padding: 15px; border-radius: 8px; border: 1px solid rgba(255,255,255,0.12); position: relative; display: flex; flex-direction: column; justify-content: space-between;">
        <div>
          <div style="display:flex; justify-content:space-between; align-items:flex-start;">
            <strong style="color:white; font-size: 1.1rem;">${item.item_name}</strong>
            <div style="display:flex; gap: 8px;">
              <button onclick="editMaintenance('${item.id}')" style="background:none; border:none; color:#38bdf8; cursor:pointer; font-weight:bold; font-size: 0.8rem;" title="Edit">&#x270F; Edit</button>
              <button onclick="deleteMaintenance('${item.id}')" style="background:none; border:none; color:#ef4444; cursor:pointer; font-weight:bold; font-size: 0.8rem;" title="Delete">&times;</button>
            </div>
          </div>
          <div style="font-size: 0.85rem; color: #94a3b8; margin-top: 4px;">Last Replaced: <span style="color:#f8fafc; font-weight:500;">${item.last_replaced}</span></div>
          ${statusHtml}
          ${invBadgeHtml}
          ${historySnippet}
        </div>
        
        <div style="display:flex; gap:8px; margin-top: 15px;">
          <button onclick="replacedToday('${item.id}')" style="flex:2; padding: 8px 10px; background: rgba(56, 189, 248, 0.12); border: 1px solid #38bdf8; color: #38bdf8; border-radius: 6px; cursor: pointer; font-weight: bold; font-size: 0.85rem; transition: 0.2s;">&#x2705; Replaced Today</button>
          <button onclick="openReplenishHistory('${item.id}')" style="flex:1; padding: 8px 10px; background: rgba(250, 204, 21, 0.12); border: 1px solid rgba(250, 204, 21, 0.4); color: #facc15; border-radius: 6px; cursor: pointer; font-weight: bold; font-size: 0.82rem; transition: 0.2s;" title="View past lifespans and history">&#x1F4DC; History${historyCount > 0 ? ` (${historyCount})` : ''}</button>
        </div>
      </div>
    `;
  }).join('');

  populateMaintInventoryDropdown();

  const tabBtn = document.querySelector('button[onclick*="maintenanceTab"]');
  if (tabBtn) {
     if (urgentCount > 0) {
        tabBtn.innerHTML = `&#x1F527; Maintenance <span style="background:#ef4444; color:white; padding: 2px 6px; border-radius: 10px; font-size:0.7rem; margin-left:4px;">${urgentCount}</span>`;
     } else {
        tabBtn.innerHTML = `&#x1F527; Maintenance`;
     }
  }
}

function getLocalReplenishInvLinks() {
  try {
    return JSON.parse(localStorage.getItem('replenishInventoryLinks') || '{}');
  } catch (e) {
    return {};
  }
}

function saveLocalReplenishInvLink(trackerId, invId) {
  const map = getLocalReplenishInvLinks();
  if (invId) {
    map[String(trackerId)] = String(invId);
  } else {
    delete map[String(trackerId)];
  }
  localStorage.setItem('replenishInventoryLinks', JSON.stringify(map));
}

function getLinkedInventoryId(item) {
  if (!item) return '';
  if (item.inventory_item_id) return String(item.inventory_item_id);
  const localMap = getLocalReplenishInvLinks();
  return localMap[String(item.id)] || '';
}

function populateMaintInventoryDropdown(forceSelectedValue = null) {
  const sel = document.getElementById('maintInventoryLink');
  if (!sel) return;
  const currentVal = forceSelectedValue !== null ? String(forceSelectedValue) : sel.value;
  const items = (typeof inventoryItems !== 'undefined' && Array.isArray(inventoryItems)) ? inventoryItems : [];

  let optionsHtml = `<option value="">&#x1F4E6; Link to Inventory (optional)</option>`;
  const sorted = [...items].sort((a, b) => (a.item_name || '').localeCompare(b.item_name || ''));
  sorted.forEach(inv => {
    const qty = Number(inv.quantity) || 0;
    const unit = inv.unit || 'pcs';
    optionsHtml += `<option value="${inv.id}">&#x1F4E6; ${inv.item_name} (${qty} ${unit})</option>`;
  });
  sel.innerHTML = optionsHtml;
  if (currentVal) {
    sel.value = currentVal;
  }
}

const maintForm = document.getElementById('maintenanceForm');
if (maintForm) {
  maintForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('maintName').value.trim();
    const date = document.getElementById('maintDate').value;
    const lifespan = document.getElementById('maintLifespan').value;
    const unit = document.getElementById('maintLifespanUnit').value;
    const invLinkVal = document.getElementById('maintInventoryLink') ? document.getElementById('maintInventoryLink').value : '';
    const lifespanVal = lifespan ? parseFloat(lifespan) : null;
    
    if (!name || !date) return;
    
    if (editMaintenanceId) {
      const updateObj = {
        item_name: name,
        last_replaced: date,
        lifespan_months: lifespanVal,
        lifespan_unit: unit,
        inventory_item_id: invLinkVal || null
      };
      let { error } = await supabaseClient.from('item_tracker').update(updateObj).eq('id', editMaintenanceId);
      if (error && (error.message || '').includes('inventory_item_id')) {
        // Graceful fallback if column not yet added in Supabase
        delete updateObj.inventory_item_id;
        ({ error } = await supabaseClient.from('item_tracker').update(updateObj).eq('id', editMaintenanceId));
      }
      
      if (!error) {
        saveLocalReplenishInvLink(editMaintenanceId, invLinkVal);
        await fetchTrackerItems();
        cancelEditMaintenance();
        renderMaintenanceTab();
      } else { alert(error.message); }
    } else {
      const newId = Math.floor(Math.random() * 2100000000).toString();
      const insertObj = {
        id: newId,
        item_name: name,
        last_replaced: date,
        lifespan_months: lifespanVal,
        lifespan_unit: unit,
        inventory_item_id: invLinkVal || null
      };
      let { error } = await supabaseClient.from('item_tracker').insert([insertObj]);
      if (error && (error.message || '').includes('inventory_item_id')) {
        delete insertObj.inventory_item_id;
        ({ error } = await supabaseClient.from('item_tracker').insert([insertObj]));
      }
      
      if (!error) {
        saveLocalReplenishInvLink(newId, invLinkVal);
        await fetchTrackerItems();
        maintForm.reset();
        if (document.getElementById('maintInventoryLink')) document.getElementById('maintInventoryLink').value = '';
        renderMaintenanceTab();
      } else { alert(error.message); }
    }
  });
}

function editMaintenance(id) {
  const item = trackerItems.find(x => String(x.id) === String(id));
  if (!item) return;
  editMaintenanceId = id;
  document.getElementById('maintName').value = item.item_name;
  document.getElementById('maintDate').value = item.last_replaced;
  document.getElementById('maintLifespan').value = item.lifespan_months || '';
  document.getElementById('maintLifespanUnit').value = item.lifespan_unit || 'months';
  populateMaintInventoryDropdown(getLinkedInventoryId(item));
  document.getElementById('maintSubmitBtn').innerText = 'Update Item';
  document.getElementById('maintCancelBtn').style.display = 'inline-block';
}

function cancelEditMaintenance() {
  editMaintenanceId = null;
  document.getElementById('maintenanceForm').reset();
  if (document.getElementById('maintInventoryLink')) document.getElementById('maintInventoryLink').value = '';
  document.getElementById('maintSubmitBtn').innerText = 'Add Item';
  document.getElementById('maintCancelBtn').style.display = 'none';
}

async function deleteMaintenance(id) {
  const item = trackerItems.find(x => String(x.id) === String(id));
  const name = item ? item.item_name : 'this item';
  if (!confirm(`Are you sure you want to delete "${name}"?`)) return;

  const { error } = await supabaseClient.from('item_tracker').delete().eq('id', id);
  if (!error) {
    // Also delete history for this item
    try {
      await supabaseClient.from('replenishment_history').delete().eq('item_id', id);
    } catch(e) {}
    const localHist = getLocalReplenishHistory().filter(h => String(h.item_id) !== String(id));
    saveLocalReplenishHistory(localHist);
    await fetchTrackerItems();
    renderMaintenanceTab();
  }
}

async function replacedToday(id) {
  const item = trackerItems.find(x => String(x.id) === String(id));
  if (!item) return;

  // Convert current local date to YYYY-MM-DD taking timezone into account
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  const todayStr = d.toISOString().split('T')[0];

  const prevDate = item.last_replaced;
  let daysLasted = 0;
  if (prevDate) {
    const pDate = new Date(prevDate);
    pDate.setHours(0,0,0,0);
    const nDate = new Date(todayStr);
    nDate.setHours(0,0,0,0);
    daysLasted = Math.max(0, Math.round((nDate - pDate) / (1000 * 60 * 60 * 24)));
  }

  const historyRecord = {
    id: Math.floor(Math.random() * 2100000000).toString(),
    item_id: item.id,
    item_name: item.item_name,
    start_date: prevDate || todayStr,
    replaced_date: todayStr,
    days_lasted: daysLasted,
    created_at: new Date().toISOString()
  };

  // Save to Supabase replenishment_history table (if table exists)
  try {
    const { error: histError } = await supabaseClient.from('replenishment_history').insert([historyRecord]);
    if (histError) {
      console.warn('Could not insert to replenishment_history table, saving locally:', histError.message);
    }
  } catch (e) {
    console.warn('Supabase history table error, fallback to local', e);
  }

  // Always sync to local storage history as well
  const currentLocal = getLocalReplenishHistory();
  currentLocal.unshift(historyRecord);
  saveLocalReplenishHistory(currentLocal);

  // Update item_tracker last_replaced
  const { error } = await supabaseClient.from('item_tracker').update({
    last_replaced: todayStr
  }).eq('id', id);
  
  if (!error) {
    // If linked to an Inventory item, automatically deduct 1 stock
    let inventoryMsg = '';
    const linkedInvId = getLinkedInventoryId(item);
    if (linkedInvId && typeof inventoryItems !== 'undefined' && Array.isArray(inventoryItems)) {
      const invItem = inventoryItems.find(x => String(x.id) === String(linkedInvId));
      if (invItem) {
        const oldQty = Number(invItem.quantity) || 0;
        const unit = invItem.unit || 'pcs';
        if (oldQty > 0) {
          const newQty = oldQty - 1;
          const nowIso = new Date().toISOString();
          invItem.quantity = newQty;
          invItem.updated_at = nowIso;
          const { error: invErr } = await supabaseClient
            .from('inventory_items')
            .update({ quantity: newQty, updated_at: nowIso })
            .eq('id', invItem.id);
          if (!invErr) {
            if (typeof logInventoryHistory === 'function') {
              await logInventoryHistory(invItem, oldQty, newQty, `Replaced Today (${item.item_name})`);
            }
            inventoryMsg = `\n\n📦 Inventory deducted: ${invItem.item_name} (${newQty} ${unit} left)`;
            if (newQty === 0) {
              inventoryMsg += ` — OUT OF STOCK!`;
            }
          } else {
            console.warn('Could not deduct inventory:', invErr.message);
          }
          if (typeof renderInventory === 'function') renderInventory();
        } else {
          inventoryMsg = `\n\n⚠️ Note: "${invItem.item_name}" is already at 0 ${unit} in Inventory!`;
        }
      }
    }

    await fetchTrackerItems();
    renderMaintenanceTab();
    
    // Quick confirmation
    const durDesc = formatDurationDays(daysLasted);
    alert(`✅ Marked "${item.item_name}" as replaced today!\n\nThe piece you replaced lasted: ${durDesc} (${prevDate} to ${todayStr}).${inventoryMsg}`);
  } else {
    alert(error.message);
  }
}

function openReplenishHistory(id) {
  const item = trackerItems.find(x => String(x.id) === String(id));
  if (!item) return;

  const modal = document.getElementById('replenishHistoryModal');
  const titleEl = document.getElementById('replenishHistoryTitle');
  const subtitleEl = document.getElementById('replenishHistorySubtitle');
  const bodyEl = document.getElementById('replenishHistoryBody');

  if (!modal || !bodyEl) return;

  titleEl.innerHTML = `&#x1F4DC; History: ${item.item_name}`;
  subtitleEl.innerText = `Currently installed piece started on ${item.last_replaced}`;

  const itemHistory = replenishmentHistory
    .filter(h => String(h.item_id) === String(item.id) || (h.item_name && h.item_name.toLowerCase().trim() === item.item_name.toLowerCase().trim()))
    .sort((a,b) => new Date(b.replaced_date || b.created_at) - new Date(a.replaced_date || a.created_at));

  if (itemHistory.length === 0) {
    bodyEl.innerHTML = `
      <div style="text-align:center; padding: 30px 15px; color:#cbd5e1;">
        <div style="font-size:2.2rem; margin-bottom:10px;">&#x1F4AD;</div>
        <div style="font-weight:bold; font-size:1.05rem; color:#facc15; margin-bottom:6px;">No past replacements logged yet</div>
        <div style="font-size:0.85rem; color:#94a3b8; max-width:340px; margin:0 auto;">
          The current piece has been active since <strong>${item.last_replaced}</strong>.
          Whenever you click <strong>Replaced Today</strong>, the completed cycle and how many days/months it lasted will be recorded here!
        </div>
      </div>
    `;
  } else {
    // Calculate average lifespan
    const totalDays = itemHistory.reduce((sum, h) => sum + Number(h.days_lasted || 0), 0);
    const avgDays = Math.round(totalDays / itemHistory.length);

    let avgHtml = `
      <div style="background: rgba(250, 204, 21, 0.1); border: 1px solid rgba(250, 204, 21, 0.3); border-radius: 8px; padding: 12px; margin-bottom: 15px; display:flex; justify-content:space-around; text-align:center;">
        <div>
          <div style="font-size:0.75rem; color:#94a3b8; text-transform:uppercase;">Total Replacements</div>
          <div style="font-size:1.2rem; font-weight:bold; color:#facc15;">${itemHistory.length}</div>
        </div>
        <div>
          <div style="font-size:0.75rem; color:#94a3b8; text-transform:uppercase;">Average Lifespan</div>
          <div style="font-size:1.2rem; font-weight:bold; color:#38bdf8;">${formatDurationDays(avgDays)}</div>
        </div>
      </div>
    `;

    const listHtml = itemHistory.map((h, idx) => {
      const durText = formatDurationDays(Number(h.days_lasted || 0));
      return `
        <div style="background: rgba(0,0,0,0.4); border: 1px solid rgba(255,255,255,0.1); border-radius: 8px; padding: 12px; margin-bottom: 10px; display:flex; justify-content:space-between; align-items:center;">
          <div>
            <div style="font-weight:bold; color:#f8fafc; font-size:0.95rem;">
              Cycle #${itemHistory.length - idx}: Lasted <span style="color:#4ade80;">${durText}</span>
            </div>
            <div style="font-size:0.8rem; color:#94a3b8; margin-top:3px;">
              &#x1F4C5; ${h.start_date || 'Start'} &rarr; <strong>${h.replaced_date}</strong>
            </div>
          </div>
          <button onclick="deleteReplenishHistoryItem('${h.id}', '${item.id}')" style="background:none; border:none; color:#ef4444; cursor:pointer; font-size:1rem; padding:4px 8px;" title="Delete this record">&times;</button>
        </div>
      `;
    }).join('');

    bodyEl.innerHTML = avgHtml + listHtml;
  }

  modal.style.display = 'flex';
}

function closeReplenishHistoryModal() {
  const modal = document.getElementById('replenishHistoryModal');
  if (modal) modal.style.display = 'none';
}

async function deleteReplenishHistoryItem(histId, itemId) {
  if (!confirm('Delete this history record?')) return;

  try {
    await supabaseClient.from('replenishment_history').delete().eq('id', histId);
  } catch (e) {}

  const currentLocal = getLocalReplenishHistory().filter(h => String(h.id) !== String(histId));
  saveLocalReplenishHistory(currentLocal);

  await fetchReplenishmentHistory();
  renderMaintenanceTab();
  openReplenishHistory(itemId);
}


function updateMaintenanceBadge() {
  const tabBtn = document.querySelector('button[onclick*="maintenanceTab"]');
  if (!tabBtn) return;
  
  const today = new Date();
  today.setHours(0,0,0,0);
  let urgentCount = 0;
  
  trackerItems.forEach(item => {
    if (!item.lifespan_months || item.lifespan_months <= 0) return;
    const lastReplaced = new Date(item.last_replaced);
    lastReplaced.setHours(0,0,0,0);
    const targetDate = new Date(lastReplaced);
    if (item.lifespan_unit === 'days') {
      targetDate.setDate(targetDate.getDate() + Number(item.lifespan_months));
    } else {
      targetDate.setMonth(targetDate.getMonth() + Number(item.lifespan_months));
    }
    const targetDiffTime = targetDate - today;
    const targetDiffDays = Math.ceil(targetDiffTime / (1000 * 60 * 60 * 24));
    if (targetDiffDays <= 7) urgentCount++;
  });

  warrantyItems.forEach(w => {
    if (!w.warranty_duration || w.warranty_duration <= 0) return;
    const pDate = new Date(w.purchase_date);
    pDate.setHours(0,0,0,0);
    const expDate = new Date(pDate);
    if (w.warranty_unit === 'months') {
      expDate.setMonth(expDate.getMonth() + Number(w.warranty_duration));
    } else {
      expDate.setFullYear(expDate.getFullYear() + Number(w.warranty_duration));
    }
    const diffDays = Math.ceil((expDate - today) / (1000 * 60 * 60 * 24));
    // Count if expiring within 30 days or already expired
    if (diffDays <= 30) urgentCount++;
  });
  
  if (urgentCount > 0) {
     tabBtn.innerHTML = `&#x1F527; Maintenance <span style="background:#ef4444; color:white; padding: 2px 6px; border-radius: 10px; font-size:0.7rem; margin-left:4px;">${urgentCount}</span>`;
  } else {
     tabBtn.innerHTML = `&#x1F527; Maintenance`;
  }
}

// ==========================================
// WARRANTIES & RECEIPTS LOGIC
// ==========================================
let warrantyItems = [];
let editWarrantyId = null;

function switchMaintenanceSubTab(sub) {
  const replBtn = document.getElementById('subTabReplenishBtn');
  const warrBtn = document.getElementById('subTabWarrantyBtn');
  const replSec = document.getElementById('maintReplenishSection');
  const warrSec = document.getElementById('maintWarrantySection');

  if (sub === 'replenish') {
    if (replBtn) { replBtn.style.background = '#facc15'; replBtn.style.color = '#000'; }
    if (warrBtn) { warrBtn.style.background = 'rgba(56, 189, 248, 0.15)'; warrBtn.style.color = '#38bdf8'; }
    if (replSec) replSec.style.display = 'block';
    if (warrSec) warrSec.style.display = 'none';
    renderMaintenanceTab();
  } else {
    if (warrBtn) { warrBtn.style.background = '#38bdf8'; warrBtn.style.color = '#000'; }
    if (replBtn) { replBtn.style.background = 'rgba(250, 204, 21, 0.15)'; replBtn.style.color = '#facc15'; }
    if (replSec) replSec.style.display = 'none';
    if (warrSec) warrSec.style.display = 'block';
    renderWarranties();
  }
}

async function fetchWarranties() {
  const { data, error } = await supabaseClient.from('warranties').select('*');
  if (data) {
    warrantyItems = data.sort((a, b) => {
      const getExp = (w) => {
        const d = new Date(w.purchase_date);
        if (w.warranty_unit === 'months') d.setMonth(d.getMonth() + Number(w.warranty_duration));
        else d.setFullYear(d.getFullYear() + Number(w.warranty_duration));
        return d.getTime();
      };
      return getExp(a) - getExp(b);
    });
    updateMaintenanceBadge();
  }
}

function renderWarranties() {
  const container = document.getElementById('warrantyListContainer');
  if (!container) return;

  if (warrantyItems.length === 0) {
    container.innerHTML = '<p style="color:#cbd5e1; grid-column: 1/-1; text-align:center;">No warranties tracked yet.</p>';
    return;
  }

  const today = new Date();
  today.setHours(0,0,0,0);

  container.innerHTML = warrantyItems.map(item => {
    const pDate = new Date(item.purchase_date);
    pDate.setHours(0,0,0,0);
    const expDate = new Date(pDate);
    if (item.warranty_unit === 'months') {
      expDate.setMonth(expDate.getMonth() + Number(item.warranty_duration));
    } else {
      expDate.setFullYear(expDate.getFullYear() + Number(item.warranty_duration));
    }

    const diffDays = Math.ceil((expDate - today) / (1000 * 60 * 60 * 24));
    let statusBadge = '';

    if (diffDays < 0) {
      statusBadge = `<span style="background: rgba(239, 68, 68, 0.2); color: #ef4444; border: 1px solid #ef4444; padding: 2px 8px; border-radius: 12px; font-size: 0.75rem; font-weight: bold;">Expired (${Math.abs(diffDays)}d ago)</span>`;
    } else if (diffDays <= 30) {
      statusBadge = `<span style="background: rgba(250, 204, 21, 0.2); color: #facc15; border: 1px solid #facc15; padding: 2px 8px; border-radius: 12px; font-size: 0.75rem; font-weight: bold;">Expires in ${diffDays}d</span>`;
    } else {
      const monthsLeft = Math.floor(diffDays / 30);
      statusBadge = `<span style="background: rgba(74, 222, 128, 0.2); color: #4ade80; border: 1px solid #4ade80; padding: 2px 8px; border-radius: 12px; font-size: 0.75rem; font-weight: bold;">Active (${monthsLeft > 0 ? monthsLeft + ' mos' : diffDays + 'd'} left)</span>`;
    }

    const safeReceiptUrl = item.receipt_url ? item.receipt_url.replace(/'/g, "\\'") : '';
    const safeItemName = (item.item_name || 'Receipt').replace(/'/g, "\\'");
    const priceDisplay = (item.price !== null && item.price !== undefined && item.price !== '') ? `<strong style="color:#facc15;">${Number(item.price).toFixed(3)} BHD</strong>` : '';

    return `
      <div style="background: rgba(0, 0, 0, 0.5); border: 1px solid rgba(56, 189, 248, 0.25); border-radius: 8px; padding: 15px; display: flex; flex-direction: column; justify-content: space-between;">
        <div>
          <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 8px;">
            <div>
              <h4 style="margin: 0; color: #f8fafc; font-size: 1.05rem;">${item.item_name}</h4>
              ${priceDisplay ? `<div style="font-size: 0.85rem; margin-top: 2px;">${priceDisplay}</div>` : ''}
            </div>
            <div style="display: flex; gap: 5px;">
              <button onclick="editWarranty('${item.id}')" style="background:none; border:none; color: #38bdf8; cursor:pointer; font-size:0.85rem;" title="Edit">&#x270F;</button>
              <button onclick="deleteWarranty('${item.id}')" style="background:none; border:none; color: #ef4444; cursor:pointer; font-size:0.85rem;" title="Delete">&times;</button>
            </div>
          </div>
          <div style="margin-bottom: 8px;">${statusBadge}</div>
          <div style="font-size: 0.8rem; color: #94a3b8; line-height: 1.5;">
            <div>Purchased: <strong style="color:#cbd5e1;">${item.purchase_date}</strong></div>
            <div>Warranty: <strong style="color:#cbd5e1;">${item.warranty_duration} ${item.warranty_unit || 'years'}</strong></div>
            <div>Expires: <strong style="color:#cbd5e1;">${expDate.toISOString().split('T')[0]}</strong></div>
            ${item.notes ? `<div style="margin-top: 4px; font-style: italic; color: #cbd5e1;">${item.notes}</div>` : ''}
          </div>
        </div>

        <div style="margin-top: 15px; padding-top: 10px; border-top: 1px solid rgba(255,255,255,0.1); display:flex; gap:8px;">
          ${item.receipt_url ? `
            <button onclick="viewReceipt('${safeReceiptUrl}', '${safeItemName}')" style="flex:1; padding: 6px 10px; background: rgba(56, 189, 248, 0.15); border: 1px solid #38bdf8; color: #38bdf8; border-radius: 6px; cursor: pointer; font-size: 0.85rem; font-weight: bold;">
              &#x1F9FE; View Receipt
            </button>
          ` : `
            <span style="flex:1; font-size: 0.8rem; color: #64748b; font-style: italic; text-align: center; padding: 6px 0;">No receipt attached</span>
          `}
        </div>
      </div>
    `;
  }).join('');
}

// Receipt Modal Controls
function viewReceipt(url, itemName) {
  const modal = document.getElementById('receiptModal');
  const title = document.getElementById('receiptModalTitle');
  const body = document.getElementById('receiptModalBody');
  if (!modal || !body) return;

  title.innerText = `&#x1F9FE; Receipt: ${itemName}`;
  const isPdf = url.toLowerCase().endsWith('.pdf');

  if (isPdf) {
    body.innerHTML = `
      <p style="color:#cbd5e1; margin-bottom:15px;">PDF document attached.</p>
      <a href="${url}" target="_blank" rel="noopener noreferrer" style="display:inline-block; padding: 10px 20px; background: #0284c7; color: white; text-decoration: none; border-radius: 6px; font-weight: bold;">
        &#x1F4D6; Open PDF in New Tab
      </a>
    `;
  } else {
    body.innerHTML = `
      <img src="${url}" alt="Receipt" style="max-width: 100%; max-height: 70vh; border-radius: 6px; object-fit: contain;">
      <div style="margin-top:10px;">
        <a href="${url}" target="_blank" rel="noopener noreferrer" style="color: #38bdf8; font-size: 0.85rem; text-decoration: underline;">Open original image</a>
      </div>
    `;
  }

  modal.style.display = 'flex';
}

function closeReceiptModal() {
  const modal = document.getElementById('receiptModal');
  if (modal) modal.style.display = 'none';
}

// Form Submission (Add / Edit)
const warrantyForm = document.getElementById('warrantyForm');
if (warrantyForm) {
  warrantyForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('warrItemName').value.trim();
    const price = document.getElementById('warrPrice').value;
    const date = document.getElementById('warrPurchaseDate').value;
    const duration = document.getElementById('warrDuration').value;
    const unit = document.getElementById('warrDurationUnit').value;
    const notes = document.getElementById('warrNotes').value.trim();
    const fileInput = document.getElementById('warrReceiptFile');
    const submitBtn = document.getElementById('warrSubmitBtn');

    if (!name || !date || !duration) return;

    submitBtn.disabled = true;
    submitBtn.innerText = 'Saving...';

    try {
      let receiptUrl = null;

      // Handle file upload to Supabase storage if selected
      if (fileInput && fileInput.files && fileInput.files.length > 0) {
        const file = fileInput.files[0];
        const fileExt = file.name.split('.').pop();
        const fileName = `${Date.now()}_${Math.floor(Math.random() * 10000)}.${fileExt}`;
        const filePath = `receipts/${fileName}`;

        const { data: uploadData, error: uploadError } = await supabaseClient
          .storage
          .from('receipts')
          .upload(filePath, file);

        if (uploadError) {
          alert('Failed to upload receipt: ' + uploadError.message);
          submitBtn.disabled = false;
          submitBtn.innerText = editWarrantyId ? 'Update Warranty' : 'Add Warranty';
          return;
        }

        const { data: { publicUrl } } = supabaseClient
          .storage
          .from('receipts')
          .getPublicUrl(filePath);

        receiptUrl = publicUrl;
      }

      const priceVal = (price !== '' && !isNaN(price)) ? parseFloat(price) : null;

      if (editWarrantyId) {
        const updatePayload = {
          item_name: name,
          price: priceVal,
          purchase_date: date,
          warranty_duration: parseFloat(duration),
          warranty_unit: unit,
          notes: notes
        };
        if (receiptUrl) updatePayload.receipt_url = receiptUrl;

        const { error } = await supabaseClient.from('warranties').update(updatePayload).eq('id', editWarrantyId);
        if (!error) {
          await fetchWarranties();
          cancelEditWarranty();
          renderWarranties();
        } else {
          alert(error.message);
        }
      } else {
        const newId = Math.floor(Math.random() * 2100000000).toString();
        const { error } = await supabaseClient.from('warranties').insert([{
          id: newId,
          item_name: name,
          price: priceVal,
          purchase_date: date,
          warranty_duration: parseFloat(duration),
          warranty_unit: unit,
          notes: notes,
          receipt_url: receiptUrl
        }]);

        if (!error) {
          await fetchWarranties();
          warrantyForm.reset();
          renderWarranties();
        } else {
          alert(error.message);
        }
      }
    } catch (err) {
      alert('Error: ' + err.message);
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerText = editWarrantyId ? 'Update Warranty' : 'Add Warranty';
    }
  });
}

function editWarranty(id) {
  const item = warrantyItems.find(x => String(x.id) === String(id));
  if (!item) return;

  editWarrantyId = id;
  document.getElementById('warrItemName').value = item.item_name || '';
  document.getElementById('warrPrice').value = (item.price !== null && item.price !== undefined) ? item.price : '';
  document.getElementById('warrPurchaseDate').value = item.purchase_date || '';
  document.getElementById('warrDuration').value = item.warranty_duration || '';
  document.getElementById('warrDurationUnit').value = item.warranty_unit || 'years';
  document.getElementById('warrNotes').value = item.notes || '';

  document.getElementById('warrSubmitBtn').innerText = 'Update Warranty';
  document.getElementById('warrCancelBtn').style.display = 'inline-block';
}

function cancelEditWarranty() {
  editWarrantyId = null;
  if (warrantyForm) warrantyForm.reset();
  document.getElementById('warrSubmitBtn').innerText = 'Add Warranty';
  document.getElementById('warrCancelBtn').style.display = 'none';
}

async function deleteWarranty(id) {
  const item = warrantyItems.find(x => String(x.id) === String(id));
  const name = item ? item.item_name : 'this warranty item';
  if (!confirm(`Are you sure you want to delete "${name}"?`)) return;

  const { error } = await supabaseClient.from('warranties').delete().eq('id', id);
  if (!error) {
    await fetchWarranties();
    renderWarranties();
  } else {
    alert(error.message);
  }
}

// ==========================================
// 🚗 CAR / FUELIO TRACKER LOGIC
// ==========================================
let fuelLogs = [];
let carServices = [];
let editFuelId = null;
let editServiceId = null;
let oldFuelBeforeEdit = null;
let oldServiceBeforeEdit = null;

function switchCarSubTab(sub) {
  const fuelBtn = document.getElementById('carSubTabFuelBtn');
  const srvBtn = document.getElementById('carSubTabServiceBtn');
  const statsBtn = document.getElementById('carSubTabStatsBtn');
  const fuelSec = document.getElementById('carFuelSection');
  const srvSec = document.getElementById('carServiceSection');
  const statsSec = document.getElementById('carStatsSection');

  if (sub === 'fuel') {
    if (fuelBtn) { fuelBtn.style.background = '#38bdf8'; fuelBtn.style.color = '#000'; }
    if (srvBtn) { srvBtn.style.background = 'rgba(250, 204, 21, 0.15)'; srvBtn.style.color = '#facc15'; }
    if (statsBtn) { statsBtn.style.background = 'rgba(74, 222, 128, 0.15)'; statsBtn.style.color = '#4ade80'; }
    if (fuelSec) fuelSec.style.display = 'block';
    if (srvSec) srvSec.style.display = 'none';
    if (statsSec) statsSec.style.display = 'none';
    renderFuelLogs();
  } else if (sub === 'service') {
    if (srvBtn) { srvBtn.style.background = '#facc15'; srvBtn.style.color = '#000'; }
    if (fuelBtn) { fuelBtn.style.background = 'rgba(56, 189, 248, 0.15)'; fuelBtn.style.color = '#38bdf8'; }
    if (statsBtn) { statsBtn.style.background = 'rgba(74, 222, 128, 0.15)'; statsBtn.style.color = '#4ade80'; }
    if (fuelSec) fuelSec.style.display = 'none';
    if (srvSec) srvSec.style.display = 'block';
    if (statsSec) statsSec.style.display = 'none';
    renderCarServices();
  } else if (sub === 'stats') {
    if (statsBtn) { statsBtn.style.background = '#4ade80'; statsBtn.style.color = '#000'; }
    if (fuelBtn) { fuelBtn.style.background = 'rgba(56, 189, 248, 0.15)'; fuelBtn.style.color = '#38bdf8'; }
    if (srvBtn) { srvBtn.style.background = 'rgba(250, 204, 21, 0.15)'; srvBtn.style.color = '#facc15'; }
    if (fuelSec) fuelSec.style.display = 'none';
    if (srvSec) srvSec.style.display = 'none';
    if (statsSec) statsSec.style.display = 'block';
    calculateCarDetailedStats();
  }
}

function calculateCarDetailedStats() {
  if (fuelLogs.length === 0) return;

  const sorted = [...fuelLogs].sort((a,b) => new Date(a.date) - new Date(b.date));
  const first = sorted[0];
  const latest = sorted[sorted.length - 1];

  const totalDist = latest.odometer - first.odometer;
  const totalDays = Math.max(1, Math.round((new Date(latest.date) - new Date(first.date)) / (1000 * 60 * 60 * 24)));
  const totalMonths = Math.max(1, totalDays / 30.417);

  // Years & Months calculations
  const now = new Date(latest.date);
  const currentYear = now.getFullYear();
  const prevYear = currentYear - 1;
  const currentMonthStr = latest.date.substring(0, 7);
  
  // Previous month string
  const pDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const prevMonthStr = `${pDate.getFullYear()}-${String(pDate.getMonth() + 1).padStart(2, '0')}`;

  let distThisYear = 0, distPrevYear = 0;
  let distThisMonth = 0, distPrevMonth = 0;
  let costThisYear = 0, costPrevYear = 0;
  let costThisMonth = 0, costPrevMonth = 0;
  let totalFuelLiters = 0;
  let totalFuelCost = 0;
  let minFillup = Infinity, maxFillup = 0;
  let bestPrice = Infinity, worstPrice = 0;
  let kmlList = [];

  sorted.forEach((f, idx) => {
    const yr = new Date(f.date).getFullYear();
    const ym = f.date.substring(0, 7);
    const cost = Number(f.total_cost || 0);
    const liters = Number(f.fuel_litres || 0);
    const pricePerL = f.price_per_litre ? Number(f.price_per_litre) : (liters > 0 ? cost / liters : 0);

    totalFuelLiters += liters;
    totalFuelCost += cost;

    if (liters > 0 && liters < minFillup) minFillup = liters;
    if (liters > maxFillup) maxFillup = liters;
    if (pricePerL > 0 && pricePerL < bestPrice) bestPrice = pricePerL;
    if (pricePerL > worstPrice) worstPrice = pricePerL;

    if (f.kml && f.kml > 0 && f.kml < 50) kmlList.push(Number(f.kml));

    if (idx > 0) {
      const dist = f.odometer - sorted[idx - 1].odometer;
      if (dist > 0) {
        if (yr === currentYear) distThisYear += dist;
        if (yr === prevYear) distPrevYear += dist;
        if (ym === currentMonthStr) distThisMonth += dist;
        if (ym === prevMonthStr) distPrevMonth += dist;
      }
    }

    if (yr === currentYear) costThisYear += cost;
    if (yr === prevYear) costPrevYear += cost;
    if (ym === currentMonthStr) costThisMonth += cost;
    if (ym === prevMonthStr) costPrevMonth += cost;
  });

  const avgKml = kmlList.length > 0 ? (kmlList.reduce((a,b)=>a+b,0) / kmlList.length) : 0;
  const bestKml = kmlList.length > 0 ? Math.max(...kmlList) : 0;
  const worstKml = kmlList.length > 0 ? Math.min(...kmlList) : 0;
  const avgCostPerKm = totalDist > 0 ? (totalFuelCost / totalDist) : 0;

  // Set DOM Values
  const setEl = (id, val) => { const el = document.getElementById(id); if (el) el.innerText = val; };

  setEl('statTotalDist', `${totalDist.toLocaleString()} km`);
  setEl('statDistThisYear', `${distThisYear.toLocaleString()} km`);
  setEl('statDistPrevYear', `${distPrevYear.toLocaleString()} km`);
  setEl('statDistThisMonth', `${distThisMonth.toLocaleString()} km`);
  setEl('statDistPrevMonth', `${distPrevMonth.toLocaleString()} km`);
  setEl('statAvgPerDay', `${(totalDist / totalDays).toFixed(2)} km`);
  setEl('statAvgPerMonth', `${(totalDist / totalMonths).toFixed(2)} km`);

  setEl('statTotalFillups', `${fuelLogs.length}`);
  setEl('statTotalLiters', `${totalFuelLiters.toFixed(2)} L`);
  setEl('statAvgKml', `${avgKml.toFixed(2)} km/L`);
  setEl('statBestKml', `${bestKml.toFixed(2)} km/L`);
  setEl('statWorstKml', `${worstKml.toFixed(2)} km/L`);
  setEl('statMinFillup', `${minFillup !== Infinity ? minFillup.toFixed(2) : '--'} L`);
  setEl('statMaxFillup', `${maxFillup.toFixed(2)} L`);

  setEl('statTotalCostBhd', `${totalFuelCost.toFixed(3)} BHD`);
  setEl('statCostThisYear', `${costThisYear.toFixed(3)} BHD`);
  setEl('statCostPrevYear', `${costPrevYear.toFixed(3)} BHD`);
  setEl('statCostThisMonth', `${costThisMonth.toFixed(3)} BHD`);
  setEl('statCostPrevMonth', `${costPrevMonth.toFixed(3)} BHD`);
  setEl('statAvgCostPerKm', `${avgCostPerKm.toFixed(3)} BHD / km`);
  setEl('statAvgCostPerMonth', `${(totalFuelCost / totalMonths).toFixed(3)} BHD`);
  setEl('statAvgCostPerDay', `${(totalFuelCost / totalDays).toFixed(3)} BHD`);
  setEl('statBestGasPrice', `${bestPrice !== Infinity ? bestPrice.toFixed(3) : '--'} BHD/L`);
}

async function fetchFuelLogs() {
  const { data, error } = await supabaseClient.from('fuel_logs').select('*').order('odometer', { ascending: false });
  if (data) {
    fuelLogs = data;
    // Sync latest price per litre as default if no custom default is saved yet
    if (fuelLogs.length > 0 && !localStorage.getItem('defaultFuelUnitPrice')) {
      const latest = fuelLogs[0];
      const latestPrice = latest.price_per_litre
        ? Number(latest.price_per_litre)
        : (latest.fuel_litres > 0 ? Number(latest.total_cost) / Number(latest.fuel_litres) : 0);
      if (latestPrice > 0) {
        localStorage.setItem('defaultFuelUnitPrice', latestPrice.toFixed(3));
      }
    }
    if (typeof applyDefaultFuelPrice === 'function' && !editFuelId) {
      applyDefaultFuelPrice();
    }
    updateCarMetrics();
    renderFuelLogs();
  }
}

async function fetchCarServices() {
  const { data, error } = await supabaseClient.from('car_services').select('*').order('date', { ascending: false });
  if (data) {
    carServices = data;
    updateCarMetrics();
    renderCarServices();
  }
}

function updateCarMetrics() {
  const latestOdoEl = document.getElementById('carLatestOdo');
  const avgKmlEl = document.getElementById('carAvgKml');
  const totalFuelEl = document.getElementById('carTotalFuelSpent');
  const totalServiceEl = document.getElementById('carTotalServiceSpent');

  let maxOdo = 0;
  let totalFuelCost = 0;
  let kmlSum = 0;
  let kmlCount = 0;

  fuelLogs.forEach(f => {
    if (f.odometer && f.odometer > maxOdo) maxOdo = f.odometer;
    totalFuelCost += Number(f.total_cost || 0);
    if (f.kml && f.kml > 0 && f.kml < 50) {
      kmlSum += Number(f.kml);
      kmlCount++;
    }
  });

  carServices.forEach(s => {
    if (s.odometer && s.odometer > maxOdo) maxOdo = s.odometer;
  });

  const totalServiceCost = carServices.reduce((sum, s) => sum + Number(s.cost || 0), 0);

  if (latestOdoEl) latestOdoEl.innerText = maxOdo > 0 ? `${maxOdo.toLocaleString()} km` : '-- km';
  if (avgKmlEl) avgKmlEl.innerText = kmlCount > 0 ? `${(kmlSum / kmlCount).toFixed(2)} km/L` : '-- km/L';
  if (totalFuelEl) totalFuelEl.innerText = `${totalFuelCost.toFixed(3)} BHD`;
  if (totalServiceEl) totalServiceEl.innerText = `${totalServiceCost.toFixed(3)} BHD`;

  updateCarServiceDue(maxOdo);
}

function updateCarServiceDue(currentOdo) {
  const targetEl = document.getElementById('carNextServiceTarget');
  const detailsEl = document.getElementById('carNextServiceDetails');
  const badgeEl = document.getElementById('carNextServiceBadge');
  const bannerEl = document.getElementById('carServiceDueBanner');

  if (!targetEl || !detailsEl || !badgeEl) return;

  // Find the last periodic service (e.g. 10000km, 20000km, 30000km, 40000km)
  // or any service item with category 'Service' or having a substantial odometer reading
  const serviceRecords = carServices
    .filter(s => s.date && (s.category === 'Service' || /service|oil/i.test(s.title)))
    .sort((a,b) => new Date(b.date) - new Date(a.date));

  const lastService = serviceRecords.length > 0 ? serviceRecords[0] : null;

  let lastServiceOdo = 0;
  let lastServiceDate = new Date('2024-04-15'); // Car purchase date fallback

  if (lastService) {
    lastServiceOdo = Number(lastService.odometer || 0);
    lastServiceDate = new Date(lastService.date);
  }

  // Next service interval is either +10,000 km from last service or 6 months (whichever comes first)
  // Milestone title (e.g. 50,000 km Service)
  let nextMilestoneKm = 10000;
  if (lastServiceOdo > 0) {
    nextMilestoneKm = (Math.floor(lastServiceOdo / 10000) + 1) * 10000;
  }
  if (currentOdo >= nextMilestoneKm) {
    nextMilestoneKm = (Math.floor(currentOdo / 10000) + 1) * 10000;
  }

  // Exact target km is last service odometer + 10,000 km
  let nextTargetKm = lastServiceOdo > 0 ? (lastServiceOdo + 10000) : nextMilestoneKm;
  if (currentOdo >= nextTargetKm && lastServiceOdo === 0) {
    nextTargetKm = nextMilestoneKm;
  }

  const kmRemaining = Math.round(nextTargetKm - currentOdo);

  // Calculate 6 months from last service date
  const sixMonthsTarget = new Date(lastServiceDate);
  sixMonthsTarget.setMonth(sixMonthsTarget.getMonth() + 6);
  
  const today = new Date();
  today.setHours(0,0,0,0);
  sixMonthsTarget.setHours(0,0,0,0);

  const daysRemaining = Math.ceil((sixMonthsTarget - today) / (1000 * 60 * 60 * 24));
  const dateTargetStr = sixMonthsTarget.toISOString().split('T')[0];

  targetEl.innerText = `${nextMilestoneKm.toLocaleString()} km Service`;

  // Determine which is closer: km or months
  // Assuming ~50 km/day average
  const estimatedDaysToKm = kmRemaining > 0 ? Math.round(kmRemaining / 50) : 0;
  const isKmCloser = estimatedDaysToKm < daysRemaining;

  let urgency = 'normal'; // 'normal', 'soon', 'overdue'

  if (kmRemaining <= 0 || daysRemaining <= 0) {
    urgency = 'overdue';
  } else if (kmRemaining <= 1000 || daysRemaining <= 30) {
    urgency = 'soon';
  }

  let statusBadgeHtml = '';
  if (urgency === 'overdue') {
    const overdueReason = (kmRemaining <= 0 && daysRemaining <= 0) 
      ? `Overdue by ${Math.abs(kmRemaining).toLocaleString()} km & ${Math.abs(daysRemaining)} days`
      : (kmRemaining <= 0 ? `Overdue by ${Math.abs(kmRemaining).toLocaleString()} km` : `Overdue by ${Math.abs(daysRemaining)} days`);
    statusBadgeHtml = `<span style="background: rgba(239, 68, 68, 0.25); color: #ef4444; border: 1px solid #ef4444; padding: 4px 12px; border-radius: 14px; font-size: 0.8rem; font-weight: bold;">&#x26A0;&#xFE0F; ${overdueReason}</span>`;
    if (bannerEl) bannerEl.style.borderColor = '#ef4444';
  } else if (urgency === 'soon') {
    statusBadgeHtml = `<span style="background: rgba(250, 204, 21, 0.25); color: #facc15; border: 1px solid #facc15; padding: 4px 12px; border-radius: 14px; font-size: 0.8rem; font-weight: bold;">&#x26A0;&#xFE0F; Service Due Soon</span>`;
    if (bannerEl) bannerEl.style.borderColor = '#facc15';
  } else {
    statusBadgeHtml = `<span style="background: rgba(74, 222, 128, 0.2); color: #4ade80; border: 1px solid #4ade80; padding: 4px 12px; border-radius: 14px; font-size: 0.8rem; font-weight: bold;">&#x2705; Good Condition</span>`;
    if (bannerEl) bannerEl.style.borderColor = 'rgba(56, 189, 248, 0.35)';
  }

  badgeEl.innerHTML = statusBadgeHtml;

  const kmText = kmRemaining > 0 ? `${kmRemaining.toLocaleString()} km left` : `${Math.abs(kmRemaining).toLocaleString()} km overdue`;
  const timeText = daysRemaining > 0 ? `${daysRemaining} days left (${dateTargetStr})` : `${Math.abs(daysRemaining)} days overdue (${dateTargetStr})`;

  detailsEl.innerHTML = `
    <strong>By Mileage:</strong> ${kmText} (Target: ${nextTargetKm.toLocaleString()} km) &bull; 
    <strong>By Time (6 mos):</strong> ${timeText}
    <br><span style="font-size: 0.75rem; color: #94a3b8; font-style: italic;">Next service is triggered by whichever limit arrives first.</span>
  `;

  // Update tab button badge if car service is due
  updateCarTabBadge(urgency);
}

function updateCarTabBadge(urgency) {
  const carBtn = document.querySelector('button[onclick*="carTab"]');
  if (!carBtn) return;

  if (urgency === 'overdue') {
    carBtn.innerHTML = `&#x1F697; My Car <span style="background:#ef4444; color:white; padding: 2px 6px; border-radius: 10px; font-size:0.7rem; margin-left:4px;">!</span>`;
  } else if (urgency === 'soon') {
    carBtn.innerHTML = `&#x1F697; My Car <span style="background:#facc15; color:#000; padding: 2px 6px; border-radius: 10px; font-size:0.7rem; margin-left:4px;">!</span>`;
  } else {
    carBtn.innerHTML = `&#x1F697; My Car`;
  }
}

function renderFuelLogs() {
  const container = document.getElementById('fuelListContainer');
  if (!container) return;

  if (fuelLogs.length === 0) {
    container.innerHTML = '<p style="color:#cbd5e1; text-align:center; padding:20px;">No fill-ups logged yet.</p>';
    return;
  }

  container.innerHTML = fuelLogs.map((log, idx) => {
    const kmlDisplay = log.kml ? `<span style="background:rgba(74, 222, 128, 0.2); color:#4ade80; border:1px solid #4ade80; padding:2px 8px; border-radius:12px; font-size:0.75rem; font-weight:bold;">${Number(log.kml).toFixed(2)} km/L</span>` : '';
    const dateFormatted = (log.date || '').replace('T', ' ').substring(0, 16);

    return `
      <div style="background: rgba(0, 0, 0, 0.45); border: 1px solid rgba(56, 189, 248, 0.2); border-radius: 8px; padding: 12px 16px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
        <div style="display:flex; flex-direction:column; gap:4px;">
          <div style="display:flex; align-items:center; gap:8px;">
            <strong style="color:#f8fafc; font-size:1.05rem;">${Number(log.odometer).toLocaleString()} km</strong>
            ${kmlDisplay}
            ${log.is_full_tank ? '<span style="font-size:0.7rem; color:#94a3b8; background:rgba(255,255,255,0.1); padding:2px 6px; border-radius:4px;">Full</span>' : ''}
          </div>
          <div style="font-size:0.8rem; color:#94a3b8;">
            <span>${dateFormatted}</span>
            ${log.station_city ? ` &bull; <span>${log.station_city}</span>` : ''}
          </div>
          <div style="font-size:0.8rem; color:#cbd5e1;">
            ${Number(log.fuel_litres).toFixed(2)} L pumped ${log.price_per_litre ? `(@ ${Number(log.price_per_litre).toFixed(3)} BHD/L)` : ''}
          </div>
        </div>

        <div style="display:flex; align-items:center; gap:12px;">
          <strong style="font-size:1.15rem; color:#facc15;">${Number(log.total_cost).toFixed(3)} BHD</strong>
          <div style="display:flex; gap:6px;">
            <button onclick="editFuel('${log.id}')" style="background:none; border:none; color:#38bdf8; cursor:pointer; font-weight:bold; font-size:0.9rem;" title="Edit">&#x270F;</button>
            <button onclick="deleteFuel('${log.id}')" style="background:none; border:none; color:#ef4444; cursor:pointer; font-weight:bold; font-size:1rem;" title="Delete">&times;</button>
          </div>
        </div>
      </div>
    `;
  }).join('');
}

function renderCarServices() {
  const container = document.getElementById('serviceListContainer');
  if (!container) return;

  if (carServices.length === 0) {
    container.innerHTML = '<p style="color:#cbd5e1; text-align:center; padding:20px;">No car services logged yet.</p>';
    return;
  }

  container.innerHTML = carServices.map(srv => {
    const odoDisplay = srv.odometer ? `@ ${Number(srv.odometer).toLocaleString()} km` : '';
    const safeReceipt = srv.receipt_url ? srv.receipt_url.replace(/'/g, "\\'") : '';
    const safeTitle = (srv.title || 'Service').replace(/'/g, "\\'");

    return `
      <div style="background: rgba(0, 0, 0, 0.45); border: 1px solid rgba(250, 204, 21, 0.25); border-radius: 8px; padding: 12px 16px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
        <div style="display:flex; flex-direction:column; gap:4px;">
          <div style="display:flex; align-items:center; gap:8px;">
            <strong style="color:#f8fafc; font-size:1.05rem;">${srv.title}</strong>
            <span style="background:rgba(250, 204, 21, 0.2); color:#facc15; border:1px solid #facc15; padding:2px 8px; border-radius:12px; font-size:0.75rem;">${srv.category || 'Service'}</span>
          </div>
          <div style="font-size:0.8rem; color:#94a3b8;">
            <span>${srv.date}</span> ${odoDisplay ? `&bull; <span>${odoDisplay}</span>` : ''}
          </div>
          ${srv.notes ? `<div style="font-size:0.8rem; color:#cbd5e1; font-style:italic;">${srv.notes}</div>` : ''}
        </div>

        <div style="display:flex; align-items:center; gap:12px;">
          <strong style="font-size:1.15rem; color:#fb7185;">${Number(srv.cost).toFixed(3)} BHD</strong>
          <div style="display:flex; gap:6px;">
            ${srv.receipt_url ? `<button onclick="viewReceipt('${safeReceipt}', '${safeTitle}')" style="background:rgba(56, 189, 248, 0.15); border:1px solid #38bdf8; color:#38bdf8; border-radius:6px; padding:4px 8px; cursor:pointer; font-size:0.8rem;">&#x1F9FE; Receipt</button>` : ''}
            <button onclick="editService('${srv.id}')" style="background:none; border:none; color:#38bdf8; cursor:pointer; font-weight:bold; font-size:0.9rem;" title="Edit">&#x270F;</button>
            <button onclick="deleteService('${srv.id}')" style="background:none; border:none; color:#ef4444; cursor:pointer; font-weight:bold; font-size:1rem;" title="Delete">&times;</button>
          </div>
        </div>
      </div>
    `;
  }).join('');
}

// Set default fuel date and service date to today on load
const fuelDateInput = document.getElementById('fuelDate');
if (fuelDateInput && !fuelDateInput.value) {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  fuelDateInput.value = d.toISOString().split('T')[0];
}
const serviceDateInput = document.getElementById('serviceDate');
if (serviceDateInput && !serviceDateInput.value) {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  serviceDateInput.value = d.toISOString().split('T')[0];
}

// Known Bahrain Petrol Stations dataset (Official coordinates with friendly Waze/local names)
const BAHRAIN_PETROL_STATIONS = [{"name":"Hidd Petrol Station (Hidd)","lat":26.24108,"lon":50.65763},{"name":"Hidd Industrial Petrol Station","lat":26.22405,"lon":50.67868},{"name":"Busaiteen Petrol Station (Busaiteen)","lat":26.26744,"lon":50.60207},{"name":"Muharraq Club Petrol Station (Arad)","lat":26.25847,"lon":50.62915},{"name":"Qalali Petrol Station (Amwaj / Qalali)","lat":26.27932,"lon":50.64502},{"name":"Central Market Petrol Station (Manama)","lat":26.22767,"lon":50.56314},{"name":"Al Najem Petrol Station (Manama)","lat":26.2304,"lon":50.56886},{"name":"Okay Petrol Station (Hoora)","lat":26.23172,"lon":50.58968},{"name":"Al Adliyah Petrol Station (Mahooz)","lat":26.21087,"lon":50.58735},{"name":"Al Mudaifa Petrol Station (Umm Al Hassam)","lat":26.20731,"lon":50.59732},{"name":"Sehla Petrol Station (Sehla)","lat":26.20236,"lon":50.53658},{"name":"Benzena Petrol Station (Jasra)","lat":26.18304,"lon":50.48203},{"name":"Al Shorooq Petrol Station (Nuwaidrat)","lat":26.12772,"lon":50.59752},{"name":"Tubli Petrol Station (Tubli)","lat":26.1972,"lon":50.55746},{"name":"Salmabad Petrol Station (Salmabad)","lat":26.18649,"lon":50.519},{"name":"Zayed Town Petrol Station (Zayed Town)","lat":26.16768,"lon":50.54249},{"name":"A\u0027ali Petrol Station (A\u0027ali)","lat":26.15191,"lon":50.52816},{"name":"East Riffa Petrol Station (East Riffa)","lat":26.11216,"lon":50.57647},{"name":"West Riffa Petrol Station (West Riffa)","lat":26.12938,"lon":50.54981},{"name":"Al Oola Petrol Station (Riffa)","lat":26.12268,"lon":50.59005},{"name":"Al Estiqlal Petrol Station (Sanad / Isa Town)","lat":26.14971,"lon":50.57391},{"name":"Awali Petrol Station (Awali)","lat":26.09813,"lon":50.54413},{"name":"Sharq Awali Petrol Station (Awali)","lat":26.0975,"lon":50.54898},{"name":"Hamad Town Petrol Station (Roundabout 2)","lat":26.1326,"lon":50.49358},{"name":"Al Rawdah Petrol Station (Hamad Town)","lat":26.11276,"lon":50.50016},{"name":"Al Wadi Petrol Station (Hamad Town)","lat":26.097,"lon":50.50775},{"name":"In \u0026 Out Petrol Station (Hidd)","lat":26.22584,"lon":50.65708},{"name":"Muharraq Petrol Station (Muharraq)","lat":26.24699,"lon":50.60943},{"name":"Al Sayh Petrol Station (Busaiteen)","lat":26.28101,"lon":50.59745},{"name":"Yateem Petrol Station (Salmaniya)","lat":26.22668,"lon":50.58247},{"name":"Al Fateh Petrol Station (Juffair)","lat":26.21643,"lon":50.60892},{"name":"Adhari Petrol Station (Khamis)","lat":26.199,"lon":50.55274},{"name":"Al Rumaihi Petrol Station (Daih)","lat":26.20606,"lon":50.53957},{"name":"Hawar Petrol Station (Budaiya Hwy, Daih)","lat":26.21944,"lon":50.53509},{"name":"Al Seef Petrol Station (Seef)","lat":26.23794,"lon":50.534},{"name":"Saar Petrol Station (Saar)","lat":26.21626,"lon":50.48069},{"name":"The Station (Janabiya)","lat":26.18243,"lon":50.46822},{"name":"Salman City Petrol Station","lat":26.22723,"lon":50.446},{"name":"Al Waha Petrol Station (Sitra)","lat":26.1777,"lon":50.60995},{"name":"Isa Town Petrol Station (Isa Town)","lat":26.17122,"lon":50.55137},{"name":"Wadi Al Sail Petrol Station (Riffa)","lat":26.13636,"lon":50.521},{"name":"Al Maydan Petrol Station (Askar)","lat":26.10346,"lon":50.60087},{"name":"Al Sakhir Petrol Station (Sakhir)","lat":26.03539,"lon":50.53635},{"name":"Oil Kingdom Petrol Station (Hamala)","lat":26.16646,"lon":50.46596},{"name":"Malkiya Petrol Station (Malkiya)","lat":26.10312,"lon":50.49803},{"name":"Sakhir Petrol Station (BIC)","lat":26.04934,"lon":50.49945},{"name":"Formula Petrol Station (Zallaq / BIC)","lat":26.02317,"lon":50.49154},{"name":"Nuzha Petrol Station (Hamad Town)","lat":26.06177,"lon":50.50724},{"name":"Bapco Station (Diyar Al Muharraq)","lat":26.26611,"lon":50.61591},{"name":"Lulu Petrol Station (Naim, Manama)","lat":26.22337,"lon":50.57141},{"name":"Al Hoora Petrol Station (Hoora)","lat":26.23356,"lon":50.59586},{"name":"Al Khamis Petrol Station (Bilad Al Qadeem)","lat":26.20722,"lon":50.55192},{"name":"Sanabis Petrol Station (Sanabis)","lat":26.22813,"lon":50.54589},{"name":"Jawad Petrol Station (Barbar)","lat":26.22388,"lon":50.52171},{"name":"Juma Petrol Station (Shakhurah)","lat":26.21766,"lon":50.52637},{"name":"Sitra Petrol Station (Sitra)","lat":26.16482,"lon":50.60556},{"name":"Riffa Petrol Station (Bukowarah)","lat":26.13651,"lon":50.57176},{"name":"Hayan Valley Petrol Station (Jaww)","lat":26.02435,"lon":50.60905}];

function getGeoDistanceKm(lat1, lon1, lat2, lon2) {
  const R = 6371; // Earth's radius in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
            Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function findNearestPetrolStation(lat, lon) {
  let nearest = null;
  let minDistance = Infinity;

  for (const st of BAHRAIN_PETROL_STATIONS) {
    const dist = getGeoDistanceKm(lat, lon, st.lat, st.lon);
    if (dist < minDistance) {
      minDistance = dist;
      nearest = st;
    }
  }

  return { station: nearest, distanceKm: minDistance };
}

// Auto-detect location via phone/browser GPS with Waze-style Petrol Station detection
async function detectFuelLocation() {
  const stationInput = document.getElementById('fuelStation');
  const btn = event && event.target ? event.target : null;
  const originalBtnText = btn ? btn.innerText : 'ðŸ“ Detect';

  if (btn) btn.innerText = 'âŒ› Locating...';
  stationInput.placeholder = 'Detecting nearest petrol station...';

  const finishWithCity = (cityName) => {
    stationInput.value = cityName;
    if (btn) btn.innerText = originalBtnText;
    stationInput.placeholder = 'Station / City (optional)';
  };

  // Helper: Try IP-based city detection fallback
  const fallbackIpLocation = async () => {
    try {
      const r = await fetch('https://ipapi.co/json/');
      const d = await r.json();
      if (d && (d.latitude && d.longitude)) {
        const nearestMatch = findNearestPetrolStation(Number(d.latitude), Number(d.longitude));
        if (nearestMatch.station && nearestMatch.distanceKm <= 5.0) {
          finishWithCity(nearestMatch.station.name);
          return;
        }
      }
      if (d && (d.city || d.region)) {
        finishWithCity(`Bapco (${d.city || d.region})`);
        return;
      }
    } catch (e) {}
    finishWithCity('Bapco, Bahrain');
  };

  if (!navigator.geolocation) {
    await fallbackIpLocation();
    return;
  }

  navigator.geolocation.getCurrentPosition(
    async (pos) => {
      const lat = pos.coords.latitude;
      const lon = pos.coords.longitude;

      // 1. Check if we are near any known Bahrain petrol station (within 2.5 km)
      const nearestMatch = findNearestPetrolStation(lat, lon);
      if (nearestMatch.station && nearestMatch.distanceKm <= 2.5) {
        finishWithCity(nearestMatch.station.name);
        return;
      }

      // 2. Otherwise reverse geocode using clean local neighborhood names (e.g. Juffair, Mahooz, Seef, Adliya)
      try {
        const resp = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json&accept-language=en`);
        const data = await resp.json();
        if (data && data.address) {
          const addr = data.address;
          const neighborhood = addr.neighbourhood || addr.suburb || addr.quarter || addr.residential || addr.city_district;
          const city = addr.city || addr.town || addr.village || addr.county || 'Bahrain';
          
          let displayLocation = '';
          if (neighborhood) {
            displayLocation = `Bapco (${neighborhood})`;
          } else if (nearestMatch.station && nearestMatch.distanceKm <= 5.0) {
            displayLocation = nearestMatch.station.name;
          } else {
            displayLocation = `Bapco (${city})`;
          }
          finishWithCity(displayLocation);
        } else if (nearestMatch.station) {
          finishWithCity(nearestMatch.station.name);
        } else {
          finishWithCity('Bapco, Bahrain');
        }
      } catch (err) {
        if (nearestMatch.station && nearestMatch.distanceKm <= 5.0) {
          finishWithCity(nearestMatch.station.name);
        } else {
          await fallbackIpLocation();
        }
      }
    },
    async (err) => {
      console.warn('GPS position error, falling back to IP:', err.message);
      await fallbackIpLocation();
    },
    { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 }
  );
}

// Auto-calculate liters when Price/L or Total Paid changes
const fuelUnitPriceInput = document.getElementById('fuelUnitPrice');
const fuelCostInput = document.getElementById('fuelCost');
const fuelLitresInput = document.getElementById('fuelLitres');

function getDefaultFuelPrice() {
  const saved = localStorage.getItem('defaultFuelUnitPrice');
  if (saved && !isNaN(parseFloat(saved)) && parseFloat(saved) > 0) {
    return parseFloat(saved).toFixed(3);
  }
  if (fuelLogs && fuelLogs.length > 0) {
    const latest = fuelLogs[0];
    const latestPrice = latest.price_per_litre
      ? Number(latest.price_per_litre)
      : (latest.fuel_litres > 0 ? Number(latest.total_cost) / Number(latest.fuel_litres) : 0);
    if (latestPrice > 0) return latestPrice.toFixed(3);
  }
  return '0.200';
}

function applyDefaultFuelPrice() {
  if (fuelUnitPriceInput && !editFuelId) {
    fuelUnitPriceInput.value = getDefaultFuelPrice();
  }
}

// Pre-fill default Price / Litre on load
applyDefaultFuelPrice();

function autoCalcLitres() {
  const p = parseFloat(fuelUnitPriceInput.value);
  const c = parseFloat(fuelCostInput.value);
  if (p > 0 && c > 0) {
    fuelLitresInput.value = (c / p).toFixed(3);
  } else {
    fuelLitresInput.value = '';
  }
}

if (fuelUnitPriceInput && fuelCostInput) {
  fuelUnitPriceInput.addEventListener('input', autoCalcLitres);
  fuelCostInput.addEventListener('input', autoCalcLitres);
}

// Fuel Form Submission
const fuelForm = document.getElementById('fuelForm');
if (fuelForm) {
  fuelForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const dateVal = document.getElementById('fuelDate').value;
    const odoVal = parseFloat(document.getElementById('fuelOdo').value);
    const unitPriceVal = parseFloat(document.getElementById('fuelUnitPrice').value);
    const costVal = parseFloat(document.getElementById('fuelCost').value);
    const stationVal = document.getElementById('fuelStation').value.trim();
    const isFullVal = document.getElementById('fuelIsFull').checked;
    const submitBtn = document.getElementById('fuelSubmitBtn');

    if (!dateVal || isNaN(odoVal) || isNaN(unitPriceVal) || isNaN(costVal)) return;

    // Calculate Liters automatically
    const litresVal = unitPriceVal > 0 ? parseFloat((costVal / unitPriceVal).toFixed(3)) : 0;

    submitBtn.disabled = true;
    submitBtn.innerText = 'Saving...';

    // Calculate km/L against the previous fillup if available
    let calculatedKml = null;
    const sorted = [...fuelLogs].sort((a,b) => b.odometer - a.odometer);
    const prev = sorted.find(x => x.odometer < odoVal);
    if (prev && litresVal > 0) {
      calculatedKml = parseFloat(((odoVal - prev.odometer) / litresVal).toFixed(2));
    }

    try {
      if (editFuelId) {
        const { error } = await supabaseClient.from('fuel_logs').update({
          date: dateVal,
          odometer: odoVal,
          fuel_litres: litresVal,
          total_cost: costVal,
          price_per_litre: unitPriceVal,
          kml: calculatedKml,
          station_city: stationVal,
          is_full_tank: isFullVal
        }).eq('id', editFuelId);

        if (!error) {
          // Synchronize matching transaction in transactions table if it exists
          if (oldFuelBeforeEdit && typeof allTransactions !== 'undefined' && Array.isArray(allTransactions)) {
            const oldCostNum = Number(oldFuelBeforeEdit.total_cost || 0);
            const oldDateStr = (oldFuelBeforeEdit.date || '').substring(0, 10);
            const matchingTx = allTransactions.find(t => {
              const tDate = (t.date || '').substring(0, 10);
              const tAmt = Number(t.amount || 0);
              const desc = (t.description || '').toLowerCase();
              const isGas = desc.includes('bapco') || desc.includes('gas') || desc.includes('petrol') || desc.includes('fuel');
              return tDate === oldDateStr && Math.abs(tAmt - oldCostNum) < 0.005 && isGas;
            });

            if (matchingTx) {
              const newDesc = stationVal ? `Bapco gas (${stationVal})` : 'Bapco gas';
              const payMethod = document.getElementById('fuelPaymentMethod') ? document.getElementById('fuelPaymentMethod').value : matchingTx.payment_method;
              const isEmergVal = document.getElementById('fuelIsEmergency') ? document.getElementById('fuelIsEmergency').checked : matchingTx.is_emergency;
              const year_month = dateVal.substring(0, 7);

              const updatePayload = {
                date: dateVal,
                description: newDesc,
                amount: costVal,
                year_month: year_month
              };
              if (payMethod) updatePayload.payment_method = payMethod;
              if (typeof isEmergVal === 'boolean') updatePayload.is_emergency = isEmergVal;

              const { data: updatedTxData, error: txUpdateError } = await supabaseClient
                .from('transactions')
                .update(updatePayload)
                .eq('id', matchingTx.id)
                .select();

              if (!txUpdateError && updatedTxData && updatedTxData.length > 0) {
                await logTransactionHistory('UPDATED', updatedTxData[0], `Synced gas expense from Car Tab edit: ${newDesc} (${costVal} BHD)`);
                await fetchTransactions();
                applyFilters();
              }
            }
          }

          await fetchFuelLogs();
          cancelEditFuel();
        } else {
          alert(error.message);
        }
      } else {
        const newId = Math.floor(Math.random() * 2100000000).toString();
        const { error } = await supabaseClient.from('fuel_logs').insert([{
          id: newId,
          date: dateVal,
          odometer: odoVal,
          fuel_litres: litresVal,
          total_cost: costVal,
          price_per_litre: unitPriceVal,
          kml: calculatedKml,
          station_city: stationVal,
          is_full_tank: isFullVal
        }]);

        if (!error) {
          // If "Add to Expenses" is checked, automatically insert into transactions table
          const autoAddTx = document.getElementById('fuelAutoAddTx');
          const payMethod = document.getElementById('fuelPaymentMethod') ? document.getElementById('fuelPaymentMethod').value : 'Credit Card';

          if (autoAddTx && autoAddTx.checked) {
            const isEmergVal = document.getElementById('fuelIsEmergency') ? document.getElementById('fuelIsEmergency').checked : false;
            const txDesc = stationVal ? `Bapco gas (${stationVal})` : 'Bapco gas';
            const year_month = dateVal.substring(0, 7);
            const { data: { user } } = await supabaseClient.auth.getUser();

            const { data: txData, error: txError } = await supabaseClient.from('transactions').insert([{
              date: dateVal,
              description: txDesc,
              amount: costVal,
              payment_method: payMethod,
              is_emergency: isEmergVal,
              is_paid: true,
              year_month: year_month,
              user_id: user ? user.id : null
            }]).select();

            if (!txError && txData && txData.length > 0) {
              await logTransactionHistory('CREATED', txData[0], `Auto-added gas expense from Car Tab: ${txDesc} (${costVal} BHD via ${payMethod})`);
              await fetchTransactions();
              applyFilters();
            }
          }

          // Remember this price per litre as the new default for future fill-ups
          if (unitPriceVal > 0) {
            localStorage.setItem('defaultFuelUnitPrice', unitPriceVal.toFixed(3));
          }

          await fetchFuelLogs();
          fuelForm.reset();
          applyDefaultFuelPrice();
          if (fuelLitresInput) fuelLitresInput.value = '';
          const d = new Date();
          d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
          document.getElementById('fuelDate').value = d.toISOString().split('T')[0];
          if (document.getElementById('fuelAutoAddTx')) document.getElementById('fuelAutoAddTx').checked = true;
          if (document.getElementById('fuelPaymentMethod')) document.getElementById('fuelPaymentMethod').style.display = 'inline-block';
          if (document.getElementById('fuelEmergencyLabel')) document.getElementById('fuelEmergencyLabel').style.display = 'flex';
          if (document.getElementById('fuelIsEmergency')) document.getElementById('fuelIsEmergency').checked = false;
        } else {
          alert(error.message);
        }
      }
    } catch (err) {
      alert(err.message);
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerText = editFuelId ? 'Update Fill-up' : 'Add Fill-up';
    }
  });
}

function editFuel(id) {
  const item = fuelLogs.find(x => String(x.id) === String(id));
  if (!item) return;

  editFuelId = id;
  oldFuelBeforeEdit = { ...item };
  const dStr = (item.date || '').substring(0, 10);
  document.getElementById('fuelDate').value = dStr;
  document.getElementById('fuelOdo').value = item.odometer || '';
  document.getElementById('fuelUnitPrice').value = item.price_per_litre || (item.fuel_litres > 0 ? (item.total_cost / item.fuel_litres).toFixed(3) : '');
  document.getElementById('fuelCost').value = item.total_cost || '';
  document.getElementById('fuelLitres').value = item.fuel_litres || '';
  document.getElementById('fuelStation').value = item.station_city || '';
  document.getElementById('fuelIsFull').checked = (item.is_full_tank !== false);

  // If there's a matching transaction, sync the payment method and emergency status in the form if inputs exist
  if (typeof allTransactions !== 'undefined' && Array.isArray(allTransactions)) {
    const itemCostNum = Number(item.total_cost || 0);
    const itemDateStr = (item.date || '').substring(0, 10);
    const matchingTx = allTransactions.find(t => {
      const tDate = (t.date || '').substring(0, 10);
      const tAmt = Number(t.amount || 0);
      const desc = (t.description || '').toLowerCase();
      const isGas = desc.includes('bapco') || desc.includes('gas') || desc.includes('petrol') || desc.includes('fuel');
      return tDate === itemDateStr && Math.abs(tAmt - itemCostNum) < 0.005 && isGas;
    });

    if (matchingTx) {
      if (document.getElementById('fuelPaymentMethod') && matchingTx.payment_method) {
        document.getElementById('fuelPaymentMethod').value = matchingTx.payment_method;
      }
      if (document.getElementById('fuelIsEmergency')) {
        document.getElementById('fuelIsEmergency').checked = !!matchingTx.is_emergency;
      }
    }
  }

  document.getElementById('fuelSubmitBtn').innerText = 'Update Fill-up';
  document.getElementById('fuelCancelBtn').style.display = 'inline-block';
}

function cancelEditFuel() {
  editFuelId = null;
  oldFuelBeforeEdit = null;
  if (fuelForm) fuelForm.reset();
  if (fuelLitresInput) fuelLitresInput.value = '';
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  if (document.getElementById('fuelDate')) document.getElementById('fuelDate').value = d.toISOString().split('T')[0];
  applyDefaultFuelPrice();
  document.getElementById('fuelSubmitBtn').innerText = 'Add Fill-up';
  document.getElementById('fuelCancelBtn').style.display = 'none';
}

async function deleteFuel(id) {
  const item = fuelLogs.find(x => String(x.id) === String(id));
  const desc = item ? `${item.odometer} km (${item.total_cost} BHD)` : 'this fill-up';
  if (!confirm(`Are you sure you want to delete fill-up ${desc}?`)) return;

  const { error } = await supabaseClient.from('fuel_logs').delete().eq('id', id);
  if (!error) {
    await fetchFuelLogs();
  } else {
    alert(error.message);
  }
}

// Service Form Submission
const serviceForm = document.getElementById('serviceForm');
if (serviceForm) {
  serviceForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const titleVal = document.getElementById('serviceTitle').value.trim();
    const dateVal = document.getElementById('serviceDate').value;
    const odoVal = document.getElementById('serviceOdo').value ? parseFloat(document.getElementById('serviceOdo').value) : null;
    const costVal = parseFloat(document.getElementById('serviceCost').value);
    const catVal = document.getElementById('serviceCategory').value;
    const notesVal = document.getElementById('serviceNotes').value.trim();
    const fileInput = document.getElementById('serviceReceiptFile');
    const submitBtn = document.getElementById('serviceSubmitBtn');

    if (!titleVal || !dateVal || isNaN(costVal)) return;

    submitBtn.disabled = true;
    submitBtn.innerText = 'Saving...';

    try {
      let receiptUrl = null;

      if (fileInput && fileInput.files && fileInput.files.length > 0) {
        const file = fileInput.files[0];
        const fileExt = file.name.split('.').pop();
        const fileName = `${Date.now()}_car_${Math.floor(Math.random() * 10000)}.${fileExt}`;
        const filePath = `receipts/${fileName}`;

        const { data: uploadData, error: uploadError } = await supabaseClient
          .storage
          .from('receipts')
          .upload(filePath, file);

        if (uploadError) {
          alert('Failed to upload receipt: ' + uploadError.message);
          submitBtn.disabled = false;
          submitBtn.innerText = editServiceId ? 'Update Service' : 'Add Service';
          return;
        }

        const { data: { publicUrl } } = supabaseClient
          .storage
          .from('receipts')
          .getPublicUrl(filePath);

        receiptUrl = publicUrl;
      }

      if (editServiceId) {
        const updatePayload = {
          title: titleVal,
          date: dateVal,
          odometer: odoVal,
          cost: costVal,
          category: catVal,
          notes: notesVal
        };
        if (receiptUrl) updatePayload.receipt_url = receiptUrl;

        const { error } = await supabaseClient.from('car_services').update(updatePayload).eq('id', editServiceId);
        if (!error) {
          // Synchronize matching transaction in transactions table if it exists
          if (oldServiceBeforeEdit && typeof allTransactions !== 'undefined' && Array.isArray(allTransactions)) {
            const oldCostNum = Number(oldServiceBeforeEdit.cost || 0);
            const oldDateStr = (oldServiceBeforeEdit.date || '').substring(0, 10);
            const oldTitle = (oldServiceBeforeEdit.title || '').toLowerCase();
            const matchingTx = allTransactions.find(t => {
              const tDate = (t.date || '').substring(0, 10);
              const tAmt = Number(t.amount || 0);
              const desc = (t.description || '').toLowerCase();
              const isCarSrv = desc.includes('car:') || desc.includes('service') || desc.includes(oldTitle);
              return tDate === oldDateStr && Math.abs(tAmt - oldCostNum) < 0.005 && isCarSrv;
            });

            if (matchingTx) {
              const newDesc = `Car: ${titleVal} (${catVal})`;
              const payMethod = document.getElementById('servicePaymentMethod') ? document.getElementById('servicePaymentMethod').value : matchingTx.payment_method;
              const isEmergVal = document.getElementById('serviceIsEmergency') ? document.getElementById('serviceIsEmergency').checked : matchingTx.is_emergency;
              const year_month = dateVal.substring(0, 7);

              const txPayload = {
                date: dateVal,
                description: newDesc,
                amount: costVal,
                year_month: year_month
              };
              if (payMethod) txPayload.payment_method = payMethod;
              if (typeof isEmergVal === 'boolean') txPayload.is_emergency = isEmergVal;

              const { data: updatedTxData, error: txUpdateError } = await supabaseClient
                .from('transactions')
                .update(txPayload)
                .eq('id', matchingTx.id)
                .select();

              if (!txUpdateError && updatedTxData && updatedTxData.length > 0) {
                await logTransactionHistory('UPDATED', updatedTxData[0], `Synced car service expense from Car Tab edit: ${newDesc} (${costVal} BHD)`);
                await fetchTransactions();
                applyFilters();
              }
            }
          }

          await fetchCarServices();
          cancelEditService();
        } else {
          alert(error.message);
        }
      } else {
        const newId = Math.floor(Math.random() * 2100000000).toString();
        const { error } = await supabaseClient.from('car_services').insert([{
          id: newId,
          title: titleVal,
          date: dateVal,
          odometer: odoVal,
          cost: costVal,
          category: catVal,
          notes: notesVal,
          receipt_url: receiptUrl
        }]);

        if (!error) {
          // If "Add to Expenses" is checked, automatically insert into transactions table
          const autoAddTx = document.getElementById('serviceAutoAddTx');
          const payMethod = document.getElementById('servicePaymentMethod') ? document.getElementById('servicePaymentMethod').value : 'Credit Card';

          if (autoAddTx && autoAddTx.checked) {
            const isEmergVal = document.getElementById('serviceIsEmergency') ? document.getElementById('serviceIsEmergency').checked : false;
            const txDesc = `Car: ${titleVal} (${catVal})`;
            const year_month = dateVal.substring(0, 7);
            const { data: { user } } = await supabaseClient.auth.getUser();

            const { data: txData, error: txError } = await supabaseClient.from('transactions').insert([{
              date: dateVal,
              description: txDesc,
              amount: costVal,
              payment_method: payMethod,
              is_emergency: isEmergVal,
              is_paid: true,
              year_month: year_month,
              user_id: user ? user.id : null
            }]).select();

            if (!txError && txData && txData.length > 0) {
              await logTransactionHistory('CREATED', txData[0], `Auto-added car service expense: ${txDesc} (${costVal} BHD via ${payMethod})`);
              await fetchTransactions();
              applyFilters();
            }
          }

          await fetchCarServices();
          serviceForm.reset();
          const d = new Date();
          d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
          document.getElementById('serviceDate').value = d.toISOString().split('T')[0];
          if (document.getElementById('serviceAutoAddTx')) document.getElementById('serviceAutoAddTx').checked = true;
          if (document.getElementById('servicePaymentMethod')) document.getElementById('servicePaymentMethod').style.display = 'inline-block';
          if (document.getElementById('serviceEmergencyLabel')) document.getElementById('serviceEmergencyLabel').style.display = 'flex';
          if (document.getElementById('serviceIsEmergency')) document.getElementById('serviceIsEmergency').checked = false;
        } else {
          alert(error.message);
        }
      }
    } catch (err) {
      alert(err.message);
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerText = editServiceId ? 'Update Service' : 'Add Service';
    }
  });
}

function editService(id) {
  const item = carServices.find(x => String(x.id) === String(id));
  if (!item) return;

  editServiceId = id;
  oldServiceBeforeEdit = { ...item };
  document.getElementById('serviceTitle').value = item.title || '';
  document.getElementById('serviceDate').value = item.date || '';
  document.getElementById('serviceOdo').value = item.odometer || '';
  document.getElementById('serviceCost').value = item.cost || '';
  document.getElementById('serviceCategory').value = item.category || 'Service';
  document.getElementById('serviceNotes').value = item.notes || '';

  // If there's a matching transaction, sync the payment method and emergency status in the form if inputs exist
  if (typeof allTransactions !== 'undefined' && Array.isArray(allTransactions)) {
    const itemCostNum = Number(item.cost || 0);
    const itemDateStr = (item.date || '').substring(0, 10);
    const itemTitle = (item.title || '').toLowerCase();
    const matchingTx = allTransactions.find(t => {
      const tDate = (t.date || '').substring(0, 10);
      const tAmt = Number(t.amount || 0);
      const desc = (t.description || '').toLowerCase();
      const isCarSrv = desc.includes('car:') || desc.includes('service') || desc.includes(itemTitle);
      return tDate === itemDateStr && Math.abs(tAmt - itemCostNum) < 0.005 && isCarSrv;
    });

    if (matchingTx) {
      if (document.getElementById('servicePaymentMethod') && matchingTx.payment_method) {
        document.getElementById('servicePaymentMethod').value = matchingTx.payment_method;
      }
      if (document.getElementById('serviceIsEmergency')) {
        document.getElementById('serviceIsEmergency').checked = !!matchingTx.is_emergency;
      }
    }
  }

  document.getElementById('serviceSubmitBtn').innerText = 'Update Service';
  document.getElementById('serviceCancelBtn').style.display = 'inline-block';
}

function cancelEditService() {
  editServiceId = null;
  oldServiceBeforeEdit = null;
  if (serviceForm) serviceForm.reset();
  document.getElementById('serviceSubmitBtn').innerText = 'Add Service';
  document.getElementById('serviceCancelBtn').style.display = 'none';
}

async function deleteService(id) {
  const item = carServices.find(x => String(x.id) === String(id));
  const desc = item ? `${item.title} (${item.cost} BHD)` : 'this service';
  if (!confirm(`Are you sure you want to delete ${desc}?`)) return;

  const { error } = await supabaseClient.from('car_services').delete().eq('id', id);
  if (!error) {
    await fetchCarServices();
  } else {
    alert(error.message);
  }
}


function toggleFuelPaymentMethod() {
  const chk = document.getElementById('fuelAutoAddTx');
  const sel = document.getElementById('fuelPaymentMethod');
  const emerg = document.getElementById('fuelEmergencyLabel');
  if (chk) {
    if (sel) sel.style.display = chk.checked ? 'inline-block' : 'none';
    if (emerg) emerg.style.display = chk.checked ? 'flex' : 'none';
  }
}

function toggleServicePaymentMethod() {
  const chk = document.getElementById('serviceAutoAddTx');
  const sel = document.getElementById('servicePaymentMethod');
  const emerg = document.getElementById('serviceEmergencyLabel');
  if (chk) {
    if (sel) sel.style.display = chk.checked ? 'inline-block' : 'none';
    if (emerg) emerg.style.display = chk.checked ? 'flex' : 'none';
  }
}

// ==========================================
// HOUSEHOLD INVENTORY & STOCK TRACKER
// ==========================================
let inventoryItems = [];
let editInventoryId = null;
let invStatusFilter = 'ALL';
let inventoryFetchError = null;
let lastRenderedInvOrder = [];
const pendingInvSync = {};
let editingStockItemId = null;
let editingStockDraftQty = 0;

async function fetchInventoryItems() {
  try {
    const { data, error } = await supabaseClient
      .from('inventory_items')
      .select('*')
      .order('item_name', { ascending: true });

    if (error) {
      console.warn('Inventory fetch error:', error.message);
      inventoryFetchError = error.message;
      inventoryItems = [];
    } else {
      inventoryFetchError = null;
      inventoryItems = data || [];
    }
    renderInventory();
    if (typeof populateMaintInventoryDropdown === 'function') populateMaintInventoryDropdown();
    if (typeof renderMaintenanceTab === 'function') renderMaintenanceTab();
  } catch (err) {
    console.warn('Inventory fetch exception:', err.message);
    inventoryFetchError = err.message;
  }
}

function setInventoryFilter(status) {
  invStatusFilter = status;
  const allBtn = document.getElementById('invFilterAllBtn');
  const needBtn = document.getElementById('invFilterNeedBuyBtn');

  if (allBtn) {
    if (status === 'ALL') {
      allBtn.style.background = '#38bdf8';
      allBtn.style.color = '#000';
    } else {
      allBtn.style.background = 'rgba(56, 189, 248, 0.15)';
      allBtn.style.color = '#38bdf8';
    }
  }
  if (needBtn) {
    if (status === 'NEED_BUY' || status === 'OUT') {
      needBtn.style.background = '#ef4444';
      needBtn.style.color = '#fff';
    } else {
      needBtn.style.background = 'rgba(239, 68, 68, 0.15)';
      needBtn.style.color = '#fca5a5';
    }
  }
  renderInventory();
}

function renderInventory(preserveOrder = false) {
  const container = document.getElementById('inventoryListContainer');
  if (!container) return;

  // Update summary counters
  let totalCount = inventoryItems.length;
  let outCount = 0;
  let lowCount = 0;
  let inStockCount = 0;

  inventoryItems.forEach(item => {
    const qty = Number(item.quantity) || 0;
    const minStock = item.min_stock !== null && item.min_stock !== undefined ? Number(item.min_stock) : 1;
    if (qty <= 0) {
      outCount++;
    } else if (qty <= minStock) {
      lowCount++;
    } else {
      inStockCount++;
    }
  });

  const needBuyCount = outCount + lowCount;
  if (document.getElementById('invStatTotal')) document.getElementById('invStatTotal').innerText = totalCount;
  if (document.getElementById('invStatNeedBuy')) document.getElementById('invStatNeedBuy').innerText = needBuyCount;
  if (document.getElementById('invStatOut')) document.getElementById('invStatOut').innerText = outCount;
  if (document.getElementById('invStatInStock')) document.getElementById('invStatInStock').innerText = inStockCount;

  if (inventoryFetchError) {
    container.innerHTML = `
      <div style="grid-column: 1 / -1; background: rgba(239, 68, 68, 0.15); border: 1px solid #ef4444; border-radius: 8px; padding: 16px; text-align: center; color: #fca5a5;">
        <strong>Inventory table not set up in Supabase yet.</strong><br>
        <span style="font-size: 0.85rem; color: #cbd5e1;">Please run the <code>inventory_items</code> SQL query in your Supabase SQL Editor, then refresh this page.</span>
      </div>
    `;
    return;
  }

  const catFilter = document.getElementById('invCategoryFilter') ? document.getElementById('invCategoryFilter').value : 'ALL';
  const searchQuery = document.getElementById('invSearchInput') ? document.getElementById('invSearchInput').value.trim().toLowerCase() : '';

  let filtered = [];

  if (preserveOrder && lastRenderedInvOrder.length > 0) {
    // Keep cards in their exact current positions so rapid -1 / +1 clicks never shift items under the cursor
    const itemMap = new Map(inventoryItems.map(it => [String(it.id), it]));
    filtered = lastRenderedInvOrder
      .map(id => itemMap.get(String(id)))
      .filter(Boolean);
  } else {
    filtered = inventoryItems.filter(item => {
      const qty = Number(item.quantity) || 0;
      const minStock = item.min_stock !== null && item.min_stock !== undefined ? Number(item.min_stock) : 1;

      if (invStatusFilter === 'NEED_BUY' && qty > minStock) return false;
      if (invStatusFilter === 'OUT' && qty > 0) return false;
      if (invStatusFilter === 'IN_STOCK' && qty <= minStock) return false;

      if (catFilter !== 'ALL' && (item.category || 'Household') !== catFilter) return false;

      if (searchQuery) {
        const nameMatch = (item.item_name || '').toLowerCase().includes(searchQuery);
        const catMatch = (item.category || '').toLowerCase().includes(searchQuery);
        const noteMatch = (item.notes || '').toLowerCase().includes(searchQuery);
        if (!nameMatch && !catMatch && !noteMatch) return false;
      }

      return true;
    });

    // Sort: Out of stock first -> Low stock second -> In stock third, then alphabetical
    filtered.sort((a, b) => {
      const getPriority = (it) => {
        const q = Number(it.quantity) || 0;
        const m = it.min_stock !== null && it.min_stock !== undefined ? Number(it.min_stock) : 1;
        if (q <= 0) return 0;
        if (q <= m) return 1;
        return 2;
      };
      const pDiff = getPriority(a) - getPriority(b);
      if (pDiff !== 0) return pDiff;
      return (a.item_name || '').localeCompare(b.item_name || '');
    });

    lastRenderedInvOrder = filtered.map(item => String(item.id));
  }

  if (filtered.length === 0) {
    container.innerHTML = `
      <p style="color:#94a3b8; text-align:center; grid-column: 1 / -1; padding: 20px;">
        ${inventoryItems.length === 0 ? 'No inventory items yet. Add your first house item above (e.g. Tissue Box, Dish Soap)!' : 'No matching items found for this filter.'}
      </p>
    `;
    return;
  }

  container.innerHTML = filtered.map(item => {
    const qty = Number(item.quantity) || 0;
    const minStock = item.min_stock !== null && item.min_stock !== undefined ? Number(item.min_stock) : 1;
    const unit = item.unit || 'pcs';
    const cat = item.category || 'Household';

    let borderColor = 'rgba(74, 222, 128, 0.3)';
    let qtyColor = '#4ade80';
    let badgeHtml = `<span style="background: rgba(74, 222, 128, 0.18); color: #4ade80; border: 1px solid rgba(74, 222, 128, 0.5); padding: 2px 8px; border-radius: 12px; font-size: 0.72rem; font-weight: bold;">&#x2705; IN STOCK</span>`;

    if (qty <= 0) {
      borderColor = 'rgba(239, 68, 68, 0.75)';
      qtyColor = '#ef4444';
      badgeHtml = `<span style="background: rgba(239, 68, 68, 0.25); color: #f87171; border: 1px solid #ef4444; padding: 2px 8px; border-radius: 12px; font-size: 0.72rem; font-weight: bold;">&#x274C; OUT OF STOCK</span>`;
    } else if (qty <= minStock) {
      borderColor = 'rgba(250, 204, 21, 0.65)';
      qtyColor = '#facc15';
      badgeHtml = `<span style="background: rgba(250, 204, 21, 0.2); color: #facc15; border: 1px solid #facc15; padding: 2px 8px; border-radius: 12px; font-size: 0.72rem; font-weight: bold;">&#x26A0;&#xFE0F; LOW STOCK</span>`;
    }

    let updatedStr = '';
    if (item.updated_at) {
      const d = new Date(item.updated_at);
      if (!isNaN(d)) {
        updatedStr = `Updated: ${d.getDate()}-${d.toLocaleString('default', { month: 'short' })}`;
      }
    }

    const safeId = String(item.id).replace(/'/g, "\\'");
    const isEditingStock = editingStockItemId !== null && String(editingStockItemId) === String(item.id);

    const stockControlsHtml = isEditingStock ? `
        <!-- Edit Stock Mode (Explicit Save Required) -->
        <div style="background: rgba(56, 189, 248, 0.1); border: 1px solid rgba(56, 189, 248, 0.55); padding: 10px; border-radius: 8px; display: flex; flex-direction: column; gap: 8px;">
          <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px;">
            <button type="button" onclick="stepDraftInventoryStock(-1)" style="width: 44px; height: 38px; border-radius: 8px; border: 1px solid #ef4444; background: rgba(239, 68, 68, 0.25); color: #fca5a5; font-size: 1.05rem; font-weight: bold; cursor: pointer; margin: 0; padding: 0;">-1</button>

            <div style="text-align: center; flex: 1; display: flex; flex-direction: column; align-items: center;">
              <input type="number" id="invDraftQtyInput" min="0" value="${editingStockDraftQty}" oninput="setDraftInventoryStock(this.value)" style="width: 78px; text-align: center; font-size: 1.25rem; font-weight: bold; color: #f8fafc; background: rgba(0, 0, 0, 0.6); border: 1px solid #38bdf8; border-radius: 6px; padding: 4px 6px; margin: 0;">
              <div style="font-size: 0.72rem; color: #bae6fd; margin-top: 2px;">${unit} (was ${qty})</div>
            </div>

            <button type="button" onclick="stepDraftInventoryStock(1)" style="width: 44px; height: 38px; border-radius: 8px; border: 1px solid #4ade80; background: rgba(74, 222, 128, 0.2); color: #86efac; font-size: 1.05rem; font-weight: bold; cursor: pointer; margin: 0; padding: 0;">+1</button>
          </div>
          <div style="display: flex; gap: 6px;">
            <button type="button" onclick="saveEditInventoryStock('${safeId}')" style="flex: 1; background: #16a34a; border: 1px solid #4ade80; color: #fff; border-radius: 6px; padding: 7px 10px; font-size: 0.82rem; font-weight: bold; cursor: pointer; margin: 0;">&#x1F4BE; Save Stock</button>
            <button type="button" onclick="cancelEditInventoryStock()" style="flex: 0.7; background: rgba(255,255,255,0.1); border: 1px solid rgba(255,255,255,0.25); color: #cbd5e1; border-radius: 6px; padding: 7px 10px; font-size: 0.82rem; font-weight: bold; cursor: pointer; margin: 0;">Cancel</button>
          </div>
        </div>
    ` : `
        <!-- Locked Stock Display (Tap Update Stock to edit safely) -->
        <div style="display: flex; align-items: center; justify-content: space-between; gap: 10px; background: rgba(255,255,255,0.04); padding: 10px 12px; border-radius: 8px;">
          <div style="display: flex; align-items: baseline; gap: 6px;">
            <span style="font-size: 1.55rem; font-weight: bold; color: ${qtyColor}; line-height: 1.1;">${qty}</span>
            <span style="font-size: 0.82rem; color: #94a3b8;">${unit}</span>
          </div>
          <button type="button" onclick="startEditInventoryStock('${safeId}')" style="background: rgba(250, 204, 21, 0.16); border: 1px solid rgba(250, 204, 21, 0.55); color: #facc15; border-radius: 7px; padding: 7px 12px; font-size: 0.8rem; font-weight: bold; cursor: pointer; width: auto; margin: 0; white-space: nowrap;">&#x270F;&#xFE0F; Update Stock</button>
        </div>
    `;

    return `
      <div style="background: rgba(0, 0, 0, 0.45); border: 1px solid ${borderColor}; border-radius: 10px; padding: 14px; display: flex; flex-direction: column; justify-content: space-between; gap: 12px;">
        <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 8px;">
          <div>
            <div style="font-size: 1.05rem; font-weight: bold; color: #f8fafc;">${item.item_name}</div>
            <div style="display: flex; align-items: center; gap: 6px; margin-top: 4px; flex-wrap: wrap;">
              <span style="background: rgba(56, 189, 248, 0.15); color: #bae6fd; padding: 2px 7px; border-radius: 10px; font-size: 0.7rem;">${cat}</span>
              ${badgeHtml}
            </div>
            ${item.notes ? `<div style="font-size: 0.78rem; color: #cbd5e1; margin-top: 6px; font-style: italic;">${item.notes}</div>` : ''}
          </div>
          <div style="display: flex; gap: 6px; align-items: center;">
            <button type="button" onclick="openInventoryHistory('${safeId}')" style="background:none; border:none; color:#facc15; cursor:pointer; font-size:0.9rem; padding: 2px 4px;" title="View Stock History">&#x1F4DC;</button>
            <button type="button" onclick="editInventory('${safeId}')" style="background:none; border:none; color:#38bdf8; cursor:pointer; font-weight:bold; font-size:0.9rem; padding: 2px 4px;" title="Edit Item Details">&#x270F;</button>
            <button type="button" onclick="deleteInventory('${safeId}')" style="background:none; border:none; color:#ef4444; cursor:pointer; font-weight:bold; font-size:1.1rem; padding: 2px 4px;" title="Delete">&times;</button>
          </div>
        </div>

        ${stockControlsHtml}

        <div style="display: flex; justify-content: space-between; align-items: center; font-size: 0.75rem; color: #94a3b8;">
          <span>${updatedStr} ${minStock >= 0 ? `&bull; Alert &le; ${minStock}` : ''}</span>
          <button type="button" onclick="restockInventoryItem('${safeId}')" style="background: rgba(56, 189, 248, 0.15); border: 1px solid rgba(56, 189, 248, 0.5); color: #38bdf8; border-radius: 6px; padding: 4px 10px; font-size: 0.76rem; font-weight: bold; cursor: pointer; width: auto; margin: 0;">+ Restock</button>
        </div>
      </div>
    `;
  }).join('');
}

function startEditInventoryStock(id) {
  const item = inventoryItems.find(x => String(x.id) === String(id));
  if (!item) return;
  editingStockItemId = String(id);
  editingStockDraftQty = Number(item.quantity) || 0;
  renderInventory(true);
}

function stepDraftInventoryStock(delta) {
  editingStockDraftQty = Math.max(0, (Number(editingStockDraftQty) || 0) + delta);
  const inputEl = document.getElementById('invDraftQtyInput');
  if (inputEl) inputEl.value = editingStockDraftQty;
}

function setDraftInventoryStock(val) {
  const parsed = parseInt(val, 10);
  editingStockDraftQty = isNaN(parsed) ? 0 : Math.max(0, parsed);
}

function cancelEditInventoryStock() {
  editingStockItemId = null;
  renderInventory(true);
}

async function saveEditInventoryStock(id) {
  const item = inventoryItems.find(x => String(x.id) === String(id));
  if (!item) return;

  const inputEl = document.getElementById('invDraftQtyInput');
  let targetQty = editingStockDraftQty;
  if (inputEl && inputEl.value !== '') {
    const parsed = parseInt(inputEl.value, 10);
    if (!isNaN(parsed)) targetQty = Math.max(0, parsed);
  }

  const currentQty = Number(item.quantity) || 0;
  const delta = targetQty - currentQty;

  editingStockItemId = null;

  if (delta === 0) {
    renderInventory(true);
    return;
  }

  const label = delta < 0 ? `Updated (${delta})` : `Updated (+${delta})`;
  await adjustInventoryStock(id, delta, label, false);
}

async function adjustInventoryStock(id, delta, customLabel = null, skipUndoToast = false) {
  const item = inventoryItems.find(x => String(x.id) === String(id));
  if (!item) return;

  const key = String(id);
  const currentQty = Number(item.quantity) || 0;
  const newQty = Math.max(0, currentQty + delta);
  if (newQty === currentQty) return;

  const nowIso = new Date().toISOString();
  const isQuickTap = (customLabel === null && !skipUndoToast);

  if (isQuickTap) {
    // Batch rapid -1 / +1 taps on the same item without shifting card positions
    if (!pendingInvSync[key]) {
      pendingInvSync[key] = { startQty: currentQty, timer: null };
    }
    item.quantity = newQty;
    item.updated_at = nowIso;
    renderInventory(true);

    clearTimeout(pendingInvSync[key].timer);
    pendingInvSync[key].timer = setTimeout(async () => {
      const pending = pendingInvSync[key];
      delete pendingInvSync[key];
      if (!pending) return;

      const startQty = pending.startQty;
      const finalQty = Number(item.quantity) || 0;
      const totalDelta = finalQty - startQty;
      if (totalDelta === 0) return;

      const syncIso = new Date().toISOString();
      item.updated_at = syncIso;

      const { error } = await supabaseClient
        .from('inventory_items')
        .update({ quantity: finalQty, updated_at: syncIso })
        .eq('id', id);

      if (error) {
        alert('Failed to update stock: ' + error.message);
        await fetchInventoryItems();
      } else {
        const label = totalDelta < 0 ? `Used (${totalDelta})` : `Added (+${totalDelta})`;
        await logInventoryHistory(item, startQty, finalQty, label);
        showInventoryUndoToast(item.id, item.item_name, startQty, finalQty, item.unit || 'pcs');
        if (typeof populateMaintInventoryDropdown === 'function') populateMaintInventoryDropdown();
        if (typeof renderMaintenanceTab === 'function') renderMaintenanceTab();
      }
    }, 400);
    return;
  }

  // Immediate sync for Restock, Undo, Restore, etc.
  if (pendingInvSync[key]) {
    clearTimeout(pendingInvSync[key].timer);
    delete pendingInvSync[key];
  }

  item.quantity = newQty;
  item.updated_at = nowIso;
  renderInventory(true);
  if (typeof populateMaintInventoryDropdown === 'function') populateMaintInventoryDropdown();
  if (typeof renderMaintenanceTab === 'function') renderMaintenanceTab();

  const { error } = await supabaseClient
    .from('inventory_items')
    .update({ quantity: newQty, updated_at: nowIso })
    .eq('id', id);

  if (error) {
    alert('Failed to update stock: ' + error.message);
    await fetchInventoryItems();
  } else {
    const label = customLabel || (delta < 0 ? `Used (${delta})` : `Added (+${delta})`);
    await logInventoryHistory(item, currentQty, newQty, label);
    if (!skipUndoToast) {
      showInventoryUndoToast(item.id, item.item_name, currentQty, newQty, item.unit || 'pcs');
    }
  }
}

async function restockInventoryItem(id) {
  const item = inventoryItems.find(x => String(x.id) === String(id));
  if (!item) return;

  const unit = item.unit || 'pcs';
  const input = prompt(`How many ${unit} of "${item.item_name}" did you buy?`, '1');
  if (input === null) return;

  const addQty = parseInt(input, 10);
  if (isNaN(addQty) || addQty <= 0) {
    alert('Please enter a valid number greater than 0.');
    return;
  }

  await adjustInventoryStock(id, addQty, `Restocked (+${addQty})`);
}

const inventoryForm = document.getElementById('inventoryForm');
if (inventoryForm) {
  inventoryForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const nameVal = document.getElementById('invName').value.trim();
    const catVal = document.getElementById('invCategory').value;
    const qtyVal = parseInt(document.getElementById('invQty').value, 10);
    const unitVal = document.getElementById('invUnit').value.trim() || 'pcs';
    const minStockVal = parseInt(document.getElementById('invMinStock').value, 10);
    const notesVal = document.getElementById('invNotes').value.trim();
    const submitBtn = document.getElementById('invSubmitBtn');

    if (!nameVal || isNaN(qtyVal) || qtyVal < 0) return;

    submitBtn.disabled = true;
    submitBtn.innerText = 'Saving...';

    const nowIso = new Date().toISOString();

    try {
      if (editInventoryId) {
        const existingItem = inventoryItems.find(x => String(x.id) === String(editInventoryId));
        const prevQty = existingItem ? (Number(existingItem.quantity) || 0) : qtyVal;

        const { error } = await supabaseClient
          .from('inventory_items')
          .update({
            item_name: nameVal,
            category: catVal,
            quantity: qtyVal,
            unit: unitVal,
            min_stock: isNaN(minStockVal) ? 1 : minStockVal,
            notes: notesVal,
            updated_at: nowIso
          })
          .eq('id', editInventoryId);

        if (!error) {
          if (existingItem && prevQty !== qtyVal) {
            await logInventoryHistory({ id: editInventoryId, item_name: nameVal, unit: unitVal }, prevQty, qtyVal, 'Edited manually');
          }
          await fetchInventoryItems();
          cancelEditInventory();
        } else {
          alert('Error updating item: ' + error.message);
        }
      } else {
        const newId = Math.floor(Math.random() * 2100000000).toString();
        const { error } = await supabaseClient
          .from('inventory_items')
          .insert([{
            id: newId,
            item_name: nameVal,
            category: catVal,
            quantity: qtyVal,
            unit: unitVal,
            min_stock: isNaN(minStockVal) ? 1 : minStockVal,
            notes: notesVal,
            updated_at: nowIso
          }]);

        if (!error) {
          await fetchInventoryItems();
          inventoryForm.reset();
          if (document.getElementById('invUnit')) document.getElementById('invUnit').value = 'pcs';
          if (document.getElementById('invMinStock')) document.getElementById('invMinStock').value = '1';
        } else {
          alert('Error adding item: ' + error.message);
        }
      }
    } catch (err) {
      alert(err.message);
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerText = editInventoryId ? 'Update Item' : '+ Add Item';
    }
  });
}

function editInventory(id) {
  const item = inventoryItems.find(x => String(x.id) === String(id));
  if (!item) return;

  editInventoryId = id;
  document.getElementById('invName').value = item.item_name || '';
  document.getElementById('invCategory').value = item.category || 'Household';
  document.getElementById('invQty').value = item.quantity !== undefined ? item.quantity : 0;
  document.getElementById('invUnit').value = item.unit || 'pcs';
  document.getElementById('invMinStock').value = item.min_stock !== undefined && item.min_stock !== null ? item.min_stock : 1;
  document.getElementById('invNotes').value = item.notes || '';

  document.getElementById('invSubmitBtn').innerText = 'Update Item';
  document.getElementById('invCancelBtn').style.display = 'inline-block';
  document.getElementById('invName').focus();
}

function cancelEditInventory() {
  editInventoryId = null;
  if (inventoryForm) inventoryForm.reset();
  if (document.getElementById('invUnit')) document.getElementById('invUnit').value = 'pcs';
  if (document.getElementById('invMinStock')) document.getElementById('invMinStock').value = '1';
  document.getElementById('invSubmitBtn').innerText = '+ Add Item';
  document.getElementById('invCancelBtn').style.display = 'none';
}

async function deleteInventory(id) {
  const item = inventoryItems.find(x => String(x.id) === String(id));
  const name = item ? item.item_name : 'this item';
  if (!confirm(`Are you sure you want to delete "${name}" from inventory?`)) return;

  const { error } = await supabaseClient.from('inventory_items').delete().eq('id', id);
  if (!error) {
    await fetchInventoryItems();
  } else {
    alert(error.message);
  }
}

// ==========================================
// INVENTORY HISTORY & ONE-TAP UNDO / RESTORE
// ==========================================
let inventoryHistory = [];
let lastInventoryUndo = null;
let invUndoToastTimer = null;

function getLocalInventoryHistory() {
  try {
    return JSON.parse(localStorage.getItem('inventory_history_local') || '[]');
  } catch (e) {
    return [];
  }
}

function saveLocalInventoryHistory(list) {
  try {
    // Keep most recent 200 entries locally
    localStorage.setItem('inventory_history_local', JSON.stringify(list.slice(0, 200)));
  } catch (e) {}
}

async function fetchInventoryHistory() {
  try {
    const { data, error } = await supabaseClient
      .from('inventory_history')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(200);

    if (!error && data) {
      inventoryHistory = data;
      saveLocalInventoryHistory(data);
    } else {
      inventoryHistory = getLocalInventoryHistory();
    }
  } catch (e) {
    inventoryHistory = getLocalInventoryHistory();
  }
}

async function logInventoryHistory(item, oldQty, newQty, actionLabel) {
  if (!item) return;
  const record = {
    id: Math.floor(Math.random() * 2100000000).toString(),
    item_id: String(item.id),
    item_name: item.item_name || 'Item',
    old_qty: Number(oldQty) || 0,
    new_qty: Number(newQty) || 0,
    delta: (Number(newQty) || 0) - (Number(oldQty) || 0),
    action: actionLabel || 'Updated',
    created_at: new Date().toISOString()
  };

  inventoryHistory.unshift(record);
  saveLocalInventoryHistory(inventoryHistory);

  try {
    const { error } = await supabaseClient.from('inventory_history').insert([record]);
    if (error) {
      console.warn('Could not save inventory_history to Supabase (stored locally):', error.message);
    }
  } catch (e) {
    console.warn('inventory_history insert exception:', e);
  }
}

function showInventoryUndoToast(itemId, itemName, oldQty, newQty, unit) {
  lastInventoryUndo = { itemId, itemName, oldQty, newQty, unit };
  const toast = document.getElementById('invUndoToast');
  const textEl = document.getElementById('invUndoToastText');
  if (!toast || !textEl) return;

  textEl.innerHTML = `<strong>${itemName}</strong>: ${oldQty} &rarr; <strong>${newQty} ${unit}</strong>`;
  toast.style.display = 'flex';

  if (invUndoToastTimer) clearTimeout(invUndoToastTimer);
  invUndoToastTimer = setTimeout(() => {
    hideInventoryUndoToast();
  }, 6000);
}

function hideInventoryUndoToast() {
  const toast = document.getElementById('invUndoToast');
  if (toast) toast.style.display = 'none';
  if (invUndoToastTimer) {
    clearTimeout(invUndoToastTimer);
    invUndoToastTimer = null;
  }
}

async function undoLastInventoryChange() {
  if (!lastInventoryUndo) return;
  const { itemId, itemName, oldQty } = lastInventoryUndo;
  lastInventoryUndo = null;
  hideInventoryUndoToast();

  const item = inventoryItems.find(x => String(x.id) === String(itemId));
  if (!item) return;

  const currentQty = Number(item.quantity) || 0;
  const delta = oldQty - currentQty;
  if (delta === 0) return;

  await adjustInventoryStock(itemId, delta, `Undone (${itemName})`, true);
}

function openInventoryHistory(filterItemId = null) {
  const modal = document.getElementById('inventoryHistoryModal');
  const titleEl = document.getElementById('invHistoryTitle');
  const subtitleEl = document.getElementById('invHistorySubtitle');
  const bodyEl = document.getElementById('invHistoryBody');
  if (!modal || !bodyEl) return;

  let records = inventoryHistory && inventoryHistory.length > 0 ? inventoryHistory : getLocalInventoryHistory();

  if (filterItemId) {
    const item = inventoryItems.find(x => String(x.id) === String(filterItemId));
    const itemName = item ? item.item_name : 'Item';
    titleEl.innerHTML = `&#x1F4DC; Stock History: ${itemName}`;
    subtitleEl.innerText = 'Tap Restore on any past entry to revert to that stock count';
    records = records.filter(r => String(r.item_id) === String(filterItemId));
  } else {
    titleEl.innerHTML = `&#x1F4DC; Inventory Stock History`;
    subtitleEl.innerText = 'All recent stock changes — tap Restore to revert accidental clicks';
  }

  if (records.length === 0) {
    bodyEl.innerHTML = `<p style="color:#94a3b8; text-align:center; padding: 20px;">No stock changes recorded yet. Every -1, +1, Restock, or Replace will appear here.</p>`;
  } else {
    bodyEl.innerHTML = records.map(r => {
      const d = r.created_at ? new Date(r.created_at) : null;
      const dateStr = d && !isNaN(d)
        ? `${d.getDate()}-${d.toLocaleString('default', { month: 'short' })}-${d.getFullYear()}, ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
        : '';
      const deltaNum = Number(r.delta) || 0;
      const deltaColor = deltaNum < 0 ? '#f87171' : '#4ade80';
      const deltaText = deltaNum > 0 ? `+${deltaNum}` : `${deltaNum}`;
      const safeItemId = String(r.item_id).replace(/'/g, "\\'");
      const safeItemName = (r.item_name || 'Item').replace(/'/g, "\\'");

      return `
        <div style="background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.1); border-radius: 8px; padding: 10px 12px; margin-bottom: 8px; display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap;">
          <div style="flex: 1; min-width: 170px;">
            <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
              <strong style="color: #f8fafc; font-size: 0.95rem;">${r.item_name}</strong>
              <span style="color: ${deltaColor}; font-weight: bold; font-size: 0.85rem;">${r.old_qty} &rarr; ${r.new_qty} (${deltaText})</span>
            </div>
            <div style="font-size: 0.76rem; color: #94a3b8; margin-top: 3px;">
              <span>${r.action || 'Updated'}</span> &bull; <span>${dateStr}</span>
            </div>
          </div>
          <button type="button" onclick="restoreInventoryStock('${safeItemId}', ${Number(r.old_qty)}, '${safeItemName}')" style="background: rgba(250, 204, 21, 0.15); border: 1px solid rgba(250, 204, 21, 0.5); color: #facc15; border-radius: 6px; padding: 5px 10px; font-size: 0.76rem; font-weight: bold; cursor: pointer; width: auto; margin: 0; white-space: nowrap;" title="Restore stock back to ${r.old_qty}">&#x21A9;&#xFE0F; Restore to ${r.old_qty}</button>
        </div>
      `;
    }).join('');
  }

  modal.style.display = 'flex';
}

function closeInventoryHistoryModal() {
  const modal = document.getElementById('inventoryHistoryModal');
  if (modal) modal.style.display = 'none';
}

async function restoreInventoryStock(itemId, targetQty, itemName) {
  const item = inventoryItems.find(x => String(x.id) === String(itemId));
  if (!item) {
    alert(`"${itemName}" no longer exists in Inventory.`);
    return;
  }

  const currentQty = Number(item.quantity) || 0;
  if (currentQty === targetQty) {
    alert(`"${item.item_name}" is already at ${targetQty} ${item.unit || 'pcs'}.`);
    return;
  }

  if (!confirm(`Restore "${item.item_name}" from ${currentQty} back to ${targetQty} ${item.unit || 'pcs'}?`)) return;

  const delta = targetQty - currentQty;
  await adjustInventoryStock(itemId, delta, `Restored to ${targetQty}`, true);
  openInventoryHistory();
}

// ==========================================
// SAUDI RIYALS (SAR) CASH WALLET MODULE
// ==========================================
let sarTransactions = [];
let sarFormMode = 'EXPENSE'; // 'EXPENSE' or 'EXCHANGE'
let sarFilterMode = 'ALL';   // 'ALL', 'EXCHANGE', 'EXPENSE'
let editSarTxId = null;
let sarFetchError = null;
let sarBhdManuallyEdited = false;

const SAR_TO_BHD_RATE = 10; // Fixed 10 SAR = 1.000 BHD

const sarDateInput = document.getElementById('sarDate');
if (sarDateInput) sarDateInput.value = new Date().toISOString().split('T')[0];

async function fetchSarTransactions() {
  try {
    const { data, error } = await supabaseClient
      .from('sar_transactions')
      .select('*')
      .order('date', { ascending: false })
      .order('created_at', { ascending: false });

    if (error) {
      console.warn('SAR transactions fetch error:', error.message);
      sarFetchError = error.message;
      sarTransactions = [];
    } else {
      sarFetchError = null;
      sarTransactions = data || [];
    }
    renderSarCashTab();
  } catch (err) {
    console.warn('SAR transactions fetch exception:', err.message);
    sarFetchError = err.message;
  }
}

function setSarFormMode(mode) {
  sarFormMode = mode;
  const expBtn = document.getElementById('sarModeExpenseBtn');
  const exchBtn = document.getElementById('sarModeExchangeBtn');
  const exchFields = document.getElementById('sarExchangeFields');
  const amtLabel = document.getElementById('sarAmountLabel');
  const descEl = document.getElementById('sarDesc');
  const submitBtn = document.getElementById('sarSubmitBtn');

  if (mode === 'EXCHANGE') {
    if (expBtn) {
      expBtn.style.background = 'rgba(0, 0, 0, 0.35)';
      expBtn.style.color = '#fca5a5';
      expBtn.style.borderColor = 'rgba(239, 68, 68, 0.45)';
    }
    if (exchBtn) {
      exchBtn.style.background = 'rgba(16, 185, 129, 0.3)';
      exchBtn.style.color = '#fff';
      exchBtn.style.borderColor = '#34d399';
    }
    if (exchFields) exchFields.style.display = 'flex';
    if (amtLabel) {
      amtLabel.innerText = 'SAR Cash Received';
      amtLabel.style.color = '#34d399';
    }
    if (descEl && !editSarTxId && !descEl.value.trim()) {
      descEl.placeholder = 'e.g. Currency Exchange (BHD to SAR)';
    }
    if (submitBtn) {
      submitBtn.innerHTML = editSarTxId ? '&#x1F4BE; Update Exchange' : '&#x1F4B1; Add SAR Cash';
      submitBtn.style.background = '#059669';
    }
  } else {
    if (expBtn) {
      expBtn.style.background = 'rgba(239, 68, 68, 0.25)';
      expBtn.style.color = '#fff';
      expBtn.style.borderColor = '#f87171';
    }
    if (exchBtn) {
      exchBtn.style.background = 'rgba(0, 0, 0, 0.35)';
      exchBtn.style.color = '#6ee7b7';
      exchBtn.style.borderColor = 'rgba(52, 211, 153, 0.45)';
    }
    if (exchFields) exchFields.style.display = 'none';
    if (amtLabel) {
      amtLabel.innerText = 'Amount Spent (SAR)';
      amtLabel.style.color = '#f87171';
    }
    if (descEl && !editSarTxId && !descEl.value.trim()) {
      descEl.placeholder = 'e.g. Al Baik, Khobar Mall, Coffee';
    }
    if (submitBtn) {
      submitBtn.innerHTML = editSarTxId ? '&#x1F4BE; Update SAR Expense' : '&#x1F4B8; Log SAR Expense';
      submitBtn.style.background = '#dc2626';
    }
  }
}

function autoEstimateSarBhd() {
  const labelEl = document.getElementById('sarDeductLabel');
  if (!labelEl) return;
  const sarVal = parseFloat(document.getElementById('sarAmount')?.value);
  if (!isNaN(sarVal) && sarVal > 0) {
    const bhdVal = (sarVal / SAR_TO_BHD_RATE).toFixed(3);
    labelEl.innerText = `Also deduct BHD ${bhdVal} from BBK Emergency (BenefitPay)`;
  } else {
    labelEl.innerText = 'Also deduct BHD from BBK Emergency (BenefitPay) — 10 SAR = 1 BHD';
  }
}

function setSarFilter(mode) {
  sarFilterMode = mode;
  const allBtn = document.getElementById('sarFilterAllBtn');
  const exchBtn = document.getElementById('sarFilterExchangeBtn');
  const expBtn = document.getElementById('sarFilterExpenseBtn');

  if (allBtn) {
    allBtn.style.background = mode === 'ALL' ? '#34d399' : 'rgba(52, 211, 153, 0.15)';
    allBtn.style.color = mode === 'ALL' ? '#000' : '#a7f3d0';
  }
  if (exchBtn) {
    exchBtn.style.background = mode === 'EXCHANGE' ? '#38bdf8' : 'rgba(56, 189, 248, 0.15)';
    exchBtn.style.color = mode === 'EXCHANGE' ? '#000' : '#bae6fd';
  }
  if (expBtn) {
    expBtn.style.background = mode === 'EXPENSE' ? '#ef4444' : 'rgba(239, 68, 68, 0.15)';
    expBtn.style.color = mode === 'EXPENSE' ? '#fff' : '#fca5a5';
  }
  renderSarCashTab();
}

function renderSarCashTab() {
  let totalAdded = 0;
  let totalSpent = 0;

  sarTransactions.forEach(tx => {
    const amt = Number(tx.amount_sar) || 0;
    if (tx.type === 'EXCHANGE') totalAdded += amt;
    else totalSpent += amt;
  });

  const balanceSar = totalAdded - totalSpent;
  const approxBhd = balanceSar / 10;

  // Update Dashboard KPI Card
  const kpiSarEl = document.getElementById('kpiSarCashOnHand');
  const kpiSarBhdEl = document.getElementById('kpiSarCashBhdApprox');
  if (kpiSarEl) kpiSarEl.innerText = `SAR ${balanceSar.toFixed(2)}`;
  if (kpiSarBhdEl) kpiSarBhdEl.innerHTML = `&approx; BHD ${approxBhd.toFixed(3)}`;

  // Update SAR Tab Summary Cards
  if (document.getElementById('sarBalanceVal')) document.getElementById('sarBalanceVal').innerText = `SAR ${balanceSar.toFixed(2)}`;
  if (document.getElementById('sarBalanceBhdVal')) document.getElementById('sarBalanceBhdVal').innerHTML = `&approx; BHD ${approxBhd.toFixed(3)}`;
  if (document.getElementById('sarTotalAddedVal')) document.getElementById('sarTotalAddedVal').innerText = `SAR ${totalAdded.toFixed(2)}`;
  if (document.getElementById('sarTotalSpentVal')) document.getElementById('sarTotalSpentVal').innerText = `SAR ${totalSpent.toFixed(2)}`;

  const container = document.getElementById('sarTxListContainer');
  if (!container) return;

  if (sarFetchError) {
    container.innerHTML = `
      <div style="background: rgba(239, 68, 68, 0.15); border: 1px solid #ef4444; border-radius: 8px; padding: 16px; text-align: center; color: #fca5a5;">
        <strong>SAR Cash table not set up in Supabase yet.</strong><br>
        <span style="font-size: 0.85rem; color: #cbd5e1;">Please run the <code>sar_transactions</code> SQL query in your Supabase SQL Editor, then refresh this page.</span>
      </div>
    `;
    return;
  }

  const searchQuery = document.getElementById('sarSearchInput') ? document.getElementById('sarSearchInput').value.trim().toLowerCase() : '';

  const filtered = sarTransactions.filter(tx => {
    if (sarFilterMode !== 'ALL' && tx.type !== sarFilterMode) return false;
    if (searchQuery) {
      const descMatch = (tx.description || '').toLowerCase().includes(searchQuery);
      const noteMatch = (tx.notes || '').toLowerCase().includes(searchQuery);
      const dateMatch = (tx.date || '').includes(searchQuery);
      if (!descMatch && !noteMatch && !dateMatch) return false;
    }
    return true;
  });

  if (filtered.length === 0) {
    container.innerHTML = `
      <p style="color:#94a3b8; text-align:center; padding: 20px;">
        ${sarTransactions.length === 0 ? 'No SAR transactions yet. Tap "Exchange / Add SAR" to add your Saudi Riyals cash!' : 'No matching SAR transactions found.'}
      </p>
    `;
    return;
  }

  container.innerHTML = filtered.map(tx => {
    const isExchange = tx.type === 'EXCHANGE';
    const amt = Number(tx.amount_sar) || 0;
    const bhdPaid = tx.bhd_paid !== null && tx.bhd_paid !== undefined ? Number(tx.bhd_paid) : 0;
    const safeId = String(tx.id).replace(/'/g, "\\'");

    const d = tx.date ? new Date(tx.date + 'T00:00:00') : null;
    const dateStr = d && !isNaN(d)
      ? `${d.getDate()}-${d.toLocaleString('default', { month: 'short' })}-${d.getFullYear()}`
      : (tx.date || '');

    const borderColor = isExchange ? 'rgba(52, 211, 153, 0.45)' : 'rgba(248, 113, 113, 0.35)';
    const amtColor = isExchange ? '#34d399' : '#f87171';
    const sign = isExchange ? '+' : '-';
    const typeBadge = isExchange
      ? `<span style="background: rgba(16, 185, 129, 0.2); color: #6ee7b7; border: 1px solid rgba(52, 211, 153, 0.45); padding: 2px 7px; border-radius: 10px; font-size: 0.7rem; font-weight: bold;">&#x1F4B1; ADDED / EXCHANGE</span>`
      : `<span style="background: rgba(239, 68, 68, 0.18); color: #fca5a5; border: 1px solid rgba(248, 113, 113, 0.4); padding: 2px 7px; border-radius: 10px; font-size: 0.7rem; font-weight: bold;">&#x1F4B8; SAR CASH</span>`;

    const bhdBadge = (isExchange && bhdPaid > 0)
      ? `<span style="background: rgba(250, 204, 21, 0.15); color: #facc15; border: 1px solid rgba(250, 204, 21, 0.4); padding: 2px 7px; border-radius: 10px; font-size: 0.7rem;">Paid BHD ${bhdPaid.toFixed(3)}${tx.linked_tx_id ? ' &bull; BBK Emergency' : ''}</span>`
      : '';

    return `
      <div style="background: rgba(0, 0, 0, 0.45); border: 1px solid ${borderColor}; border-radius: 10px; padding: 12px 14px; display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap;">
        <div style="flex: 1; min-width: 180px;">
          <div style="font-size: 1rem; font-weight: bold; color: #f8fafc;">${tx.description}</div>
          <div style="display: flex; align-items: center; gap: 6px; margin-top: 4px; flex-wrap: wrap;">
            <span style="font-size: 0.76rem; color: #94a3b8;">${dateStr}</span>
            ${typeBadge}
            ${bhdBadge}
          </div>
          ${tx.notes ? `<div style="font-size: 0.78rem; color: #cbd5e1; margin-top: 5px; font-style: italic;">${tx.notes}</div>` : ''}
        </div>
        <div style="display: flex; align-items: center; gap: 10px;">
          <div style="text-align: right;">
            <div style="font-size: 1.15rem; font-weight: bold; color: ${amtColor};">${sign}SAR ${amt.toFixed(2)}</div>
            <div style="font-size: 0.72rem; color: #94a3b8;">&approx; BHD ${(amt / 10).toFixed(3)}</div>
          </div>
          <div style="display: flex; gap: 4px;">
            <button type="button" onclick="editSarTx('${safeId}')" style="background:none; border:none; color:#38bdf8; cursor:pointer; font-weight:bold; font-size:0.9rem; padding: 4px;" title="Edit">&#x270F;</button>
            <button type="button" onclick="deleteSarTx('${safeId}')" style="background:none; border:none; color:#ef4444; cursor:pointer; font-weight:bold; font-size:1.1rem; padding: 4px;" title="Delete">&times;</button>
          </div>
        </div>
      </div>
    `;
  }).join('');
}

const sarCashForm = document.getElementById('sarCashForm');
if (sarCashForm) {
  sarCashForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const dateVal = document.getElementById('sarDate').value;
    const descVal = document.getElementById('sarDesc').value.trim();
    const amtSarVal = parseFloat(document.getElementById('sarAmount').value);
    const notesVal = document.getElementById('sarNotes').value.trim();
    const deductBBKEmerg = sarFormMode === 'EXCHANGE' && document.getElementById('sarDeductBBKEmergency')?.checked;
    const bhdPaidVal = (sarFormMode === 'EXCHANGE' && deductBBKEmerg && !isNaN(amtSarVal) && amtSarVal > 0)
      ? Number((amtSarVal / SAR_TO_BHD_RATE).toFixed(3))
      : null;
    const submitBtn = document.getElementById('sarSubmitBtn');

    if (!dateVal || !descVal || isNaN(amtSarVal) || amtSarVal <= 0) return;

    submitBtn.disabled = true;
    submitBtn.innerText = 'Saving...';

    try {
      if (editSarTxId) {
        const existing = sarTransactions.find(x => String(x.id) === String(editSarTxId));
        let linkedTxId = existing ? existing.linked_tx_id : null;

        // If this exchange has a linked BHD transaction in transactions, keep it synced
        if (linkedTxId && sarFormMode === 'EXCHANGE' && bhdPaidVal > 0) {
          const bhdDesc = `SAR Exchange: ${descVal} (${amtSarVal.toFixed(2)} SAR)`;
          await supabaseClient
            .from('transactions')
            .update({
              date: dateVal,
              description: bhdDesc,
              amount: bhdPaidVal,
              year_month: dateVal.substring(0, 7)
            })
            .eq('id', linkedTxId);
          await fetchTransactions();
          syncAndApplyFilters(monthPicker ? monthPicker.value : currentYearMonth);
        }

        const { error } = await supabaseClient
          .from('sar_transactions')
          .update({
            date: dateVal,
            type: sarFormMode,
            description: descVal,
            amount_sar: amtSarVal,
            bhd_paid: bhdPaidVal,
            notes: notesVal
          })
          .eq('id', editSarTxId);

        if (error) {
          alert('Error updating SAR transaction: ' + error.message);
        } else {
          await fetchSarTransactions();
          cancelEditSarTx();
        }
      } else {
        let linkedTxId = null;

        // Optional: Also log BHD BenefitPay + Emergency expense so BBK Emergency deducts automatically
        if (sarFormMode === 'EXCHANGE' && deductBBKEmerg && bhdPaidVal > 0) {
          const { data: { user } } = await supabaseClient.auth.getUser();
          const year_month = dateVal.substring(0, 7);
          const bhdDesc = `SAR Exchange: ${descVal} (${amtSarVal.toFixed(2)} SAR)`;

          const { data: txData, error: txErr } = await supabaseClient
            .from('transactions')
            .insert([{
              date: dateVal,
              description: bhdDesc,
              amount: bhdPaidVal,
              payment_method: 'BenefitPay',
              is_emergency: true,
              is_grocery: false,
              is_paid: true,
              year_month: year_month,
              user_id: user.id
            }])
            .select();

          if (txErr) {
            alert('Error deducting BHD from BBK Emergency: ' + txErr.message);
            return;
          }

          if (txData && txData.length > 0) {
            linkedTxId = String(txData[0].id);
            await logTransactionHistory('CREATED', txData[0], `SAR Exchange (${amtSarVal.toFixed(2)} SAR) — BenefitPay Emergency (${bhdPaidVal.toFixed(3)} BHD)`);
          }

          await fetchTransactions();
          syncAndApplyFilters(monthPicker ? monthPicker.value : currentYearMonth);
          await renderBBKTab();
        }

        const newId = Math.floor(Math.random() * 2100000000).toString();
        const { error } = await supabaseClient
          .from('sar_transactions')
          .insert([{
            id: newId,
            date: dateVal,
            type: sarFormMode,
            description: descVal,
            amount_sar: amtSarVal,
            bhd_paid: bhdPaidVal,
            linked_tx_id: linkedTxId,
            notes: notesVal
          }]);

        if (error) {
          alert('Error saving SAR transaction: ' + error.message);
        } else {
          await fetchSarTransactions();
          sarCashForm.reset();
          if (document.getElementById('sarDate')) document.getElementById('sarDate').value = new Date().toISOString().split('T')[0];
          if (document.getElementById('sarDeductBBKEmergency')) document.getElementById('sarDeductBBKEmergency').checked = true;
          autoEstimateSarBhd();
          setSarFormMode(sarFormMode);
        }
      }
    } catch (err) {
      alert(err.message);
    } finally {
      submitBtn.disabled = false;
      setSarFormMode(sarFormMode);
    }
  });
}

function editSarTx(id) {
  const tx = sarTransactions.find(x => String(x.id) === String(id));
  if (!tx) return;

  editSarTxId = id;
  setSarFormMode(tx.type === 'EXCHANGE' ? 'EXCHANGE' : 'EXPENSE');

  document.getElementById('sarDate').value = tx.date || new Date().toISOString().split('T')[0];
  document.getElementById('sarDesc').value = tx.description || '';
  document.getElementById('sarAmount').value = tx.amount_sar !== undefined ? tx.amount_sar : '';
  document.getElementById('sarNotes').value = tx.notes || '';
  if (document.getElementById('sarDeductBBKEmergency')) {
    document.getElementById('sarDeductBBKEmergency').checked = !!tx.linked_tx_id;
    document.getElementById('sarDeductBBKEmergency').disabled = true;
  }
  autoEstimateSarBhd();
  if (document.getElementById('sarCancelBtn')) document.getElementById('sarCancelBtn').style.display = 'inline-block';
  setSarFormMode(sarFormMode);
  document.getElementById('sarDesc').focus();
}

function cancelEditSarTx() {
  editSarTxId = null;
  if (sarCashForm) sarCashForm.reset();
  if (document.getElementById('sarDate')) document.getElementById('sarDate').value = new Date().toISOString().split('T')[0];
  if (document.getElementById('sarDeductBBKEmergency')) {
    document.getElementById('sarDeductBBKEmergency').disabled = false;
    document.getElementById('sarDeductBBKEmergency').checked = true;
  }
  autoEstimateSarBhd();
  if (document.getElementById('sarCancelBtn')) document.getElementById('sarCancelBtn').style.display = 'none';
  setSarFormMode(sarFormMode);
}

async function deleteSarTx(id) {
  const tx = sarTransactions.find(x => String(x.id) === String(id));
  const label = tx ? `${tx.description} (SAR ${Number(tx.amount_sar).toFixed(2)})` : 'this SAR entry';
  if (!confirm(`Delete "${label}"?`)) return;

  const { error } = await supabaseClient.from('sar_transactions').delete().eq('id', id);
  if (error) {
    alert(error.message);
    return;
  }

  if (tx && tx.linked_tx_id) {
    if (confirm('This SAR Exchange also deducted BHD from your BBK Emergency (BenefitPay). Do you want to delete that BHD deduction too?')) {
      await supabaseClient.from('transactions').delete().eq('id', tx.linked_tx_id);
      await fetchTransactions();
      syncAndApplyFilters(monthPicker ? monthPicker.value : currentYearMonth);
      await renderBBKTab();
    }
  }

  await fetchSarTransactions();
}

// ==========================================
// BLOOD PRESSURE MONITOR MODULE
// ==========================================
let bpLogs = [];
let bpFilterMode = 'ALL'; // 'ALL', '7D', '30D', 'HIGH'
let editBpId = null;
let bpFetchError = null;
let bpTimerInterval = null;

function toggleBpAvgMode() {
  const toggle = document.getElementById('bpAvgModeToggle');
  const isAvg = !!(toggle && toggle.checked);
  const row2 = document.getElementById('bpSecondReadingRow');
  const timerBtn = document.getElementById('bpTimerBtn');
  const sys1Label = document.getElementById('bpSysLabel');
  const dia1Label = document.getElementById('bpDiaLabel');
  const pulse1Label = document.getElementById('bpPulseLabel');
  const sys2El = document.getElementById('bpSystolic2');
  const dia2El = document.getElementById('bpDiastolic2');
  const submitBtn = document.getElementById('bpSubmitBtn');

  try { localStorage.setItem('bpAvgModeEnabled', isAvg ? '1' : '0'); } catch (e) {}

  if (row2) row2.style.display = isAvg ? 'flex' : 'none';
  if (timerBtn) timerBtn.style.display = isAvg ? 'inline-block' : 'none';
  if (sys1Label) sys1Label.innerText = isAvg ? '1st Systolic' : 'Systolic (Top)';
  if (dia1Label) dia1Label.innerText = isAvg ? '1st Diastolic' : 'Diastolic (Bottom)';
  if (pulse1Label) pulse1Label.innerText = isAvg ? '1st Pulse' : 'Pulse (bpm)';
  if (sys2El) sys2El.required = isAvg;
  if (dia2El) dia2El.required = isAvg;
  if (submitBtn && !editBpId) {
    submitBtn.innerText = isAvg ? '+ Log Average BP' : '+ Log BP';
  }
  updateBpAvgPreview();
}

function updateBpAvgPreview() {
  const box = document.getElementById('bpAvgPreviewBox');
  const toggle = document.getElementById('bpAvgModeToggle');
  if (!box || !toggle || !toggle.checked) return;

  const s1 = parseInt(document.getElementById('bpSystolic')?.value, 10);
  const d1 = parseInt(document.getElementById('bpDiastolic')?.value, 10);
  const p1 = parseInt(document.getElementById('bpPulse')?.value, 10);
  const s2 = parseInt(document.getElementById('bpSystolic2')?.value, 10);
  const d2 = parseInt(document.getElementById('bpDiastolic2')?.value, 10);
  const p2 = parseInt(document.getElementById('bpPulse2')?.value, 10);

  if (isNaN(s1) || isNaN(d1) || isNaN(s2) || isNaN(d2)) {
    box.innerHTML = 'Enter Reading 1 and Reading 2 (1 min apart) to see your average';
    return;
  }

  const avgSys = Math.round((s1 + s2) / 2);
  const avgDia = Math.round((d1 + d2) / 2);
  let avgPulse = null;
  if (!isNaN(p1) && !isNaN(p2)) avgPulse = Math.round((p1 + p2) / 2);
  else if (!isNaN(p1)) avgPulse = p1;
  else if (!isNaN(p2)) avgPulse = p2;

  const cls = classifyBp(avgSys, avgDia);
  const pulseStr = avgPulse !== null ? ` &bull; &#x2764;&#xFE0F; ${avgPulse} bpm` : '';
  box.innerHTML = `Average to save: <strong style="color:${cls.color}; font-size:1rem;">${avgSys} / ${avgDia} mmHg</strong>${pulseStr} <span style="background:${cls.bg}; color:${cls.color}; border:1px solid ${cls.border}; padding:2px 7px; border-radius:10px; font-size:0.72rem; font-weight:bold; margin-left:4px;">${cls.label}</span>`;
}

function startBpOneMinTimer() {
  const btn = document.getElementById('bpTimerBtn');
  if (!btn) return;

  if (bpTimerInterval) {
    clearInterval(bpTimerInterval);
    bpTimerInterval = null;
    btn.innerHTML = '&#x23F1;&#xFE0F; Start 1-Min Timer';
    btn.style.background = 'rgba(250, 204, 21, 0.18)';
    btn.style.color = '#facc15';
    btn.style.borderColor = '#facc15';
    return;
  }

  let secsLeft = 60;
  btn.innerHTML = `&#x23F1;&#xFE0F; Wait ${secsLeft}s... (tap to cancel)`;
  btn.style.background = 'rgba(56, 189, 248, 0.25)';
  btn.style.color = '#bae6fd';
  btn.style.borderColor = '#38bdf8';

  bpTimerInterval = setInterval(() => {
    secsLeft--;
    if (secsLeft <= 0) {
      clearInterval(bpTimerInterval);
      bpTimerInterval = null;
      btn.innerHTML = '&#x2705; 1 Min Done — Take 2nd Reading!';
      btn.style.background = 'rgba(74, 222, 128, 0.25)';
      btn.style.color = '#4ade80';
      btn.style.borderColor = '#4ade80';
      if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
      setTimeout(() => {
        if (!bpTimerInterval && btn) {
          btn.innerHTML = '&#x23F1;&#xFE0F; Start 1-Min Timer';
          btn.style.background = 'rgba(250, 204, 21, 0.18)';
          btn.style.color = '#facc15';
          btn.style.borderColor = '#facc15';
        }
      }, 6000);
    } else {
      btn.innerHTML = `&#x23F1;&#xFE0F; Wait ${secsLeft}s...`;
    }
  }, 1000);
}

// Restore saved preference for 2-reading average mode (default ON if previously enabled)
(function initBpAvgMode() {
  try {
    const saved = localStorage.getItem('bpAvgModeEnabled');
    const toggle = document.getElementById('bpAvgModeToggle');
    if (toggle && saved === '1') {
      toggle.checked = true;
      toggleBpAvgMode();
    }
  } catch (e) {}
})();

function setBpDefaultDateTime() {
  const now = new Date();
  const dateEl = document.getElementById('bpDate');
  const timeEl = document.getElementById('bpTime');
  const ctxEl = document.getElementById('bpContext');
  if (dateEl) {
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    dateEl.value = `${yyyy}-${mm}-${dd}`;
  }
  if (timeEl) {
    const hh = String(now.getHours()).padStart(2, '0');
    const min = String(now.getMinutes()).padStart(2, '0');
    timeEl.value = `${hh}:${min}`;
  }
  if (ctxEl && !editBpId) {
    const h = now.getHours();
    if (h < 12) ctxEl.value = 'Morning';
    else if (h < 17) ctxEl.value = 'Afternoon';
    else ctxEl.value = 'Evening';
  }
}

setBpDefaultDateTime();

function classifyBp(sys, dia) {
  const s = Number(sys) || 0;
  const d = Number(dia) || 0;
  if (s >= 180 || d >= 120) {
    return { label: 'CRISIS — Seek Care', short: 'Crisis', color: '#f43f5e', bg: 'rgba(244, 63, 94, 0.25)', border: '#f43f5e', isHigh: true };
  }
  if (s >= 140 || d >= 90) {
    return { label: 'High (Stage 2)', short: 'Stage 2', color: '#ef4444', bg: 'rgba(239, 68, 68, 0.22)', border: '#ef4444', isHigh: true };
  }
  if (s >= 130 || d >= 80) {
    return { label: 'High (Stage 1)', short: 'Stage 1', color: '#fb923c', bg: 'rgba(251, 146, 60, 0.2)', border: '#fb923c', isHigh: true };
  }
  if (s >= 120 && d < 80) {
    return { label: 'Elevated', short: 'Elevated', color: '#facc15', bg: 'rgba(250, 204, 21, 0.2)', border: '#facc15', isHigh: false };
  }
  return { label: 'Normal', short: 'Normal', color: '#4ade80', bg: 'rgba(74, 222, 128, 0.2)', border: '#4ade80', isHigh: false };
}

async function fetchBpLogs() {
  try {
    const { data, error } = await supabaseClient
      .from('bp_logs')
      .select('*')
      .order('recorded_at', { ascending: false });

    if (error) {
      console.warn('BP logs fetch error:', error.message);
      bpFetchError = error.message;
      bpLogs = [];
    } else {
      bpFetchError = null;
      bpLogs = data || [];
    }
    renderBpTab();
  } catch (err) {
    console.warn('BP logs fetch exception:', err.message);
    bpFetchError = err.message;
  }
}

function setBpFilter(mode) {
  bpFilterMode = mode;
  const styles = [
    ['bpFilterAllBtn', 'ALL', '#f87171', '#000', 'rgba(248, 113, 113, 0.15)', '#fca5a5'],
    ['bpFilter7Btn', '7D', '#38bdf8', '#000', 'rgba(56, 189, 248, 0.15)', '#bae6fd'],
    ['bpFilter30Btn', '30D', '#c084fc', '#000', 'rgba(192, 132, 252, 0.15)', '#e9d5ff'],
    ['bpFilterHighBtn', 'HIGH', '#ef4444', '#fff', 'rgba(239, 68, 68, 0.15)', '#fca5a5']
  ];
  styles.forEach(([id, key, activeBg, activeColor, inactiveBg, inactiveColor]) => {
    const btn = document.getElementById(id);
    if (!btn) return;
    btn.style.background = mode === key ? activeBg : inactiveBg;
    btn.style.color = mode === key ? activeColor : inactiveColor;
  });
  renderBpTab();
}

function formatBpDateTime(isoStr) {
  if (!isoStr) return '';
  const d = new Date(isoStr);
  if (isNaN(d.getTime())) return isoStr;
  const datePart = `${d.getDate()}-${d.toLocaleString('default', { month: 'short' })}-${d.getFullYear()}`;
  const timePart = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  return `${datePart}, ${timePart}`;
}

function renderBpTab() {
  const container = document.getElementById('bpListContainer');
  if (!container) return;

  const nowMs = Date.now();
  const dayMs = 24 * 60 * 60 * 1000;

  // Latest reading
  const latestEl = document.getElementById('bpLatestVal');
  const latestMetaEl = document.getElementById('bpLatestMeta');
  if (bpLogs.length > 0) {
    const latest = bpLogs[0];
    const cls = classifyBp(latest.systolic, latest.diastolic);
    if (latestEl) {
      latestEl.innerText = `${latest.systolic} / ${latest.diastolic}`;
      latestEl.style.color = cls.color;
    }
    if (latestMetaEl) {
      const pulseStr = latest.pulse ? ` • ❤️ ${latest.pulse} bpm` : '';
      latestMetaEl.innerHTML = `<strong style="color:${cls.color};">${cls.short}</strong>${pulseStr}<br>${formatBpDateTime(latest.recorded_at)}`;
    }
  } else {
    if (latestEl) { latestEl.innerText = '-- / --'; latestEl.style.color = '#f8fafc'; }
    if (latestMetaEl) latestMetaEl.innerText = 'No readings yet';
  }

  // 7-day & 30-day averages
  const calcAvg = (days) => {
    const cutoff = nowMs - days * dayMs;
    const subset = bpLogs.filter(r => r.recorded_at && new Date(r.recorded_at).getTime() >= cutoff);
    if (subset.length === 0) return { text: '-- / --', count: 0, pulse: null };
    const avgSys = Math.round(subset.reduce((s, r) => s + Number(r.systolic || 0), 0) / subset.length);
    const avgDia = Math.round(subset.reduce((s, r) => s + Number(r.diastolic || 0), 0) / subset.length);
    const withPulse = subset.filter(r => r.pulse !== null && r.pulse !== undefined && Number(r.pulse) > 0);
    const avgPulse = withPulse.length > 0
      ? Math.round(withPulse.reduce((s, r) => s + Number(r.pulse), 0) / withPulse.length)
      : null;
    return { text: `${avgSys} / ${avgDia}`, count: subset.length, pulse: avgPulse };
  };

  const avg7 = calcAvg(7);
  const avg30 = calcAvg(30);
  if (document.getElementById('bpAvg7Val')) document.getElementById('bpAvg7Val').innerText = avg7.text;
  if (document.getElementById('bpAvg7Meta')) document.getElementById('bpAvg7Meta').innerText = `${avg7.count} reading${avg7.count === 1 ? '' : 's'}${avg7.pulse ? ` • Avg ${avg7.pulse} bpm` : ''}`;
  if (document.getElementById('bpAvg30Val')) document.getElementById('bpAvg30Val').innerText = avg30.text;
  if (document.getElementById('bpAvg30Meta')) document.getElementById('bpAvg30Meta').innerText = `${avg30.count} reading${avg30.count === 1 ? '' : 's'}${avg30.pulse ? ` • Avg ${avg30.pulse} bpm` : ''}`;

  if (bpFetchError) {
    container.innerHTML = `
      <div style="background: rgba(239, 68, 68, 0.15); border: 1px solid #ef4444; border-radius: 8px; padding: 16px; text-align: center; color: #fca5a5;">
        <strong>Blood Pressure table not set up in Supabase yet.</strong><br>
        <span style="font-size: 0.85rem; color: #cbd5e1;">Please run the <code>bp_logs</code> SQL query in your Supabase SQL Editor, then refresh this page.</span>
      </div>
    `;
    return;
  }

  let filtered = bpLogs.filter(r => {
    const t = r.recorded_at ? new Date(r.recorded_at).getTime() : 0;
    if (bpFilterMode === '7D' && t < nowMs - 7 * dayMs) return false;
    if (bpFilterMode === '30D' && t < nowMs - 30 * dayMs) return false;
    if (bpFilterMode === 'HIGH' && !classifyBp(r.systolic, r.diastolic).isHigh) return false;
    return true;
  });

  if (filtered.length === 0) {
    container.innerHTML = `
      <p style="color:#94a3b8; text-align:center; padding: 20px;">
        ${bpLogs.length === 0 ? 'No blood pressure readings logged yet. Enter your first reading above!' : 'No readings match this filter.'}
      </p>
    `;
    return;
  }

  container.innerHTML = filtered.map(r => {
    const cls = classifyBp(r.systolic, r.diastolic);
    const safeId = String(r.id).replace(/'/g, "\\'");
    const pulseHtml = r.pulse ? `<span style="background: rgba(74, 222, 128, 0.15); color: #86efac; padding: 2px 7px; border-radius: 10px; font-size: 0.72rem;">&#x2764;&#xFE0F; ${r.pulse} bpm</span>` : '';
    const ctxHtml = r.position ? `<span style="background: rgba(56, 189, 248, 0.15); color: #bae6fd; padding: 2px 7px; border-radius: 10px; font-size: 0.72rem;">${r.position}</span>` : '';
    const armHtml = r.arm ? `<span style="font-size: 0.72rem; color: #94a3b8;">${r.arm} Arm</span>` : '';

    return `
      <div style="background: rgba(0, 0, 0, 0.45); border: 1px solid ${cls.border}; border-radius: 10px; padding: 12px 14px; display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap;">
        <div style="flex: 1; min-width: 190px;">
          <div style="display: flex; align-items: baseline; gap: 10px; flex-wrap: wrap;">
            <span style="font-size: 1.35rem; font-weight: bold; color: ${cls.color};">${r.systolic} / ${r.diastolic} <span style="font-size: 0.75rem; color: #94a3b8; font-weight: normal;">mmHg</span></span>
            <span style="background: ${cls.bg}; color: ${cls.color}; border: 1px solid ${cls.border}; padding: 2px 8px; border-radius: 12px; font-size: 0.72rem; font-weight: bold;">${cls.label}</span>
          </div>
          <div style="display: flex; align-items: center; gap: 6px; margin-top: 6px; flex-wrap: wrap;">
            <span style="font-size: 0.76rem; color: #cbd5e1;">${formatBpDateTime(r.recorded_at)}</span>
            ${pulseHtml}
            ${ctxHtml}
            ${armHtml}
          </div>
          ${r.notes ? `<div style="font-size: 0.78rem; color: #cbd5e1; margin-top: 5px; font-style: italic;">${r.notes}</div>` : ''}
        </div>
        <div style="display: flex; gap: 4px; align-items: center;">
          <button type="button" onclick="editBpLog('${safeId}')" style="background:none; border:none; color:#38bdf8; cursor:pointer; font-weight:bold; font-size:0.9rem; padding: 4px;" title="Edit">&#x270F;</button>
          <button type="button" onclick="deleteBpLog('${safeId}')" style="background:none; border:none; color:#ef4444; cursor:pointer; font-weight:bold; font-size:1.1rem; padding: 4px;" title="Delete">&times;</button>
        </div>
      </div>
    `;
  }).join('');
}

const bpForm = document.getElementById('bpForm');
if (bpForm) {
  bpForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const dateVal = document.getElementById('bpDate').value;
    const timeVal = document.getElementById('bpTime').value || '12:00';
    const isAvgMode = !editBpId && !!document.getElementById('bpAvgModeToggle')?.checked;

    let sysVal = parseInt(document.getElementById('bpSystolic').value, 10);
    let diaVal = parseInt(document.getElementById('bpDiastolic').value, 10);
    const pulseRaw = document.getElementById('bpPulse').value;
    let pulseVal = pulseRaw !== '' ? parseInt(pulseRaw, 10) : null;
    const armVal = document.getElementById('bpArm').value || 'Left';
    const ctxVal = document.getElementById('bpContext').value || 'Morning';
    let notesVal = document.getElementById('bpNotes').value.trim();
    const submitBtn = document.getElementById('bpSubmitBtn');

    if (!dateVal || isNaN(sysVal) || isNaN(diaVal)) return;

    if (isAvgMode) {
      const sys2 = parseInt(document.getElementById('bpSystolic2')?.value, 10);
      const dia2 = parseInt(document.getElementById('bpDiastolic2')?.value, 10);
      const pulse2Raw = document.getElementById('bpPulse2')?.value || '';
      const pulse2 = pulse2Raw !== '' ? parseInt(pulse2Raw, 10) : null;

      if (isNaN(sys2) || isNaN(dia2)) {
        alert('Please enter both Reading 1 and Reading 2 to calculate the average.');
        return;
      }

      const avgSummary = `Avg of 2 readings (${sysVal}/${diaVal} & ${sys2}/${dia2})`;
      sysVal = Math.round((sysVal + sys2) / 2);
      diaVal = Math.round((diaVal + dia2) / 2);
      if (pulseVal !== null && pulse2 !== null) pulseVal = Math.round((pulseVal + pulse2) / 2);
      else if (pulseVal === null && pulse2 !== null) pulseVal = pulse2;

      notesVal = notesVal ? `${avgSummary} — ${notesVal}` : avgSummary;
    }

    const cleanTime = timeVal.length === 5 ? `${timeVal}:00` : timeVal;
    const parsedDate = new Date(`${dateVal}T${cleanTime}`);
    const recordedAtIso = isNaN(parsedDate.getTime()) ? new Date().toISOString() : parsedDate.toISOString();

    submitBtn.disabled = true;
    submitBtn.innerText = 'Saving...';

    try {
      if (editBpId) {
        const { error } = await supabaseClient
          .from('bp_logs')
          .update({
            recorded_at: recordedAtIso,
            systolic: sysVal,
            diastolic: diaVal,
            pulse: pulseVal,
            arm: armVal,
            position: ctxVal,
            notes: notesVal
          })
          .eq('id', editBpId);

        if (error) {
          alert('Error updating BP reading: ' + error.message);
        } else {
          await fetchBpLogs();
          cancelEditBpLog();
        }
      } else {
        const newId = Math.floor(Math.random() * 2100000000).toString();
        const { error } = await supabaseClient
          .from('bp_logs')
          .insert([{
            id: newId,
            recorded_at: recordedAtIso,
            systolic: sysVal,
            diastolic: diaVal,
            pulse: pulseVal,
            arm: armVal,
            position: ctxVal,
            notes: notesVal
          }]);

        if (error) {
          alert('Error saving BP reading: ' + error.message);
        } else {
          await fetchBpLogs();
          const keepAvgChecked = !!document.getElementById('bpAvgModeToggle')?.checked;
          bpForm.reset();
          if (document.getElementById('bpAvgModeToggle')) {
            document.getElementById('bpAvgModeToggle').checked = keepAvgChecked;
          }
          toggleBpAvgMode();
          setBpDefaultDateTime();
        }
      }
    } catch (err) {
      alert(err.message);
    } finally {
      submitBtn.disabled = false;
      const isAvgNow = !editBpId && !!document.getElementById('bpAvgModeToggle')?.checked;
      submitBtn.innerText = editBpId ? 'Update BP' : (isAvgNow ? '+ Log Average BP' : '+ Log BP');
    }
  });
}

function editBpLog(id) {
  const rec = bpLogs.find(x => String(x.id) === String(id));
  if (!rec) return;

  editBpId = id;
  if (document.getElementById('bpAvgModeToggle')) {
    document.getElementById('bpAvgModeToggle').checked = false;
    toggleBpAvgMode();
  }
  const d = rec.recorded_at ? new Date(rec.recorded_at) : new Date();
  if (!isNaN(d.getTime())) {
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    const hh = String(d.getHours()).padStart(2, '0');
    const min = String(d.getMinutes()).padStart(2, '0');
    document.getElementById('bpDate').value = `${yyyy}-${mm}-${dd}`;
    document.getElementById('bpTime').value = `${hh}:${min}`;
  }
  document.getElementById('bpSystolic').value = rec.systolic || '';
  document.getElementById('bpDiastolic').value = rec.diastolic || '';
  document.getElementById('bpPulse').value = rec.pulse || '';
  if (document.getElementById('bpArm')) document.getElementById('bpArm').value = rec.arm || 'Left';
  if (document.getElementById('bpContext')) document.getElementById('bpContext').value = rec.position || 'Morning';
  document.getElementById('bpNotes').value = rec.notes || '';

  document.getElementById('bpSubmitBtn').innerText = 'Update BP';
  document.getElementById('bpCancelBtn').style.display = 'inline-block';
  document.getElementById('bpSystolic').focus();
}

function cancelEditBpLog() {
  editBpId = null;
  if (bpForm) bpForm.reset();
  setBpDefaultDateTime();
  document.getElementById('bpSubmitBtn').innerText = '+ Log BP';
  document.getElementById('bpCancelBtn').style.display = 'none';
}

async function deleteBpLog(id) {
  const rec = bpLogs.find(x => String(x.id) === String(id));
  const label = rec ? `${rec.systolic}/${rec.diastolic} (${formatBpDateTime(rec.recorded_at)})` : 'this reading';
  if (!confirm(`Delete BP reading ${label}?`)) return;

  const { error } = await supabaseClient.from('bp_logs').delete().eq('id', id);
  if (error) {
    alert(error.message);
  } else {
    await fetchBpLogs();
  }
}

function exportBpPdf() {
  if (!bpLogs || bpLogs.length === 0) {
    alert('No blood pressure readings to export yet.');
    return;
  }
  if (!window.jspdf || !window.jspdf.jsPDF) {
    alert('PDF library is still loading. Please try again in a second.');
    return;
  }

  const { jsPDF } = window.jspdf;
  const doc = new jsPDF();

  doc.setFontSize(16);
  doc.text('Blood Pressure Log', 14, 18);

  const avgSys = Math.round(bpLogs.reduce((s, r) => s + Number(r.systolic || 0), 0) / bpLogs.length);
  const avgDia = Math.round(bpLogs.reduce((s, r) => s + Number(r.diastolic || 0), 0) / bpLogs.length);
  doc.setFontSize(10);
  doc.setTextColor(80);
  doc.text(`Generated: ${new Date().toLocaleDateString()}   |   Total Readings: ${bpLogs.length}   |   Overall Average: ${avgSys}/${avgDia} mmHg`, 14, 25);

  const rows = bpLogs.map(r => {
    const cls = classifyBp(r.systolic, r.diastolic);
    return [
      formatBpDateTime(r.recorded_at),
      `${r.systolic} / ${r.diastolic}`,
      r.pulse ? `${r.pulse} bpm` : '-',
      cls.short,
      `${r.position || ''} (${r.arm || 'Left'})`,
      r.notes || ''
    ];
  });

  doc.autoTable({
    startY: 30,
    head: [['Date & Time', 'BP (mmHg)', 'Pulse', 'Category', 'Context', 'Notes']],
    body: rows,
    styles: { fontSize: 9 },
    headStyles: { fillColor: [220, 38, 38] }
  });

  doc.save(`Blood_Pressure_Log_${new Date().toISOString().split('T')[0]}.pdf`);
}