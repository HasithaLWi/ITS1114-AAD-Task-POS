import { getItems } from '../lib/api/item.js';
import { getCustomers } from '../lib/api/customer.js';
import { placeOrder, getOrders } from '../lib/api/order.js';

// POS Application State
let products = [];
let customers = [];
let cart = [];
let searchQuery = '';
let activeCategory = 'All';
let selectedMethod = 'Cash';
let currentOrderId = '';

// DOM Elements
const productsGrid = document.getElementById('pos-products-grid');
const searchInput = document.getElementById('pos-search');
const categoryTabs = document.querySelectorAll('.pos-category-tab');
const customerSelect = document.getElementById('pos-customer-select');
const cartItemsContainer = document.getElementById('pos-cart-items');
const orderIdSpan = document.getElementById('pos-order-id');

const subtotalSpan = document.getElementById('summary-subtotal');
const discountInput = document.getElementById('summary-discount');
const taxSpan = document.getElementById('summary-tax');
const netTotalSpan = document.getElementById('summary-net-total');

const payMethodTabs = document.querySelectorAll('.pay-method-tab');
const cashReceivedInput = document.getElementById('cash-received');
const balanceReturnDiv = document.getElementById('balance-return');

const btnClearCart = document.getElementById('btn-clear-cart');
const btnCheckout = document.getElementById('btn-checkout');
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

// Init
document.addEventListener('DOMContentLoaded', () => {
    if (checkAuth()) {
        loadData();
        setupEventListeners();
        generateNextOrderId();
        updateCartUI();
    }
});

function loadData() {
    products = getItems();
    customers = getCustomers();
    
    // Populate customers select
    customerSelect.innerHTML = '';
    if (customers.length === 0) {
        customerSelect.innerHTML = '<option value="">No Customers (Walk-in)</option>';
    } else {
        customers.forEach(c => {
            const option = document.createElement('option');
            option.value = c.id;
            option.textContent = `${c.name} (#${c.id}) - ${c.phone}`;
            customerSelect.appendChild(option);
        });
    }

    renderProducts();
}

function setupEventListeners() {
    // Search
    searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value.toLowerCase();
        renderProducts();
    });

    // Category Tabs click
    categoryTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            categoryTabs.forEach(t => {
                t.classList.remove('bg-brand-600', 'text-white', 'shadow', 'shadow-brand-100');
                t.classList.add('bg-slate-50', 'border', 'border-slate-200', 'hover:bg-slate-100');
            });
            tab.classList.remove('bg-slate-50', 'border', 'border-slate-200', 'hover:bg-slate-100');
            tab.classList.add('bg-brand-600', 'text-white', 'shadow', 'shadow-brand-100');

            activeCategory = tab.getAttribute('data-category');
            renderProducts();
        });
    });

    // Cart actions
    btnClearCart.addEventListener('click', () => {
        cart = [];
        updateCartUI();
        showToast('Cart cleared', 'warning');
    });

    discountInput.addEventListener('input', () => {
        let val = parseInt(discountInput.value);
        if (isNaN(val) || val < 0) discountInput.value = 0;
        if (val > 100) discountInput.value = 100;
        updateCartUI();
    });

    cashReceivedInput.addEventListener('input', () => {
        calculateBalance();
    });

    // Payment method tabs
    payMethodTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            payMethodTabs.forEach(t => {
                t.classList.remove('bg-brand-50', 'text-brand-600');
                t.classList.add('hover:text-slate-800');
            });
            tab.classList.add('bg-brand-50', 'text-brand-600');
            tab.classList.remove('hover:text-slate-800');

            selectedMethod = tab.getAttribute('data-method');
            
            if (selectedMethod === 'Cash') {
                cashReceivedInput.disabled = false;
                cashReceivedInput.value = '0.00';
            } else {
                cashReceivedInput.disabled = true;
                const netTotal = parseFloat(netTotalSpan.textContent.replace('$', ''));
                cashReceivedInput.value = netTotal.toFixed(2);
            }
            calculateBalance();
        });
    });

    // Checkout Form submit
    btnCheckout.addEventListener('click', handleCheckout);
}

function generateNextOrderId() {
    const orders = getOrders();
    const ids = orders.map(o => {
        const num = parseInt(o.id.replace(/[^\d]/g, ''));
        return isNaN(num) ? 0 : num;
    });

    const nextNum = ids.length > 0 ? Math.max(...ids) + 1 : 9001;
    currentOrderId = 'ORD-' + nextNum;
    orderIdSpan.textContent = `Order ID: #${currentOrderId}`;
}

