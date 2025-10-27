// Categories for income and expenses
const categories = {
    income: ['Salary', 'Freelance', 'Investments', 'Business', 'Gift', 'Other'],
    expense: ['Food', 'Transportation', 'Shopping', 'Entertainment', 'Bills', 'Healthcare', 'Education', 'Other']
};

// Initialize app
let transactions = [];
let recurringPayments = [];
let chart = null;
let editingTransactionId = null;
let editingRecurringId = null;

// Load transactions from localStorage
function loadTransactions() {
    const stored = localStorage.getItem('budgetTransactions');
    if (stored) {
        transactions = JSON.parse(stored);
    }
}

// Load recurring payments from localStorage
function loadRecurringPayments() {
    const stored = localStorage.getItem('recurringPayments');
    if (stored) {
        recurringPayments = JSON.parse(stored);
    }
}

// Save transactions to localStorage
function saveTransactions() {
    localStorage.setItem('budgetTransactions', JSON.stringify(transactions));
}

// Save recurring payments to localStorage
function saveRecurringPayments() {
    localStorage.setItem('recurringPayments', JSON.stringify(recurringPayments));
}

// Format currency
function formatCurrency(amount) {
    return '$' + parseFloat(amount).toFixed(2);
}

// Update category dropdown based on type
function updateCategoryDropdown() {
    const typeSelect = document.getElementById('type');
    const categorySelect = document.getElementById('category');
    const type = typeSelect.value;
    
    categorySelect.innerHTML = '<option value="">Select category</option>';
    categories[type].forEach(cat => {
        const option = document.createElement('option');
        option.value = cat;
        option.textContent = cat;
        categorySelect.appendChild(option);
    });
}

// Update recurring category dropdown based on type
function updateRecurringCategoryDropdown() {
    const typeSelect = document.getElementById('recurringType');
    const categorySelect = document.getElementById('recurringCategory');
    const type = typeSelect.value;
    
    categorySelect.innerHTML = '<option value="">Select category</option>';
    categories[type].forEach(cat => {
        const option = document.createElement('option');
        option.value = cat;
        option.textContent = cat;
        categorySelect.appendChild(option);
    });
}

// Calculate totals
function calculateTotals() {
    let totalIncome = 0;
    let totalExpense = 0;
    
    transactions.forEach(transaction => {
        if (transaction.type === 'income') {
            totalIncome += parseFloat(transaction.amount);
        } else {
            totalExpense += parseFloat(transaction.amount);
        }
    });
    
    const balance = totalIncome - totalExpense;
    
    document.getElementById('totalIncome').textContent = formatCurrency(totalIncome);
    document.getElementById('totalExpense').textContent = formatCurrency(totalExpense);
    document.getElementById('balance').textContent = formatCurrency(balance);
    
    // Update balance card color based on positive/negative
    const balanceCard = document.querySelector('.balance-card .amount');
    if (balance >= 0) {
        balanceCard.style.color = '#38a169';
    } else {
        balanceCard.style.color = '#e53e3e';
    }
}

// Get category breakdown
function getCategoryBreakdown() {
    const breakdown = {};
    
    transactions.forEach(transaction => {
        const key = `${transaction.type}-${transaction.category}`;
        if (!breakdown[key]) {
            breakdown[key] = {
                type: transaction.type,
                category: transaction.category,
                total: 0
            };
        }
        breakdown[key].total += parseFloat(transaction.amount);
    });
    
    return Object.values(breakdown);
}

// Display category breakdown
function displayCategoryBreakdown() {
    const categoryList = document.getElementById('categoryList');
    const breakdown = getCategoryBreakdown();
    
    if (breakdown.length === 0) {
        categoryList.innerHTML = '<p class="empty-message">No transactions yet</p>';
        return;
    }
    
    categoryList.innerHTML = '';
    breakdown.sort((a, b) => b.total - a.total).forEach(item => {
        const div = document.createElement('div');
        div.className = `category-item ${item.type}`;
        div.innerHTML = `
            <span class="category-name">${item.category}</span>
            <span class="category-amount">${formatCurrency(item.total)}</span>
        `;
        categoryList.appendChild(div);
    });
}

