import { getItems, saveItem, deleteItem } from '../lib/api/item.js';

// Application State
let items = [];
let editingItemId = null;
let searchQuery = '';
let activeCategory = 'All';
let currentPage = 1;
const itemsPerPage = 5;

// DOM Elements
const itemsTableBody = document.getElementById('items-table-body');
const searchInput = document.getElementById('item-search');
const categoryTabs = document.querySelectorAll('.category-tab');
const showingText = document.getElementById('showing-text');
const btnPrev = document.getElementById('btn-prev');
const btnNext = document.getElementById('btn-next');

const itemForm = document.getElementById('item-form');
const itemCodeInput = document.getElementById('item-code');
const itemNameInput = document.getElementById('item-name');
const itemCategorySelect = document.getElementById('item-category');
const itemPriceInput = document.getElementById('item-price');
const itemQtyInput = document.getElementById('item-qty');

const formTitle = document.getElementById('form-title');
const formSubtitle = document.getElementById('form-subtitle');
const btnCancelEdit = document.getElementById('btn-cancel-edit');
const btnReset = document.getElementById('btn-reset');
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
        loadItems();
        setupEventListeners();
        suggestNextItemCode();
    }
});

function loadItems() {
    items = getItems();
    renderItems();
}

function setupEventListeners() {
    // Search input
    searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value.toLowerCase();
        currentPage = 1;
        renderItems();
    });

    // Category Tabs filtering
    categoryTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            // Update active state in tabs
            categoryTabs.forEach(t => {
                t.classList.remove('text-brand-600', 'border-brand-500');
                t.classList.add('text-slate-500', 'hover:text-slate-900', 'border-transparent');
            });
            tab.classList.remove('text-slate-500', 'hover:text-slate-900', 'border-transparent');
            tab.classList.add('text-brand-600', 'border-brand-500');

            activeCategory = tab.getAttribute('data-category');
            currentPage = 1;
            renderItems();
        });
    });

    // Pagination
    btnPrev.addEventListener('click', () => {
        if (currentPage > 1) {
            currentPage--;
            renderItems();
        }
    });

    btnNext.addEventListener('click', () => {
        const totalPages = Math.ceil(getFilteredItems().length / itemsPerPage);
        if (currentPage < totalPages) {
            currentPage++;
            renderItems();
        }
    });

    // Form
    itemForm.addEventListener('submit', handleFormSubmit);
    if (btnReset) {
        btnReset.addEventListener('click', (e) => {
            e.preventDefault();
            exitEditMode();
        });
    }
    btnCancelEdit.addEventListener('click', exitEditMode);
}

// Generate automatic ID suggestor
function suggestNextItemCode() {
    if (editingItemId) return;

    const ids = items.map(i => {
        const num = parseInt(i.id.replace(/[^\d]/g, ''));
        return isNaN(num) ? 0 : num;
    });

    const nextNum = ids.length > 0 ? Math.max(...ids) + 1 : 1;
    const formattedId = 'IT-' + String(nextNum).padStart(3, '0');
    itemCodeInput.value = formattedId;
}

// Filter core logic
function getFilteredItems() {
    return items.filter(item => {
        const matchesSearch = 
            item.id.toLowerCase().includes(searchQuery) ||
            item.name.toLowerCase().includes(searchQuery) ||
            item.category.toLowerCase().includes(searchQuery);

        const matchesCategory = activeCategory === 'All' || item.category === activeCategory;

        return matchesSearch && matchesCategory;
    });
}

