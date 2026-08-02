import { getUsers, saveUser, deleteUser, getUserByName } from '../lib/api/user.js';

// Application State
let users = [];
let filteredUsers = users;
let editingUser = {};
let editingUserId = null;
let searchQuery = '';
let roleFilter = 'All';
let statusFilter = 'All';
let currentPage = 1;
const itemsPerPage = 5;

// DOM Elements
const usersTableBody = document.getElementById('users-table-body');
const searchInput = document.getElementById('user-search');
const filterRole = document.getElementById('filter-role');
const filterStatus = document.getElementById('filter-status');
const showingText = document.getElementById('showing-text');
const btnPrev = document.getElementById('btn-prev');
const btnNext = document.getElementById('btn-next');

const userForm = document.getElementById('user-form');
const userIdInput = document.getElementById('user-id');
const userFullNameInput = document.getElementById('user-fullname');
const userUsernameInput = document.getElementById('user-username');
const userEmailInput = document.getElementById('user-email');
const userPasswordInput = document.getElementById('user-password');
const userRoleSelect = document.getElementById('user-role');
const userStatusSelect = document.getElementById('user-status');

const formTitle = document.getElementById('form-title');
const formSubtitle = document.getElementById('form-subtitle');
const btnCancelEdit = document.getElementById('btn-cancel-edit');
const btnReset = document.getElementById('btn-reset');
const btnTogglePassword = document.getElementById('btn-toggle-password');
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
    if (roleEl) roleEl.textContent = currentUser.role || currentUser.userRoles;

    return currentUser;
}

// Initialize Page
document.addEventListener('DOMContentLoaded', () => {
    if (checkAuth()) {
        loadUsers();
        setupEventListeners();
    }
});

async function loadUsers() {
    users = await getUsers();
    filteredUsers = users;
    renderUsers();
    suggestNextUserId();

}

function setupEventListeners() {
    // Search & Filter
    searchInput.addEventListener('input', async (e) => {
        searchQuery = e.target.value.toLowerCase();
        currentPage = 1;
        let data = await getUserByName(searchQuery);
        searchQuery === '' ? filteredUsers = await getUsers() : filteredUsers = data;
        renderUsers();
    });

    filterRole.addEventListener('change', async (e) => {
        roleFilter = e.target.value;
        currentPage = 1;
        renderUsers();
    });

    filterStatus.addEventListener('change', (e) => {
        statusFilter = e.target.value;
        currentPage = 1;
        renderUsers();
    });

    // Pagination
    btnPrev.addEventListener('click', () => {
        if (currentPage > 1) {
            currentPage--;
            renderUsers();
        }
    });

    btnNext.addEventListener('click', () => {
        const totalPages = Math.ceil(getFilteredUsers().length / itemsPerPage);
        if (currentPage < totalPages) {
            currentPage++;
            renderUsers();
        }
    });

    // Form Events
    userForm.addEventListener('submit', handleFormSubmit);
    if (btnReset) {
        btnReset.addEventListener('click', (e) => {
            e.preventDefault();
            exitEditMode();
        });
    }
    btnCancelEdit.addEventListener('click', exitEditMode);

    // Toggle Password Visibility
    btnTogglePassword.addEventListener('click', () => {
        const type = userPasswordInput.getAttribute('type') === 'password' ? 'text' : 'password';
        userPasswordInput.setAttribute('type', type);
        const icon = btnTogglePassword.querySelector('i');
        if (type === 'text') {
            icon.classList.remove('fa-eye');
            icon.classList.add('fa-eye-slash');
        } else {
            icon.classList.remove('fa-eye-slash');
            icon.classList.add('fa-eye');
        }
    });
}

// Generate automatic ID
function suggestNextUserId() {
    if (editingUserId) return;

    const ids = users.map(u => {
        const uId = u.userId;
        const num = parseInt(String(uId || '').replace(/[^\d]/g, ''));
        return isNaN(uId) ? 0 : uId;
    });

    const nextNum = ids.length > 0 ? Math.max(...ids) + 1 : 1;
    const formattedId = 'U' + String(nextNum).padStart(3, '0');
    userIdInput.value = nextNum;
}

// Filter core logic
// function getFilteredUsers() {
//     return users.filter(user => {
//         // Search matches
//         const matchesSearch =
//             String(user.userId || '').toLowerCase().includes(searchQuery) ||
//             String(user.name || '').toLowerCase().includes(searchQuery) ||
//             String(user.userName || '').toLowerCase().includes(searchQuery) ||
//             String(user.emailAddress || '').toLowerCase().includes(searchQuery);