// Get monthly data for chart
function getMonthlyData(filterMonth = 'all') {
    const monthlyData = {};
    
    transactions.forEach(transaction => {
        const date = new Date(transaction.date);
        const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
        
        if (filterMonth !== 'all' && monthKey !== filterMonth) {
            return;
        }
        
        if (!monthlyData[monthKey]) {
            monthlyData[monthKey] = { income: 0, expense: 0 };
        }
        
        if (transaction.type === 'income') {
            monthlyData[monthKey].income += parseFloat(transaction.amount);
        } else {
            monthlyData[monthKey].expense += parseFloat(transaction.amount);
        }
    });
    
    return monthlyData;
}

// Update chart
function updateChart(filterMonth = 'all') {
    const monthlyData = getMonthlyData(filterMonth);
    const months = Object.keys(monthlyData).sort();
    
    const incomeData = months.map(month => monthlyData[month].income);
    const expenseData = months.map(month => monthlyData[month].expense);
    
    const labels = months.map(month => {
        const [year, monthNum] = month.split('-');
        const date = new Date(year, monthNum - 1);
        return date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
    });
    
    if (chart) {
        chart.destroy();
    }
    
    const ctx = document.getElementById('monthlyChart').getContext('2d');
    chart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels.length > 0 ? labels : ['No Data'],
            datasets: [
                {
                    label: 'Income',
                    data: incomeData.length > 0 ? incomeData : [0],
                    backgroundColor: 'rgba(126, 214, 176, 0.8)',
                    borderColor: 'rgba(126, 214, 176, 1)',
                    borderWidth: 2,
                    borderRadius: 8
                },
                {
                    label: 'Expenses',
                    data: expenseData.length > 0 ? expenseData : [0],
                    backgroundColor: 'rgba(255, 138, 148, 0.8)',
                    borderColor: 'rgba(255, 138, 148, 1)',
                    borderWidth: 2,
                    borderRadius: 8
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    display: true,
                    position: 'top'
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        callback: function(value) {
                            return '$' + value;
                        }
                    }
                }
            }
        }
    });
}

// Populate month filter
function populateMonthFilter() {
    const monthFilter = document.getElementById('monthFilter');
    const months = new Set();
    
    transactions.forEach(transaction => {
        const date = new Date(transaction.date);
        const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
        months.add(monthKey);
    });
    
    const sortedMonths = Array.from(months).sort().reverse();
    
    monthFilter.innerHTML = '<option value="all">All Time</option>';
    sortedMonths.forEach(month => {
        const [year, monthNum] = month.split('-');
        const date = new Date(year, monthNum - 1);
        const label = date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
        
        const option = document.createElement('option');
        option.value = month;
        option.textContent = label;
        monthFilter.appendChild(option);
    });
}

// Display transactions
function displayTransactions() {
    const transactionsList = document.getElementById('transactionsList');
    
    if (transactions.length === 0) {
        transactionsList.innerHTML = '<p class="empty-message">No transactions yet</p>';
        return;
    }
    
    transactionsList.innerHTML = '';
    
    // Sort by date (newest first)
    const sortedTransactions = [...transactions].sort((a, b) => new Date(b.date) - new Date(a.date));
    
    sortedTransactions.forEach((transaction) => {
        const div = document.createElement('div');
        div.className = 'transaction-item';
        div.setAttribute('data-testid', `transaction-item-${transaction.id}`);
        
        const date = new Date(transaction.date);
        const formattedDate = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
        
        const recurringBadge = transaction.isRecurring ? '<span class="recurring-badge" title="Auto-generated from recurring payment">🔄 Recurring</span>' : '';
        
        div.innerHTML = `
            <div class="transaction-info">
                <div class="transaction-description">${transaction.description} ${recurringBadge}</div>
                <div class="transaction-meta">${transaction.category} • ${formattedDate}</div>
            </div>
            <div class="transaction-amount ${transaction.type}">
                ${transaction.type === 'income' ? '+' : '-'}${formatCurrency(transaction.amount)}
            </div>
            <div class="transaction-actions">
                <button class="btn btn-edit" onclick="editTransaction('${transaction.id}')" data-testid="edit-transaction-${transaction.id}">Edit</button>
                <button class="btn btn-delete" onclick="deleteTransaction('${transaction.id}')" data-testid="delete-transaction-${transaction.id}">Delete</button>
            </div>
        `;
        
        transactionsList.appendChild(div);
    });
}

