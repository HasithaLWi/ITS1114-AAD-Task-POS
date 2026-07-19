import { getOrders } from '../lib/api/order.js';

// Application State
let orders = [];
let selectedOrder = null;
let searchQuery = '';
let methodFilter = 'All';
let statusFilter = 'All';
let currentPage = 1;
const itemsPerPage = 5;

// DOM Elements
const ordersTableBody = document.getElementById('orders-table-body');
const searchInput = document.getElementById('order-search');
const filterMethod = document.getElementById('filter-method');
const filterStatus = document.getElementById('filter-status');
const showingText = document.getElementById('showing-text');
const btnPrev = document.getElementById('btn-prev');
const btnNext = document.getElementById('btn-next');
const receiptSlipContainer = document.getElementById('receipt-slip-container');
const toastContainer = document.getElementById('toast-container');

function checkAuth() {
    const session = sessionStorage.getItem('currentUser');
    if (!session) {
        window.location.href = 'login.html';
        return null;
    }
    const currentUser = JSON.parse(session);
    const initials = currentUser.name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
    
    const avatar = document.querySelector('header .bg-brand-100');
    if (avatar) avatar.textContent = initials;
    
    const nameEl = document.querySelector('header .text-xs.font-bold');
    if (nameEl) nameEl.textContent = currentUser.name;
    
    const roleEl = document.querySelector('header .text-\\[10px\\]');
    if (roleEl) roleEl.textContent = currentUser.role;
    
    return currentUser;
}

// Initialize Page
document.addEventListener('DOMContentLoaded', () => {
    if (checkAuth()) {
        loadOrders();
        setupEventListeners();
    }
});

function loadOrders() {
    orders = getOrders();
    renderOrders();
}

function setupEventListeners() {
    // Search
    searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value.toLowerCase();
        currentPage = 1;
        renderOrders();
    });

    // Filters
    filterMethod.addEventListener('change', (e) => {
        methodFilter = e.target.value;
        currentPage = 1;
        renderOrders();
    });

    filterStatus.addEventListener('change', (e) => {
        statusFilter = e.target.value;
        currentPage = 1;
        renderOrders();
    });

    // Pagination
    btnPrev.addEventListener('click', () => {
        if (currentPage > 1) {
            currentPage--;
            renderOrders();
        }
    });

    btnNext.addEventListener('click', () => {
        const totalPages = Math.ceil(getFilteredOrders().length / itemsPerPage);
        if (currentPage < totalPages) {
            currentPage++;
            renderOrders();
        }
    });
}

// Filter core logic
function getFilteredOrders() {
    return orders.filter(order => {
        const matchesSearch = 
            order.id.toLowerCase().includes(searchQuery) ||
            order.customerName.toLowerCase().includes(searchQuery);

        const matchesMethod = methodFilter === 'All' || order.method === methodFilter;
        const matchesStatus = statusFilter === 'All' || order.status === statusFilter;

        return matchesSearch && matchesMethod && matchesStatus;
    });
}