// Render product picker items
function renderProducts() {
    productsGrid.innerHTML = '';

    const filtered = products.filter(p => {
        const matchesSearch = p.id.toLowerCase().includes(searchQuery) || p.name.toLowerCase().includes(searchQuery);
        const matchesCategory = activeCategory === 'All' || p.category === activeCategory;
        return matchesSearch && matchesCategory;
    });

    if (filtered.length === 0) {
        productsGrid.innerHTML = `
            <div class="col-span-full py-8 text-center text-slate-400 font-medium">
                <i class="fa-solid fa-store-slash text-2xl text-slate-300 mb-2"></i>
                <p>No inventory items found</p>
            </div>
        `;
        return;
    }

    filtered.forEach(p => {
        const card = document.createElement('div');
        
        if (p.qty === 0) {
            // Out of stock card layout
            card.className = 'bg-white border border-slate-100 opacity-60 rounded-2xl p-4 shadow-sm flex flex-col justify-between cursor-not-allowed';
            card.innerHTML = `
                <div class="space-y-3">
                    <div class="flex justify-between items-start">
                        <span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 uppercase tracking-wider">#${p.id}</span>
                        <span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-50 text-rose-700">Out of Stock</span>
                    </div>
                    <div>
                        <h3 class="text-xs font-bold text-slate-600">${p.name}</h3>
                        <p class="text-[10px] text-slate-400 mt-0.5">${p.category}</p>
                    </div>
                </div>
                <div class="flex justify-between items-center pt-4 mt-4 border-t border-slate-50">
                    <span class="text-sm font-extrabold text-slate-500">Rs. ${p.price.toFixed(2)}</span>
                    <button class="w-8 h-8 rounded-lg bg-slate-100 text-slate-400 flex items-center justify-center cursor-not-allowed" disabled>
                        <i class="fa-solid fa-ban text-xs"></i>
                    </button>
                </div>
            `;
        } else {
            // In stock or Low stock layout
            const isLow = p.qty < 10;
            const stockBadge = isLow
                ? `<span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700">Low Stock: ${p.qty}</span>`
                : `<span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700">In Stock: ${p.qty}</span>`;

            card.className = 'bg-white border border-slate-100 hover:border-brand-200 rounded-2xl p-4 shadow-sm hover:shadow-md transition-all duration-200 flex flex-col justify-between cursor-pointer group';
            card.innerHTML = `
                <div class="space-y-3">
                    <div class="flex justify-between items-start">
                        <span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 uppercase tracking-wider">#${p.id}</span>
                        ${stockBadge}
                    </div>
                    <div>
                        <h3 class="text-xs font-bold text-slate-800 group-hover:text-brand-600 transition-colors">${p.name}</h3>
                        <p class="text-[10px] text-slate-400 mt-0.5">${p.category}</p>
                    </div>
                </div>
                <div class="flex justify-between items-center pt-4 mt-4 border-t border-slate-50">
                    <span class="text-sm font-extrabold text-slate-900">Rs. ${p.price.toFixed(2)}</span>
                    <button class="btn-add-to-cart w-8 h-8 rounded-lg bg-brand-50 group-hover:bg-brand-600 text-brand-600 group-hover:text-white flex items-center justify-center transition-all duration-200">
                        <i class="fa-solid fa-plus text-xs"></i>
                    </button>
                </div>
            `;

            // Click card/plus to add item
            card.addEventListener('click', (e) => {
                // If clicked directly or via plus button
                addToCart(p);
            });
        }

        productsGrid.appendChild(card);
    });
}

function addToCart(product) {
    const existing = cart.find(item => item.itemId === product.id);
    
    // Check quantity limit in db
    if (existing) {
        if (existing.qty >= product.qty) {
            showToast(`Cannot add more. Only ${product.qty} items available in stock.`, 'error');
            return;
        }
        existing.qty++;
    } else {
        cart.push({
            itemId: product.id,
            name: product.name,
            price: product.price,
            qty: 1
        });
    }

    updateCartUI();
}

function updateCartQuantity(itemId, increment) {
    const item = cart.find(i => i.itemId === itemId);
    if (!item) return;

    const dbProduct = products.find(p => p.id === itemId);
    if (!dbProduct) return;

    if (increment > 0) {
        if (item.qty >= dbProduct.qty) {
            showToast(`Only ${dbProduct.qty} items available in stock.`, 'error');
            return;
        }
        item.qty++;
    } else {
        item.qty--;
        if (item.qty <= 0) {
            cart = cart.filter(i => i.itemId !== itemId);
        }
    }

    updateCartUI();
}

function removeFromCart(itemId) {
    cart = cart.filter(item => item.itemId !== itemId);
    updateCartUI();
    showToast('Item removed from cart', 'warning');
}

