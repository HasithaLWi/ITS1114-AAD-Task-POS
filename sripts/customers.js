import { getCustomers, saveCustomer, deleteCustomer } from '../lib/api/customer.js';

// Application State
let customers = [];
let editingCustomerId = null;
let searchQuery = '';
let currentPage = 1;
const itemsPerPage = 5;

// DOM Elements
const customersTableBody = document.getElementById('customers-table-body');
const searchInput = document.getElementById('customer-search');
const showingText = document.getElementById('showing-text');
const btnPrev = document.getElementById('btn-prev');
const btnNext = document.getElementById('btn-next');

const customerForm = document.getElementById('customer-form');
const custIdInput = document.getElementById('cust-id');
const custNameInput = document.getElementById('cust-name');
const custPhoneInput = document.getElementById('cust-phone');
const custAddressInput = document.getElementById('cust-address');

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
        loadCustomers();
        setupEventListeners();
        suggestNextCustomerId();
    }
});

function loadCustomers() {
    customers = getCustomers();
    renderCustomers();
}

function setupEventListeners() {
    // Search input
    searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value.toLowerCase();
        currentPage = 1;
        renderCustomers();
    });

    // Pagination buttons
    btnPrev.addEventListener('click', () => {
        if (currentPage > 1) {
            currentPage--;
            renderCustomers();
        }
    });

    btnNext.addEventListener('click', () => {
        const totalPages = Math.ceil(getFilteredCustomers().length / itemsPerPage);
        if (currentPage < totalPages) {
            currentPage++;
            renderCustomers();
        }
    });

    // Form submit / clear
    customerForm.addEventListener('submit', handleFormSubmit);
    if (btnReset) {
        btnReset.addEventListener('click', (e) => {
            e.preventDefault();
            exitEditMode();
        });
    }
    btnCancelEdit.addEventListener('click', exitEditMode);
}

// Generate automatic ID suggestor
function suggestNextCustomerId() {
    if (editingCustomerId) return;

    const ids = customers.map(c => {
        const num = parseInt(c.id.replace(/[^\d]/g, ''));
        return isNaN(num) ? 0 : num;
    });

    const nextNum = ids.length > 0 ? Math.max(...ids) + 1 : 1;
    const formattedId = 'C' + String(nextNum).padStart(3, '0');
    custIdInput.value = formattedId;
}

// Filter core logic
function getFilteredCustomers() {
    return customers.filter(c => {
        return c.id.toLowerCase().includes(searchQuery) ||
               c.name.toLowerCase().includes(searchQuery) ||
               c.phone.toLowerCase().includes(searchQuery) ||
               c.address.toLowerCase().includes(searchQuery);
    });
}