// Render dynamic rows
function renderOrders() {
    const filtered = getFilteredOrders();
    const totalItems = filtered.length;
    const totalPages = Math.ceil(totalItems / itemsPerPage) || 1;

    // Boundary check for current page
    if (currentPage > totalPages) currentPage = totalPages;

    const startIdx = (currentPage - 1) * itemsPerPage;
    const endIdx = Math.min(startIdx + itemsPerPage, totalItems);
    const paginatedOrders = filtered.slice(startIdx, endIdx);

    // Update table body
    ordersTableBody.innerHTML = '';

    if (paginatedOrders.length === 0) {
        ordersTableBody.innerHTML = `
            <tr>
                <td colspan="7" class="py-8 text-center text-slate-400 font-medium">
                    <div class="flex flex-col items-center justify-center gap-2">
                        <i class="fa-solid fa-receipt text-2xl text-slate-300"></i>
                        <span>No transactions recorded matching filters</span>
                    </div>
                </td>
            </tr>
        `;
        showingText.textContent = 'Showing 0-0 of 0 results';
        btnPrev.disabled = true;
        btnNext.disabled = true;
        
        // Show placeholder slip
        renderPlaceholderSlip();
        return;
    }

    paginatedOrders.forEach(order => {
        const row = document.createElement('tr');
        // Highlight row if selected
        const isSelected = selectedOrder && selectedOrder.id === order.id;
        row.className = `cursor-pointer transition-colors border-b border-slate-50 hover:bg-slate-50/50 ${isSelected ? 'bg-brand-50 hover:bg-brand-50' : ''}`;

        const statusClass = order.status === 'Completed'
            ? 'bg-emerald-50 text-emerald-700'
            : order.status === 'Pending'
                ? 'bg-amber-50 text-amber-700'
                : 'bg-rose-50 text-rose-700';

        row.innerHTML = `
            <td class="py-4 px-6 font-bold text-slate-800">#${order.id}</td>
            <td class="py-4 px-6 font-semibold text-slate-900">${order.customerName}</td>
            <td class="py-4 px-6 text-slate-500">${order.dateTime}</td>
            <td class="py-4 px-6 text-right font-bold text-slate-900">Rs. ${order.total.toFixed(2)}</td>
            <td class="py-4 px-6 text-slate-500">${order.method}</td>
            <td class="py-4 px-6">
                <span class="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${statusClass}">${order.status}</span>
            </td>
            <td class="py-4 px-6 text-right">
                <button class="btn-view-slip w-8 h-8 rounded-lg border border-slate-200 hover:bg-slate-50 flex items-center justify-center text-slate-500 hover:text-slate-800 transition-all" title="View Slip" data-id="${order.id}">
                    <i class="fa-solid fa-file-invoice"></i>
                </button>
            </td>
        `;

        // Click row / button to select
        const selectHandler = (e) => {
            e.stopPropagation();
            selectedOrder = order;
            // Re-render rows to update highlights
            renderOrders();
            renderReceiptSlip();
        };

        row.addEventListener('click', selectHandler);
        row.querySelector('.btn-view-slip').addEventListener('click', selectHandler);

        ordersTableBody.appendChild(row);
    });

    // Update Pagination indicators
    showingText.textContent = `Showing ${totalItems > 0 ? startIdx + 1 : 0}-${endIdx} of ${totalItems} results`;
    btnPrev.disabled = currentPage === 1;
    btnNext.disabled = currentPage === totalPages;

    // Auto-select first item if nothing selected yet or selected one is filtered out
    const stillExists = paginatedOrders.some(o => selectedOrder && o.id === selectedOrder.id);
    if (!stillExists && paginatedOrders.length > 0) {
        selectedOrder = paginatedOrders[0];
        // Select row state update
        renderOrders();
        renderReceiptSlip();
    } else if (paginatedOrders.length === 0) {
        renderPlaceholderSlip();
    }
}

function renderPlaceholderSlip() {
    selectedOrder = null;
    receiptSlipContainer.innerHTML = `
        <div class="h-64 flex flex-col items-center justify-center text-slate-400 text-xxs font-medium gap-2">
            <i class="fa-solid fa-receipt text-3xl text-slate-200"></i>
            <span>Select an order from the list to view receipt</span>
        </div>
    `;
}

