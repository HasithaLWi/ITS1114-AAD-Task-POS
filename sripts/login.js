import { getUsers } from '../lib/api/user.js';

// DOM Elements
const loginForm = document.getElementById('login-form');
const usernameInput = document.getElementById('username');
const passwordInput = document.getElementById('password');
const errorMessageBlock = document.getElementById('error-message-box');
const errorTextSpan = document.getElementById('error-text');
const btnTogglePassword = document.getElementById('btn-toggle-password');

document.addEventListener('DOMContentLoaded', () => {
    // Clear session storage on hitting login screen
    sessionStorage.removeItem('currentUser');
    
    // Bind form submit
    loginForm.addEventListener('submit', handleLogin);

    // Toggle Password Visibility
    btnTogglePassword.addEventListener('click', () => {
        const type = passwordInput.getAttribute('type') === 'password' ? 'text' : 'password';
        passwordInput.setAttribute('type', type);
        const icon = btnTogglePassword.querySelector('i');
        if (type === 'text') {
            icon.classList.remove('fa-eye');
            icon.classList.add('fa-eye-slash');
        } else {
            icon.classList.remove('fa-eye-slash');
            icon.classList.add('fa-eye');
        }
    });
});

function handleLogin(e) {
    e.preventDefault();
    hideError();

    const usernameVal = usernameInput.value.trim().toLowerCase();
    const passwordVal = passwordInput.value;

    const users = getUsers();
    const matchedUser = users.find(u => u.username === usernameVal && u.password === passwordVal);

    if (!matchedUser) {
        showError('Invalid username or password.');
        return;
    }

    if (matchedUser.status !== 'Active') {
        showError('This account is inactive. Please contact your administrator.');
        return;
    }

    // Save active user session
    sessionStorage.setItem('currentUser', JSON.stringify(matchedUser));
    
    // Redirect to dashboard page
    window.location.href = 'dashbord.html';
}

function showError(msg) {
    errorTextSpan.textContent = msg;
    errorMessageBlock.classList.remove('hidden');
}

function hideError() {
    errorMessageBlock.classList.add('hidden');
}