// Render dynamic rows
function renderItems() {
    const filtered = getFilteredItems();
    const totalItems = filtered.length;
    const totalPages = Math.ceil(totalItems / itemsPerPage) || 1;

    // Boundary check for current page
    if (currentPage > totalPages) currentPage = totalPages;

    const startIdx = (currentPage - 1) * itemsPerPage;
    const endIdx = Math.min(startIdx + itemsPerPage, totalItems);
    const paginatedItems = filtered.slice(startIdx, endIdx);

    // Update table body
    itemsTableBody.innerHTML = '';

    if (paginatedItems.length === 0) {
        itemsTableBody.innerHTML = `
            <tr>
                <td colspan="6" class="py-8 text-center text-slate-400 font-medium">
                    <div class="flex flex-col items-center justify-center gap-2">
                        <i class="fa-solid fa-boxes-stacked text-2xl text-slate-300"></i>
                        <span>No products found matching filters</span>
                    </div>
                </td>
            </tr>
        `;
        showingText.textContent = 'Showing 0-0 of 0 results';
        btnPrev.disabled = true;
        btnNext.disabled = true;
        return;
    }

    paginatedItems.forEach(item => {
        const row = document.createElement('tr');
        row.className = 'hover:bg-slate-50/50 transition-colors border-b border-slate-100';

        // Stock status determining logic
        let statusBadge = '';
        if (item.qty === 0) {
            statusBadge = '<span class="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-100">Out of Stock</span>';
        } else if (item.qty < 10) {
            statusBadge = '<span class="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-100">Low Stock</span>';
        } else {
            statusBadge = '<span class="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-100">In Stock</span>';
        }

        row.innerHTML = `
            <td class="py-4 px-6 font-bold text-slate-800">#${item.id}</td>
            <td class="py-4 px-6">
                <div class="font-semibold text-slate-900 leading-tight">${item.name}</div>
                <div class="text-[10px] text-slate-400 font-medium">${item.category}</div>
            </td>
            <td class="py-4 px-6 text-center font-bold text-slate-700">${item.qty}</td>
            <td class="py-4 px-6 text-right font-bold text-slate-900">Rs. ${item.price.toFixed(2)}</td>
            <td class="py-4 px-6 text-center">${statusBadge}</td>
            <td class="py-4 px-6 text-right">
                <div class="flex items-center justify-end gap-2">
                    <button class="btn-edit w-8 h-8 rounded-lg border border-slate-200 hover:bg-slate-50 flex items-center justify-center text-slate-500 hover:text-slate-800 transition-all" title="Edit Product" data-id="${item.id}">
                        <i class="fa-regular fa-pen-to-square"></i>
                    </button>
                    <button class="btn-delete w-8 h-8 rounded-lg border border-red-100 hover:bg-red-50 flex items-center justify-center text-red-500 transition-all" title="Delete Product" data-id="${item.id}">
                        <i class="fa-regular fa-trash-can"></i>
                    </button>
                </div>
            </td>
        `;

        // Event hooks
        row.querySelector('.btn-edit').addEventListener('click', () => enterEditMode(item));
        row.querySelector('.btn-delete').addEventListener('click', () => handleDeleteItem(item.id));

        itemsTableBody.appendChild(row);
    });

    // Update Pagination indicators
    showingText.textContent = `Showing ${totalItems > 0 ? startIdx + 1 : 0}-${endIdx} of ${totalItems} results`;
    btnPrev.disabled = currentPage === 1;
    btnNext.disabled = currentPage === totalPages;
}

// Enter Edit Mode
function enterEditMode(item) {
    editingItemId = item.id;

    // Fill Form fields
    itemCodeInput.value = item.id;
    itemCodeInput.disabled = true; // Can't edit item code directly
    itemNameInput.value = item.name;
    itemCategorySelect.value = item.category;
    itemPriceInput.value = item.price;
    itemQtyInput.value = item.qty;

    // Update Form headers
    formTitle.textContent = 'Edit Item Inventory';
    formSubtitle.textContent = `Modifying details for product #${item.id}`;
    btnCancelEdit.classList.remove('hidden');

    // Scroll form into view
    itemForm.scrollIntoView({ behavior: 'smooth' });
}

// Exit Edit Mode
function exitEditMode() {
    editingItemId = null;
    itemCodeInput.disabled = false;
    itemForm.reset();

    // Revert form headers
    formTitle.textContent = 'Manage Item Inventory';
    formSubtitle.textContent = 'Add new items or edit stock values';
    btnCancelEdit.classList.add('hidden');
    suggestNextItemCode();
}

// Form Handlers
function handleFormSubmit(e) {
    e.preventDefault();

    const id = itemCodeInput.value.trim().toUpperCase().replace('#', '');
    const name = itemNameInput.value.trim();
    const category = itemCategorySelect.value;
    const price = parseFloat(itemPriceInput.value);
    const qty = parseInt(itemQtyInput.value);

    // Basic Validation
    if (!id || !name || !category || isNaN(price) || isNaN(qty)) {
        showToast('Please fill in all fields with valid data.', 'error');
        return;
    }

    if (price < 0 || qty < 0) {
        showToast('Price and Quantity cannot be negative.', 'error');
        return;
    }

    // Check duplicate ID (only when creating new)
    if (!editingItemId) {
        const idExists = items.some(i => i.id === id);
        if (idExists) {
            showToast(`Product code #${id} already exists. Please choose another.`, 'error');
            return;
        }
    }

    const itemData = { id, name, category, price, qty };

    // Save to storage
    saveItem(itemData);

    showToast(
        editingItemId 
            ? `Inventory item #${id} updated successfully!` 
            : `Product #${id} added to inventory successfully!`, 
        'success'
    );

    // Refresh data and exit edit mode
    exitEditMode();
    loadItems();
}

// Delete Handler
function handleDeleteItem(id) {
    if (confirm(`Are you sure you want to delete product #${id}?`)) {
        deleteItem(id);
        showToast(`Product #${id} removed from inventory.`, 'warning');
        if (editingItemId === id) {
            exitEditMode();
        }
        loadItems();
    }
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