// Render dynamic detail receipt slip
function renderReceiptSlip() {
    if (!selectedOrder) {
        renderPlaceholderSlip();
        return;
    }

    const o = selectedOrder;

    // Calc receipt particulars
    let subtotal = 0;
    let itemsRows = '';

    o.items.forEach(item => {
        const total = item.price * item.qty;
        subtotal += total;
        itemsRows += `
            <div class="flex justify-between text-xxs py-1 border-b border-slate-50">
                <div class="max-w-[150px]">
                    <p class="font-bold text-slate-800">${item.name}</p>
                    <p class="text-[9px] text-slate-400 font-medium">${item.qty} x Rs. ${item.price.toFixed(2)}</p>
                </div>
                <span class="font-bold text-slate-900 align-bottom pt-1.5">Rs. ${total.toFixed(2)}</span>
            </div>
        `;
    });

    // Calculate discount percentages and taxes
    const netTotal = o.total;
    // Back-calculate discount and taxes
    // Net total = (subtotal - discount) * 1.10
    // (Subtotal - Discount) = Net Total / 1.10
    const taxable = netTotal / 1.10;
    const taxAmount = netTotal - taxable;
    const discountAmount = Math.max(0, subtotal - taxable);
    const discountPercent = subtotal > 0 ? Math.round((discountAmount / subtotal) * 100) : 0;

    // Cash and balance fields
    let cashChangeSection = '';
    if (o.method === 'Cash') {
        // Suggest a mock cash payment
        const suggestions = [10, 20, 50, 100, 200, 500];
        const minCash = suggestions.find(s => s >= netTotal) || Math.ceil(netTotal / 50) * 50;
        const balance = minCash - netTotal;

        cashChangeSection = `
            <div class="flex justify-between text-xxs font-medium text-slate-500">
                <span>Cash Tendered</span>
                <span>Rs. ${minCash.toFixed(2)}</span>
            </div>
            <div class="flex justify-between text-xxs font-medium text-slate-500">
                <span>Change Returned</span>
                <span class="text-emerald-700 font-bold">Rs. ${balance.toFixed(2)}</span>
            </div>
        `;
    }

    receiptSlipContainer.innerHTML = `
        <div class="bg-slate-50 border border-slate-100 rounded-2xl p-5 space-y-4 font-mono select-none">
            <!-- Receipt Header -->
            <div class="text-center space-y-1">
                <h4 class="text-xs font-black tracking-widest bg-gradient-to-r from-brand-600 to-indigo-600 bg-clip-text text-transparent uppercase">APEXPOS SLIP</h4>
                <p class="text-[9px] text-slate-400 font-medium">TERMINAL #01 &bull; CASHIER #01</p>
                <div class="text-[9px] text-slate-500 pt-1.5 flex flex-col gap-0.5 border-t border-dashed border-slate-200 mt-2">
                    <div class="flex justify-between"><span>ORDER NO:</span><span class="font-bold">#${o.id}</span></div>
                    <div class="flex justify-between"><span>CUSTOMER ID:</span><span>#${o.customerId}</span></div>
                    <div class="flex justify-between"><span>CUSTOMER NAME:</span><span class="font-semibold">${o.customerName}</span></div>
                    <div class="flex justify-between"><span>DATE & TIME:</span><span>${o.dateTime}</span></div>
                </div>
            </div>

            <!-- Receipt Divider -->
            <div class="border-t border-dashed border-slate-200"></div>

            <!-- Itemized list -->
            <div class="space-y-1">
                <p class="text-[9px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Purchased Products</p>
                ${itemsRows}
            </div>

            <!-- Totals -->
            <div class="space-y-1.5 border-t border-dashed border-slate-200 pt-3">
                <div class="flex justify-between text-xxs font-medium text-slate-500">
                    <span>Gross Subtotal</span>
                    <span>Rs. ${subtotal.toFixed(2)}</span>
                </div>
                <div class="flex justify-between text-xxs font-medium text-slate-500">
                    <span>Discount (${discountPercent}%)</span>
                    <span>-Rs. ${discountAmount.toFixed(2)}</span>
                </div>
                <div class="flex justify-between text-xxs font-medium text-slate-500">
                    <span>Sales Tax (10%)</span>
                    <span>Rs. ${taxAmount.toFixed(2)}</span>
                </div>
                ${cashChangeSection}
                <div class="flex justify-between text-xs font-black border-t border-dashed border-slate-200 pt-2 text-slate-900">
                    <span>NET TOTAL</span>
                    <span class="text-brand-600 font-black">Rs. ${netTotal.toFixed(2)}</span>
                </div>
            </div>

            <!-- Footer terms -->
            <div class="text-center text-[9px] text-slate-400 border-t border-dashed border-slate-200 pt-3 mt-4 space-y-0.5">
                <p>Thank you for shopping with ApexPOS!</p>
                <p>Retain receipt for returns up to 14 days.</p>
            </div>
        </div>

        <!-- Print slip button -->
        <button id="btn-print-receipt" class="w-full py-2.5 text-xs font-semibold text-white bg-brand-600 hover:bg-brand-700 rounded-xl shadow-md hover:shadow-lg transition-all duration-200 flex items-center justify-center gap-2">
            <i class="fa-solid fa-print"></i> Print Receipt Slip
        </button>
    `;

    // Bind Print slip button
    document.getElementById('btn-print-receipt').addEventListener('click', () => {
        showToast(`Sending receipt #${o.id} to POS printer...`, 'success');
    });
}

// Toast Feedbacks
function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-semibold shadow-lg border transition-all duration-300 transform translate-y-2 opacity-0`;
    
    let icon = '';
    if (type === 'success') {
        toast.className += ' bg-emerald-50 border-emerald-100 text-emerald-800';
        icon = '<i class="fa-solid fa-circle-check text-emerald-500 text-sm"></i>';
    } else if (type === 'warning') {
        toast.className += ' bg-amber-50 border-amber-100 text-amber-800';
        icon = '<i class="fa-solid fa-triangle-exclamation text-amber-500 text-sm"></i>';
    } else if (type === 'error') {
        toast.className += ' bg-rose-50 border-rose-100 text-rose-800';
        icon = '<i class="fa-solid fa-circle-xmark text-rose-500 text-sm"></i>';
    }

    toast.innerHTML = `${icon} <span>${message}</span>`;
    toastContainer.appendChild(toast);

    setTimeout(() => {
        toast.classList.remove('translate-y-2', 'opacity-0');
    }, 10);

    setTimeout(() => {
        toast.classList.add('translate-y-2', 'opacity-0');
        setTimeout(() => {
            toast.remove();
        }, 300);
    }, 3000);
}