//         // Filters match
//         const matchesRole = roleFilter === 'All' || user.userRoles === roleFilter;
//         const matchesStatus = statusFilter === 'All' || user.status === statusFilter;

//         return matchesSearch && matchesRole && matchesStatus;
//     });
// }

function getFilteredUsers() {
    return filteredUsers.filter(user => {

        // Filters match
        const matchesRole = roleFilter === 'All' || user.userRoles === roleFilter;
        const matchesStatus = statusFilter === 'All' || user.status === statusFilter;

        return matchesRole && matchesStatus;
    });
}

// Render dynamic rows
function renderUsers() {
    const filtered = getFilteredUsers();
    const totalItems = filtered.length;
    const totalPages = Math.ceil(totalItems / itemsPerPage) || 1;

    // Boundary check for current page
    if (currentPage > totalPages) currentPage = totalPages;

    const startIdx = (currentPage - 1) * itemsPerPage;
    const endIdx = Math.min(startIdx + itemsPerPage, totalItems);
    const paginatedUsers = filtered.slice(startIdx, endIdx);

    // Update table body
    usersTableBody.innerHTML = '';

    if (paginatedUsers.length === 0) {
        usersTableBody.innerHTML = `
            <tr>
                <td colspan="6" class="py-8 text-center text-slate-400 font-medium">
                    <div class="flex flex-col items-center justify-center gap-2">
                        <i class="fa-solid fa-users-slash text-2xl text-slate-300"></i>
                        <span>No users found matching filters</span>
                    </div>
                </td>
            </tr>
        `;
        showingText.textContent = 'Showing 0-0 of 0 results';
        btnPrev.disabled = true;
        btnNext.disabled = true;
        return;
    }

    paginatedUsers.forEach(user => {
        const row = document.createElement('tr');
        row.className = 'hover:bg-slate-50/50 transition-colors border-b border-slate-100';

        // Badge colors based on status and role
        const statusBadgeClass = user.status === 'Active'
            ? 'bg-emerald-50 text-emerald-700'
            : 'bg-slate-100 text-slate-600';

        const roleBadgeClass = user.userRoles === 'Admin'
            ? 'bg-purple-50 text-purple-700 border-purple-100'
            : user.userRoles === 'Manager'
                ? 'bg-indigo-50 text-indigo-700 border-indigo-100'
                : 'bg-sky-50 text-sky-700 border-sky-100';

        // Display first initials for profile avatar mock
        const initials = user.name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();

        row.innerHTML = `
            <td class="py-4 px-6 font-bold text-slate-800">${user.userId}</td>
            <td class="py-4 px-6">
                <div class="flex items-center gap-3">
                    <div class="w-8 h-8 rounded-lg bg-brand-100 text-brand-700 flex items-center justify-center font-bold text-xs">
                        ${initials}
                    </div>
                    <div>
                        <p class="font-semibold text-slate-900 leading-tight">${user.name}</p>
                        <p class="text-xxs text-slate-400">@${user.username}</p>
                    </div>
                </div>
            </td>
            <td class="py-4 px-6 text-slate-500 font-medium">${user.emailAddress}</td>
            <td class="py-4 px-6">
                <span class="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold border ${roleBadgeClass}">
                    ${user.userRoles}
                </span>
            </td>
            <td class="py-4 px-6">
                <span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${statusBadgeClass}">
                    ${user.status === 'Active' ? '<span class="w-1 h-1 rounded-full bg-emerald-500 animate-ping"></span>' : ''}
                    ${user.status}
                </span>
            </td>
            <td class="py-4 px-6 text-right">
                <div class="flex items-center justify-end gap-2">
                    <button class="btn-edit w-8 h-8 rounded-lg border border-slate-200 hover:bg-slate-50 flex items-center justify-center text-slate-500 hover:text-slate-800 transition-all" title="Edit User" data-id="${user.userId}">
                        <i class="fa-regular fa-pen-to-square"></i>
                    </button>
                    <button class="btn-delete w-8 h-8 rounded-lg border border-red-100 hover:bg-red-50 flex items-center justify-center text-red-500 transition-all" title="Delete User" data-id="${user.userId}">
                        <i class="fa-regular fa-trash-can"></i>
                    </button>
                </div>
            </td>
        `;

        // Event listener hooks
        row.querySelector('.btn-edit').addEventListener('click', () => enterEditMode(user));
        row.querySelector('.btn-delete').addEventListener('click', () => handleDeleteUser(user.userId));

        usersTableBody.appendChild(row);
    });

    // Update Pagination Texts & states
    showingText.textContent = `Showing ${startIdx + 1}-${endIdx} of ${totalItems} results`;
    btnPrev.disabled = currentPage === 1;
    btnNext.disabled = currentPage === totalPages;
}