// Edit transaction
function editTransaction(id) {
    const transaction = transactions.find(t => t.id === id);
    if (!transaction) return;
    
    editingTransactionId = id;
    
    // Populate form
    document.getElementById('type').value = transaction.type;
    updateCategoryDropdown();
    document.getElementById('description').value = transaction.description;
    document.getElementById('amount').value = transaction.amount;
    document.getElementById('category').value = transaction.category;
    document.getElementById('date').value = transaction.date;
    
    // Update UI
    document.getElementById('formTitle').textContent = 'Edit Transaction';
    document.getElementById('submitBtnText').textContent = 'Update Transaction';
    document.getElementById('cancelEditBtn').style.display = 'inline-block';
    
    // Scroll to form
    document.querySelector('.form-container').scrollIntoView({ behavior: 'smooth' });
}

// Cancel edit transaction
function cancelEdit() {
    editingTransactionId = null;
    document.getElementById('transactionForm').reset();
    document.getElementById('formTitle').textContent = 'Add Transaction';
    document.getElementById('submitBtnText').textContent = 'Add Transaction';
    document.getElementById('cancelEditBtn').style.display = 'none';
    updateCategoryDropdown();
}

// Delete transaction
function deleteTransaction(id) {
    if (confirm('Are you sure you want to delete this transaction?')) {
        transactions = transactions.filter(t => t.id !== id);
        saveTransactions();
        updateUI();
    }
}

// Update all UI elements
function updateUI() {
    calculateTotals();
    displayCategoryBreakdown();
    displayTransactions();
    populateMonthFilter();
    updateChart(document.getElementById('monthFilter').value);
}

// Handle form submission
function handleFormSubmit(e) {
    e.preventDefault();
    
    const type = document.getElementById('type').value;
    const description = document.getElementById('description').value;
    const amount = document.getElementById('amount').value;
    const category = document.getElementById('category').value;
    const date = document.getElementById('date').value;
    
    if (editingTransactionId) {
        // Update existing transaction
        const transaction = transactions.find(t => t.id === editingTransactionId);
        if (transaction) {
            transaction.type = type;
            transaction.description = description;
            transaction.amount = parseFloat(amount);
            transaction.category = category;
            transaction.date = date;
            
            alert('Transaction updated successfully!');
        }
        cancelEdit();
    } else {
        // Create new transaction
        const transaction = {
            id: Date.now().toString(),
            type,
            description,
            amount: parseFloat(amount),
            category,
            date,
            isRecurring: false
        };
        
        transactions.push(transaction);
        alert('Transaction added successfully!');
    }
    
    saveTransactions();
    updateUI();
    
    // Reset form
    if (!editingTransactionId) {
        document.getElementById('transactionForm').reset();
        document.getElementById('date').valueAsDate = new Date();
        updateCategoryDropdown();
    }
}

// Generate transactions from recurring payments
function generateRecurringTransactions() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    let generatedCount = 0;
    
    recurringPayments.forEach(recurring => {
        const startDate = new Date(recurring.startDate);
        const endDate = recurring.endDate ? new Date(recurring.endDate) : null;
        
        // Get last generated date or use start date
        let lastGenerated = recurring.lastGenerated ? new Date(recurring.lastGenerated) : new Date(startDate);
        lastGenerated.setHours(0, 0, 0, 0);
        
        // Calculate next due date
        let nextDue = new Date(lastGenerated);
        
        while (nextDue <= today) {
            // Check if we should generate this transaction
            if (nextDue >= startDate && (!endDate || nextDue <= endDate)) {
                // Check if transaction already exists for this date
                const existingTransaction = transactions.find(t => 
                    t.date === nextDue.toISOString().split('T')[0] && 
                    t.description === recurring.description &&
                    t.recurringId === recurring.id
                );
                
                if (!existingTransaction && nextDue.toISOString().split('T')[0] !== startDate.toISOString().split('T')[0] || !recurring.lastGenerated) {
                    // Generate transaction
                    const transaction = {
                        id: `${Date.now()}-${Math.random()}`,
                        type: recurring.type,
                        description: recurring.description,
                        amount: parseFloat(recurring.amount),
                        category: recurring.category,
                        date: nextDue.toISOString().split('T')[0],
                        isRecurring: true,
                        recurringId: recurring.id
                    };
                    
                    transactions.push(transaction);
                    generatedCount++;
                }
                
                recurring.lastGenerated = nextDue.toISOString().split('T')[0];
            }
            
            // Calculate next occurrence
            switch(recurring.frequencyUnit) {
                case 'days':
                    nextDue.setDate(nextDue.getDate() + parseInt(recurring.frequencyValue));
                    break;
                case 'weeks':
                    nextDue.setDate(nextDue.getDate() + (parseInt(recurring.frequencyValue) * 7));
                    break;
                case 'months':
                    nextDue.setMonth(nextDue.getMonth() + parseInt(recurring.frequencyValue));
                    break;
                case 'years':
                    nextDue.setFullYear(nextDue.getFullYear() + parseInt(recurring.frequencyValue));
                    break;
            }
        }
    });
    
    if (generatedCount > 0) {
        saveTransactions();
        saveRecurringPayments();
        console.log(`Generated ${generatedCount} recurring transactions`);
    }
}