// Render shopping slip and calculate billing values
function updateCartUI() {
    cartItemsContainer.innerHTML = '';

    if (cart.length === 0) {
        cartItemsContainer.innerHTML = `
            <div class="h-32 flex flex-col items-center justify-center text-slate-400 text-xxs font-medium gap-2">
                <i class="fa-solid fa-basket-shopping text-2xl text-slate-200"></i>
                <span>Cart is empty. Click items to build slip.</span>
            </div>
        `;
        subtotalSpan.textContent = '$0.00';
        taxSpan.textContent = '$0.00';
        netTotalSpan.textContent = '$0.00';
        balanceReturnDiv.textContent = '$0.00';
        cashReceivedInput.value = '0.00';
        return;
    }

    let subtotal = 0;

    cart.forEach(item => {
        const totalLine = item.price * item.qty;
        subtotal += totalLine;

        const row = document.createElement('div');
        row.className = 'flex items-center justify-between text-xs pb-3 border-b border-slate-50';
        row.innerHTML = `
            <div class="space-y-0.5">
                <p class="font-bold text-slate-800">${item.name}</p>
                <p class="text-[10px] text-slate-400 font-medium">Rs. ${item.price.toFixed(2)} each</p>
            </div>
            <div class="flex items-center gap-3">
                <div class="flex items-center border border-slate-200 bg-slate-50 rounded-lg p-0.5">
                    <button class="btn-dec w-6 h-6 flex items-center justify-center font-bold text-slate-500 hover:bg-white rounded">-</button>
                    <span class="w-6 text-center font-bold text-slate-700">${item.qty}</span>
                    <button class="btn-inc w-6 h-6 flex items-center justify-center font-bold text-slate-500 hover:bg-white rounded">+</button>
                </div>
                <span class="font-bold text-slate-900 w-16 text-right">Rs. ${totalLine.toFixed(2)}</span>
                <button class="btn-del text-slate-300 hover:text-rose-500 transition-colors"><i class="fa-regular fa-trash-can"></i></button>
            </div>
        `;

        row.querySelector('.btn-dec').addEventListener('click', () => updateCartQuantity(item.itemId, -1));
        row.querySelector('.btn-inc').addEventListener('click', () => updateCartQuantity(item.itemId, 1));
        row.querySelector('.btn-del').addEventListener('click', () => removeFromCart(item.itemId));

        cartItemsContainer.appendChild(row);
    });

    // Calc totals
    const discountPercent = parseInt(discountInput.value) || 0;
    const discountAmount = subtotal * (discountPercent / 100);
    const taxableAmount = subtotal - discountAmount;
    
    // Tax at 10%
    const taxAmount = taxableAmount * 0.10;
    const netTotal = taxableAmount + taxAmount;

    subtotalSpan.textContent = `Rs. ${subtotal.toFixed(2)}`;
    taxSpan.textContent = `Rs. ${taxAmount.toFixed(2)}`;
    netTotalSpan.textContent = `Rs. ${netTotal.toFixed(2)}`;

    // Sync payment inputs
    if (selectedMethod !== 'Cash') {
        cashReceivedInput.value = netTotal.toFixed(2);
    }
    calculateBalance();
}

function calculateBalance() {
    const netTotal = parseFloat(netTotalSpan.textContent.replace(/[^\d.]/g, '')) || 0;
    const cash = parseFloat(cashReceivedInput.value) || 0;

    const balance = cash - netTotal;
    if (balance > 0) {
        balanceReturnDiv.textContent = `Rs. ${balance.toFixed(2)}`;
        balanceReturnDiv.classList.remove('text-rose-600');
        balanceReturnDiv.classList.add('text-emerald-700');
    } else if (balance < 0) {
        balanceReturnDiv.textContent = `Rs. ${balance.toFixed(2)}`;
        balanceReturnDiv.classList.remove('text-emerald-700');
        balanceReturnDiv.classList.add('text-rose-600');
    } else {
        balanceReturnDiv.textContent = 'Rs. 0.00';
        balanceReturnDiv.classList.remove('text-rose-600', 'text-emerald-700');
        balanceReturnDiv.classList.add('text-slate-700');
    }
}

// Checkout Form Submission
function handleCheckout() {
    if (cart.length === 0) {
        showToast('Cart is empty. Please add products to check out.', 'error');
        return;
    }

    const customerId = customerSelect.value;
    if (!customerId) {
        showToast('Please select a customer profile.', 'error');
        return;
    }

    const customerObj = customers.find(c => c.id === customerId);
    const customerName = customerObj ? customerObj.name : 'Walk-in Customer';

    const netTotal = parseFloat(netTotalSpan.textContent.replace('$', ''));
    const cashReceived = parseFloat(cashReceivedInput.value) || 0;

    // Check cash limits
    if (selectedMethod === 'Cash' && cashReceived < netTotal) {
        showToast('Cash received is less than the net total.', 'error');
        return;
    }

    // Prepare checkout transaction object
    const now = new Date();
    const orderData = {
        id: currentOrderId,
        customerId: customerId,
        customerName: customerName,
        dateTime: formatDateTime(now),
        timestamp: Date.now(),
        total: netTotal,
        method: selectedMethod,
        status: 'Completed',
        items: cart
    };

    // Save and Deduct
    placeOrder(orderData);

    showToast(`Order #${currentOrderId} completed successfully!`, 'success');

    // Reset checkout states
    cart = [];
    discountInput.value = 0;
    
    // Reload items and render updated stock limits
    loadData();
    generateNextOrderId();
    updateCartUI();
}

function formatDateTime(date) {
    // Return format like "Today, 02:40 PM" or "Yesterday, 04:30 PM" or "19 July, 05:40 PM"
    const options = { hour: '2-digit', minute: '2-digit', hour12: true };
    const timeStr = date.toLocaleTimeString('en-US', options);
    
    // Simple today format
    return `Today, ${timeStr}`;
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