// Render dynamic rows
function renderCustomers() {
    const filtered = getFilteredCustomers();
    const totalItems = filtered.length;
    const totalPages = Math.ceil(totalItems / itemsPerPage) || 1;

    // Boundary check for current page
    if (currentPage > totalPages) currentPage = totalPages;

    const startIdx = (currentPage - 1) * itemsPerPage;
    const endIdx = Math.min(startIdx + itemsPerPage, totalItems);
    const paginatedCustomers = filtered.slice(startIdx, endIdx);

    // Update table body
    customersTableBody.innerHTML = '';

    if (paginatedCustomers.length === 0) {
        customersTableBody.innerHTML = `
            <tr>
                <td colspan="5" class="py-8 text-center text-slate-400 font-medium">
                    <div class="flex flex-col items-center justify-center gap-2">
                        <i class="fa-solid fa-users-slash text-2xl text-slate-300"></i>
                        <span>No customers found matching search</span>
                    </div>
                </td>
            </tr>
        `;
        showingText.textContent = 'Showing 0-0 of 0 results';
        btnPrev.disabled = true;
        btnNext.disabled = true;
        return;
    }

    paginatedCustomers.forEach(customer => {
        const row = document.createElement('tr');
        row.className = 'hover:bg-slate-50/50 transition-colors';

        row.innerHTML = `
            <td class="py-4 px-6 font-bold text-slate-800">#${customer.id}</td>
            <td class="py-4 px-6 font-semibold text-slate-900">${customer.name}</td>
            <td class="py-4 px-6 text-slate-500">${customer.phone}</td>
            <td class="py-4 px-6 text-slate-500">${customer.address}</td>
            <td class="py-4 px-6 text-right">
                <div class="flex items-center justify-end gap-2">
                    <button class="btn-edit w-8 h-8 rounded-lg border border-slate-200 hover:bg-slate-50 flex items-center justify-center text-slate-500 hover:text-slate-800 transition-all" title="Edit" data-id="${customer.id}">
                        <i class="fa-regular fa-pen-to-square"></i>
                    </button>
                    <button class="btn-delete w-8 h-8 rounded-lg border border-red-100 hover:bg-red-50 flex items-center justify-center text-red-500 transition-all" title="Delete" data-id="${customer.id}">
                        <i class="fa-regular fa-trash-can"></i>
                    </button>
                </div>
            </td>
        `;

        // Event hooks
        row.querySelector('.btn-edit').addEventListener('click', () => enterEditMode(customer));
        row.querySelector('.btn-delete').addEventListener('click', () => handleDeleteCustomer(customer.id));

        customersTableBody.appendChild(row);
    });

    // Update Pagination Texts & states
    showingText.textContent = `Showing ${totalItems > 0 ? startIdx + 1 : 0}-${endIdx} of ${totalItems} results`;
    btnPrev.disabled = currentPage === 1;
    btnNext.disabled = currentPage === totalPages;
}

// Enter Edit Mode
function enterEditMode(customer) {
    editingCustomerId = customer.id;

    // Fill Form fields
    custIdInput.value = customer.id;
    custIdInput.disabled = true; // Can't change ID during edit
    custNameInput.value = customer.name;
    custPhoneInput.value = customer.phone;
    custAddressInput.value = customer.address;

    // Update Form headers
    formTitle.textContent = 'Edit Customer Profile';
    formSubtitle.textContent = `Modifying details for customer #${customer.id}`;
    btnCancelEdit.classList.remove('hidden');

    // Scroll form into view if responsive layout pushes it down
    customerForm.scrollIntoView({ behavior: 'smooth' });
}

// Exit Edit Mode
function exitEditMode() {
    editingCustomerId = null;
    custIdInput.disabled = false;
    customerForm.reset();

    // Revert form headers
    formTitle.textContent = 'Manage Customer Profile';
    formSubtitle.textContent = 'Fill in details to save or update in database';
    btnCancelEdit.classList.add('hidden');
    suggestNextCustomerId();
}

// Form Handlers
function handleFormSubmit(e) {
    e.preventDefault();

    const id = custIdInput.value.trim().toUpperCase().replace('#', '');
    const name = custNameInput.value.trim();
    const phone = custPhoneInput.value.trim();
    const address = custAddressInput.value.trim();

    // Basic Validation
    if (!id || !name || !phone || !address) {
        showToast('Please fill in all fields.', 'error');
        return;
    }

    // Check duplicate ID (only when creating new)
    if (!editingCustomerId) {
        const idExists = customers.some(c => c.id === id);
        if (idExists) {
            showToast(`Customer ID #${id} already exists. Please choose another.`, 'error');
            return;
        }
    }

    const customerData = { id, name, phone, address };

    // Save to storage
    saveCustomer(customerData);

    showToast(
        editingCustomerId 
            ? `Customer profile #${id} updated successfully!` 
            : `Customer #${id} registered successfully!`, 
        'success'
    );

    // Refresh data and exit edit mode / clear form
    exitEditMode();
    loadCustomers();
}

// Delete Handler
function handleDeleteCustomer(id) {
    if (confirm(`Are you sure you want to delete customer #${id}?`)) {
        deleteCustomer(id);
        showToast(`Customer #${id} deleted successfully.`, 'warning');
        if (editingCustomerId === id) {
            exitEditMode();
        }
        loadCustomers();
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