// Enter Edit Mode
function enterEditMode(user) {
    editingUserId = user.userId;

    // const editingUser = {};



    $.ajax({
        url: `http://localhost:8080/v1/user/${user.userId}`,
        method: 'GET',
        headers: {
            'Authorization': 'Bearer ' + sessionStorage.getItem('JWT-TOKEN')
        },
        contentType: 'application/json',
        success: function (response) {
            console.log('Fetched user details:', response);
            editingUser = response.body;
            // Fill Form fields
            userIdInput.value = editingUser.userId;
            userIdInput.disabled = true; // Can't change ID during edit
            userFullNameInput.value = editingUser.name;
            userUsernameInput.value = editingUser.username;
            userEmailInput.value = editingUser.emailAddress;
            userPasswordInput.value = editingUser.password;
            userRoleSelect.value = editingUser.userRoles;
            userStatusSelect.value = editingUser.status;
        },
        error: function (error) {
            console.log('Error fetching user details:', error);
        }
    });



    // Update Form headers
    formTitle.textContent = 'Edit User Profile';
    formSubtitle.textContent = `Modifying details for user ${editingUser.userId}`;
    btnCancelEdit.classList.remove('hidden');

    // Scroll form into view if responsive layout pushes it down
    userForm.scrollIntoView({ behavior: 'smooth' });



}

// Exit Edit Mode
function exitEditMode() {
    editingUserId = null;
    userIdInput.disabled = false;
    userForm.reset();

    // Revert form headers
    formTitle.textContent = 'Manage User Profile';
    formSubtitle.textContent = 'Fill in details to save or update in database';
    btnCancelEdit.classList.add('hidden');
    suggestNextUserId();
}

// Form Handlers
async function handleFormSubmit(e) {
    e.preventDefault();

    const id = userIdInput.value.trim().toUpperCase();
    const name = userFullNameInput.value.trim();
    const username = userUsernameInput.value.trim();
    const email = userEmailInput.value.trim();
    const password = userPasswordInput.value;
    const role = userRoleSelect.value;
    const status = userStatusSelect.value;

    // Basic Validation
    if (!id || !name || !username || !email || !password) {
        showToast('Please fill in all required fields.', 'error');
        return;
    }

    // Check duplicate ID (only when creating new)
    if (!editingUserId) {
        const idExists = users.some(u => String(u.userId) === id);
        if (idExists) {
            showToast(`User ID ${id} already exists. Please choose another.`, 'error');
            return;
        }

        const usernameExists = users.some(u => u.userName === username);
        if (usernameExists) {
            showToast(`Username @${username} is already taken.`, 'error');
            return;
        }
    } else {
        // Editing: check duplicate username for *other* users
        const usernameExists = users.some(u => u.userName === username && String(u.userId) !== String(editingUserId));
        if (usernameExists) {
            showToast(`Username @${username} is already taken.`, 'error');
            return;
        }
    }

    const userObj = {
        name: name,
        username: username,
        emailAddress: email,
        password: password,
        userRoles: role,
        status: status
    };

    console.log(userObj);

    if (editingUserId) {

        userObj.userId = editingUserId; // Ensure ID is included for update
        $.ajax({
            url: `http://localhost:8080/v1/user/update`,
            method: 'PUT',
            headers: {
                'Authorization': 'Bearer ' + sessionStorage.getItem('JWT-TOKEN')
            },
            contentType: 'application/json',
            data: JSON.stringify(userObj),
            success: function (response) {
                console.log('User updated successfully:', response);
            },
            error: function (error) {
                console.log('Error updating user:', error);
            }
        });


    } else {

        // Save to storage
        await saveUser(userObj);
    }

    showToast(
        editingUserId
            ? `User profile ${id} updated successfully!`
            : `User ${id} registered successfully!`,
        'success'
    );

    // Refresh data and exit edit mode / clear form
    exitEditMode();
    loadUsers();
}

// Delete Handler
async function handleDeleteUser(id) {
    if (confirm(`Are you sure you want to delete user ${id}? This action cannot be undone.`)) {
        await deleteUser(id);
        showToast(`User ${id} has been deleted from database.`, 'warning');
        if (editingUserId === id) {
            exitEditMode();
        }
        loadUsers();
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

    // Trigger animation frame
    setTimeout(() => {
        toast.classList.remove('translate-y-2', 'opacity-0');
    }, 10);

    // Auto dismiss
    setTimeout(() => {
        toast.classList.add('translate-y-2', 'opacity-0');
        setTimeout(() => {
            toast.remove();
        }, 300);
    }, 3000);
}