// Display recurring payments
function displayRecurringPayments() {
    const list = document.getElementById('recurringPaymentsList');
    
    if (recurringPayments.length === 0) {
        list.innerHTML = '<p class="empty-message">No recurring payments set up</p>';
        return;
    }
    
    list.innerHTML = '';
    
    recurringPayments.forEach(recurring => {
        const div = document.createElement('div');
        div.className = 'recurring-item';
        div.setAttribute('data-testid', `recurring-item-${recurring.id}`);
        
        const startDate = new Date(recurring.startDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
        const endDate = recurring.endDate ? new Date(recurring.endDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'No end date';
        
        const frequencyText = `Every ${recurring.frequencyValue} ${recurring.frequencyUnit}`;
        
        div.innerHTML = `
            <div class="recurring-info">
                <div class="recurring-header">
                    <span class="recurring-description">${recurring.description}</span>
                    <span class="recurring-type-badge ${recurring.type}">${recurring.type}</span>
                </div>
                <div class="recurring-details">
                    <span class="recurring-amount ${recurring.type}">
                        ${recurring.type === 'income' ? '+' : '-'}${formatCurrency(recurring.amount)}
                    </span>
                    <span class="recurring-frequency">${frequencyText}</span>
                </div>
                <div class="recurring-meta">
                    ${recurring.category} • ${startDate} → ${endDate}
                </div>
            </div>
            <div class="recurring-actions">
                <button class="btn btn-edit" onclick="editRecurringPayment('${recurring.id}')" data-testid="edit-recurring-${recurring.id}">Edit</button>
                <button class="btn btn-delete" onclick="deleteRecurringPayment('${recurring.id}')" data-testid="delete-recurring-${recurring.id}">Delete</button>
            </div>
        `;
        
        list.appendChild(div);
    });
}

// Handle recurring form submission
function handleRecurringFormSubmit(e) {
    e.preventDefault();
    
    const type = document.getElementById('recurringType').value;
    const description = document.getElementById('recurringDescription').value;
    const amount = document.getElementById('recurringAmount').value;
    const category = document.getElementById('recurringCategory').value;
    const frequencyValue = document.getElementById('frequencyValue').value;
    const frequencyUnit = document.getElementById('frequencyUnit').value;
    const startDate = document.getElementById('recurringStartDate').value;
    const endDate = document.getElementById('recurringEndDate').value;
    
    if (editingRecurringId) {
        // Update existing recurring payment
        const recurring = recurringPayments.find(r => r.id === editingRecurringId);
        if (recurring) {
            recurring.type = type;
            recurring.description = description;
            recurring.amount = parseFloat(amount);
            recurring.category = category;
            recurring.frequencyValue = parseInt(frequencyValue);
            recurring.frequencyUnit = frequencyUnit;
            recurring.startDate = startDate;
            recurring.endDate = endDate || null;
            
            alert('Recurring payment updated successfully!');
        }
        cancelRecurringEdit();
    } else {
        // Create new recurring payment
        const recurring = {
            id: Date.now().toString(),
            type,
            description,
            amount: parseFloat(amount),
            category,
            frequencyValue: parseInt(frequencyValue),
            frequencyUnit,
            startDate,
            endDate: endDate || null,
            lastGenerated: null
        };
        
        recurringPayments.push(recurring);
        alert('Recurring payment added successfully!');
    }
    
    saveRecurringPayments();
    displayRecurringPayments();
    generateRecurringTransactions();
    updateUI();
    
    // Reset form
    if (!editingRecurringId) {
        document.getElementById('recurringForm').reset();
        document.getElementById('recurringStartDate').valueAsDate = new Date();
        updateRecurringCategoryDropdown();
    }
}

// Edit recurring payment
function editRecurringPayment(id) {
    const recurring = recurringPayments.find(r => r.id === id);
    if (!recurring) return;
    
    editingRecurringId = id;
    
    // Populate form
    document.getElementById('recurringType').value = recurring.type;
    updateRecurringCategoryDropdown();
    document.getElementById('recurringDescription').value = recurring.description;
    document.getElementById('recurringAmount').value = recurring.amount;
    document.getElementById('recurringCategory').value = recurring.category;
    document.getElementById('frequencyValue').value = recurring.frequencyValue;
    document.getElementById('frequencyUnit').value = recurring.frequencyUnit;
    document.getElementById('recurringStartDate').value = recurring.startDate;
    document.getElementById('recurringEndDate').value = recurring.endDate || '';
    
    // Update UI
    document.getElementById('recurringFormTitle').textContent = 'Edit Recurring Payment';
    document.getElementById('recurringSubmitBtnText').textContent = 'Update Recurring Payment';
    document.getElementById('cancelRecurringEditBtn').style.display = 'inline-block';
    
    // Scroll to form
    document.querySelector('.form-container').scrollIntoView({ behavior: 'smooth' });
}

// Cancel edit recurring payment
function cancelRecurringEdit() {
    editingRecurringId = null;
    document.getElementById('recurringForm').reset();
    document.getElementById('recurringFormTitle').textContent = 'Add Recurring Payment';
    document.getElementById('recurringSubmitBtnText').textContent = 'Add Recurring Payment';
    document.getElementById('cancelRecurringEditBtn').style.display = 'none';
    document.getElementById('recurringStartDate').valueAsDate = new Date();
    updateRecurringCategoryDropdown();
}

// Delete recurring payment
function deleteRecurringPayment(id) {
    if (confirm('Are you sure you want to delete this recurring payment? This will not delete already generated transactions.')) {
        recurringPayments = recurringPayments.filter(r => r.id !== id);
        saveRecurringPayments();
        displayRecurringPayments();
    }
}

// Tab switching
function switchTab(tabName) {
    // Hide all tabs
    document.querySelectorAll('.tab-content').forEach(tab => {
        tab.classList.remove('active');
    });
    
    // Remove active class from all buttons
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    
    // Show selected tab
    document.getElementById(`${tabName}-tab`).classList.add('active');
    document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');
}

// Initialize app
function init() {
    // Set today's date as default
    document.getElementById('date').valueAsDate = new Date();
    document.getElementById('recurringStartDate').valueAsDate = new Date();
    
    // Load data
    loadTransactions();
    loadRecurringPayments();
    
    // Generate recurring transactions
    generateRecurringTransactions();
    
    // Setup event listeners
    document.getElementById('type').addEventListener('change', updateCategoryDropdown);
    document.getElementById('recurringType').addEventListener('change', updateRecurringCategoryDropdown);
    document.getElementById('transactionForm').addEventListener('submit', handleFormSubmit);
    document.getElementById('recurringForm').addEventListener('submit', handleRecurringFormSubmit);
    document.getElementById('cancelEditBtn').addEventListener('click', cancelEdit);
    document.getElementById('cancelRecurringEditBtn').addEventListener('click', cancelRecurringEdit);
    document.getElementById('monthFilter').addEventListener('change', (e) => {
        updateChart(e.target.value);
    });
    
    // Tab switching
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            switchTab(e.target.dataset.tab);
        });
    });
    
    // Initialize UI
    updateCategoryDropdown();
    updateRecurringCategoryDropdown();
    updateUI();
    displayRecurringPayments();
}

// Start app when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}