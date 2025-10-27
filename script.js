// Categories for income and expenses
const categories = {
    income: ['Salary', 'Freelance', 'Investments', 'Business', 'Gift', 'Other'],
    expense: ['Food', 'Transportation', 'Shopping', 'Entertainment', 'Bills', 'Healthcare', 'Education', 'Other']
};

// Initialize app
let transactions = [];
let recurringPayments = [];
let chart = null;
let categoryChart = null;
let editingTransactionId = null;
let editingRecurringId = null;
let filteredTransactions = [];
let recognition = null;
let currentVoiceInput = null;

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

// ============ DARK MODE FUNCTIONALITY ============
function loadTheme() {
    const savedTheme = localStorage.getItem('budgetPlannerTheme');
    if (savedTheme === 'dark') {
        document.body.classList.add('dark-mode');
        document.getElementById('themeToggle').checked = true;
    }
}

function toggleTheme() {
    document.body.classList.toggle('dark-mode');
    const isDark = document.body.classList.contains('dark-mode');
    localStorage.setItem('budgetPlannerTheme', isDark ? 'dark' : 'light');
}

// ============ VOICE INPUT FUNCTIONALITY ============
function initVoiceRecognition() {
    // Check browser compatibility
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    
    if (!SpeechRecognition) {
        console.warn('Speech Recognition API not supported in this browser');
        // Hide voice buttons if not supported
        document.querySelectorAll('.voice-btn').forEach(btn => {
            btn.style.display = 'none';
        });
        return null;
    }
    
    recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = 'en-US';
    
    recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        if (currentVoiceInput) {
            currentVoiceInput.value = transcript;
            currentVoiceInput.focus();
        }
    };
    
    recognition.onerror = (event) => {
        console.error('Speech recognition error:', event.error);
        stopVoiceRecording();
        
        if (event.error === 'not-allowed') {
            alert('Microphone access denied. Please allow microphone access in your browser settings.');
        } else if (event.error === 'no-speech') {
            alert('No speech detected. Please try again.');
        } else {
            alert('Voice recognition error: ' + event.error);
        }
    };
    
    recognition.onend = () => {
        stopVoiceRecording();
    };
    
    return recognition;
}

function startVoiceRecording(button, inputElement) {
    if (!recognition) {
        alert('Voice input is not supported in your browser. Please use Chrome, Edge, or Safari.');
        return;
    }
    
    currentVoiceInput = inputElement;
    button.classList.add('recording');
    
    try {
        recognition.start();
    } catch (error) {
        console.error('Error starting recognition:', error);
        stopVoiceRecording();
    }
}

function stopVoiceRecording() {
    document.querySelectorAll('.voice-btn').forEach(btn => {
        btn.classList.remove('recording');
    });
    currentVoiceInput = null;
}

function setupVoiceButton(buttonId, inputId) {
    const button = document.getElementById(buttonId);
    const input = document.getElementById(inputId);
    
    if (button && input) {
        button.addEventListener('click', () => {
            if (button.classList.contains('recording')) {
                recognition.stop();
                stopVoiceRecording();
            } else {
                startVoiceRecording(button, input);
            }
        });
    }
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

// Update monthly chart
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

// Update category pie chart
function updateCategoryChart(type = 'expense') {
    const categoryData = {};
    
    transactions.forEach(transaction => {
        if (transaction.type === type) {
            if (!categoryData[transaction.category]) {
                categoryData[transaction.category] = 0;
            }
            categoryData[transaction.category] += parseFloat(transaction.amount);
        }
    });
    
    const labels = Object.keys(categoryData);
    const data = Object.values(categoryData);
    
    // Generate colors
    const colors = [
        '#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0', '#9966FF',
        '#FF9F40', '#FF6384', '#C9CBCF', '#4BC0C0', '#FF6384'
    ];
    
    if (categoryChart) {
        categoryChart.destroy();
    }
    
    if (labels.length === 0) {
        const ctx = document.getElementById('categoryChart').getContext('2d');
        categoryChart = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: ['No Data'],
                datasets: [{
                    data: [1],
                    backgroundColor: ['#e2e8f0'],
                    borderWidth: 0
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: true,
                plugins: {
                    legend: {
                        display: false
                    }
                }
            }
        });
        return;
    }
    
    const ctx = document.getElementById('categoryChart').getContext('2d');
    categoryChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: labels,
            datasets: [{
                data: data,
                backgroundColor: colors.slice(0, labels.length),
                borderWidth: 2,
                borderColor: '#fff'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    display: true,
                    position: 'right'
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            return context.label + ': ' + formatCurrency(context.raw);
                        }
                    }
                }
            }
        }
    });
}

// Filter and search transactions
function filterTransactions() {
    const searchTerm = document.getElementById('searchInput').value.toLowerCase();
    const dateFrom = document.getElementById('dateFrom').value;
    const dateTo = document.getElementById('dateTo').value;
    
    filteredTransactions = transactions.filter(transaction => {
        // Search filter
        const matchesSearch = !searchTerm || 
            transaction.description.toLowerCase().includes(searchTerm) ||
            transaction.category.toLowerCase().includes(searchTerm);
        
        // Date range filter
        let matchesDateRange = true;
        if (dateFrom || dateTo) {
            const transactionDate = new Date(transaction.date);
            const fromDate = dateFrom ? new Date(dateFrom) : null;
            const toDate = dateTo ? new Date(dateTo) : null;
            
            if (fromDate && transactionDate < fromDate) {
                matchesDateRange = false;
            }
            if (toDate && transactionDate > toDate) {
                matchesDateRange = false;
            }
        }
        
        return matchesSearch && matchesDateRange;
    });
    
    displayFilteredTransactions();
}

// Display filtered transactions
function displayFilteredTransactions() {
    const transactionsList = document.getElementById('transactionsList');
    const transactionsToShow = filteredTransactions.length > 0 || hasActiveFilters() ? filteredTransactions : transactions;
    
    if (transactionsToShow.length === 0) {
        if (hasActiveFilters()) {
            transactionsList.innerHTML = '<p class="empty-message">No transactions match your filters</p>';
        } else {
            transactionsList.innerHTML = '<p class="empty-message">No transactions yet</p>';
        }
        return;
    }
    
    transactionsList.innerHTML = '';
    
    // Sort by date (newest first)
    const sortedTransactions = [...transactionsToShow].sort((a, b) => new Date(b.date) - new Date(a.date));
    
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

// Check if filters are active
function hasActiveFilters() {
    const searchTerm = document.getElementById('searchInput').value;
    const dateFrom = document.getElementById('dateFrom').value;
    const dateTo = document.getElementById('dateTo').value;
    
    return searchTerm || dateFrom || dateTo;
}

// Clear all filters
function clearFilters() {
    document.getElementById('searchInput').value = '';
    document.getElementById('dateFrom').value = '';
    document.getElementById('dateTo').value = '';
    filteredTransactions = [];
    displayTransactions();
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
    if (hasActiveFilters()) {
        filterTransactions();
    } else {
        displayFilteredTransactions();
    }
}

// Export data functionality
function exportData(type, format) {
    let data = [];
    let filename = '';
    
    switch (type) {
        case 'all-transactions':
            data = transactions;
            filename = `all_transactions.${format}`;
            break;
        case 'filtered-transactions':
            data = filteredTransactions.length > 0 ? filteredTransactions : transactions;
            filename = `filtered_transactions.${format}`;
            break;
        case 'recurring-payments':
            data = recurringPayments;
            filename = `recurring_payments.${format}`;
            break;
        case 'all-data':
            data = { transactions, recurringPayments };
            filename = `all_budget_data.${format}`;
            break;
    }
    
    if (format === 'csv') {
        exportToCSV(data, filename, type);
    } else {
        exportToJSON(data, filename);
    }
}

function exportToCSV(data, filename, type) {
    let csv = '';
    
    if (type === 'all-data') {
        // Export transactions
        if (data.transactions.length > 0) {
            csv += 'TRANSACTIONS\n';
            csv += 'Type,Description,Amount,Category,Date,Is Recurring,Recurring ID\n';
            data.transactions.forEach(t => {
                csv += `${t.type},${t.description},${t.amount},${t.category},${t.date},${t.isRecurring || false},${t.recurringId || ''}\n`;
            });
            csv += '\n';
        }
        
        // Export recurring payments
        if (data.recurringPayments.length > 0) {
            csv += 'RECURRING PAYMENTS\n';
            csv += 'Type,Description,Amount,Category,Frequency Value,Frequency Unit,Start Date,End Date,Last Generated\n';
            data.recurringPayments.forEach(r => {
                csv += `${r.type},${r.description},${r.amount},${r.category},${r.frequencyValue},${r.frequencyUnit},${r.startDate},${r.endDate || ''},${r.lastGenerated || ''}\n`;
            });
        }
    } else if (type === 'recurring-payments') {
        if (data.length > 0) {
            csv += 'Type,Description,Amount,Category,Frequency Value,Frequency Unit,Start Date,End Date,Last Generated\n';
            data.forEach(r => {
                csv += `${r.type},${r.description},${r.amount},${r.category},${r.frequencyValue},${r.frequencyUnit},${r.startDate},${r.endDate || ''},${r.lastGenerated || ''}\n`;
            });
        }
    } else {
        // Transactions export
        if (data.length > 0) {
            csv += 'Type,Description,Amount,Category,Date,Is Recurring,Recurring ID\n';
            data.forEach(t => {
                csv += `${t.type},${t.description},${t.amount},${t.category},${t.date},${t.isRecurring || false},${t.recurringId || ''}\n`;
            });
        }
    }
    
    downloadFile(csv, filename, 'text/csv');
}

function exportToJSON(data, filename) {
    const json = JSON.stringify(data, null, 2);
    downloadFile(json, filename, 'application/json');
}

function downloadFile(content, filename, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

// Export modal functions
function showExportModal() {
    document.getElementById('exportModal').classList.add('active');
}

function hideExportModal() {
    document.getElementById('exportModal').classList.remove('active');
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
    updateCategoryChart(document.getElementById('categoryChartType').value);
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
    
    // Load theme
    loadTheme();
    
    // Initialize voice recognition
    initVoiceRecognition();
    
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
    document.getElementById('categoryChartType').addEventListener('change', (e) => {
        updateCategoryChart(e.target.value);
    });
    
    // Dark mode toggle
    document.getElementById('themeToggle').addEventListener('change', toggleTheme);
    
    // Voice input buttons
    setupVoiceButton('voiceBtn', 'description');
    setupVoiceButton('recurringVoiceBtn', 'recurringDescription');
    
    // Filter and search event listeners
    document.getElementById('searchInput').addEventListener('input', filterTransactions);
    document.getElementById('dateFrom').addEventListener('change', filterTransactions);
    document.getElementById('dateTo').addEventListener('change', filterTransactions);
    document.getElementById('clearFilters').addEventListener('click', clearFilters);
    
    // Export event listeners
    document.getElementById('exportBtn').addEventListener('click', showExportModal);
    document.getElementById('cancelExport').addEventListener('click', hideExportModal);
    document.getElementById('confirmExport').addEventListener('click', () => {
        const selectedType = document.querySelector('input[name="exportType"]:checked').value;
        const format = document.getElementById('exportFormat').value;
        exportData(selectedType, format);
        hideExportModal();
    });
    
    // Export modal radio button styling
    document.querySelectorAll('input[name="exportType"]').forEach(radio => {
        radio.addEventListener('change', (e) => {
            document.querySelectorAll('.export-option').forEach(opt => opt.classList.remove('selected'));
            e.target.closest('.export-option').classList.add('selected');
        });
    });
    
    // Tab switching
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            switchTab(e.target.dataset.tab);
        });
    });
    
    // Close export modal on background click
    document.getElementById('exportModal').addEventListener('click', (e) => {
        if (e.target.id === 'exportModal') {
            hideExportModal();
        }
    });
    
    // Initialize UI
    updateCategoryDropdown();
    updateRecurringCategoryDropdown();
    updateUI();
    displayRecurringPayments();
    
    // Set initial selected export option
    document.querySelector('input[name="exportType"]:checked').closest('.export-option').classList.add('selected');
}

// Start app when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}