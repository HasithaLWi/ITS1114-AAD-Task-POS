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

// function handleLogin(e) {
//     e.preventDefault();
//     hideError();

//     const usernameVal = usernameInput.value.trim().toLowerCase();
//     const passwordVal = passwordInput.value;

//     const users = getUsers();
//     const matchedUser = users.find(u => u.username === usernameVal && u.password === passwordVal);

//     if (!matchedUser) {
//         showError('Invalid username or password.');
//         return;
//     }

//     if (matchedUser.status !== 'Active') {
//         showError('This account is inactive. Please contact your administrator.');
//         return;
//     }

//     // Save active user session
//     sessionStorage.setItem('currentUser', JSON.stringify(matchedUser));

//     // Redirect to dashboard page
//     window.location.href = 'dashbord.html';
// }

async function handleLogin(e) {
    e.preventDefault();
    hideError();

    const usernameVal = usernameInput.value;
    const passwordVal = passwordInput.value;

    const body = {
        userName: usernameVal,
        password: passwordVal
    };


    const online = await checkServerOnline();

    // 2. Stop immediately if it's offline
    if (!online) {
        showError("Network Error: The server is currently offline.");
        return; // Exits the function early
    }


    $.ajax({
        url: 'http://localhost:8080/v1/test/login',
        method: 'POST',
        contentType: 'application/json',
        data: JSON.stringify(body),

        success: async function (response) {
            console.log(response.body.userId);
            console.log(response.message);
            console.log(response.body.token);
            sessionStorage.setItem('JWT-TOKEN', response.body.token);
            console.log(sessionStorage.getItem('JWT-TOKEN'));
            alert("Login Success");

            if (await getLogingUserDetails(response.body.userId)) {
                window.location.href = 'dashbord.html';


            } else {
                alert("Login Failed");
                showError("Login Failed");
                passwordInput.value = "";
                usernameInput.value = "";
                usernameInput.focus();
            }

        },
        error: function (error) {
            console.log(error);
            // Get the HTTP status code
            const statusCode = error.status;

            // Check for a 500 Internal Server Error
            if (statusCode >= 500) {
                showError(`Server Error${statusCode}: Please try again later.`);
            }
            // Fall back to your existing logic for other errors (like 401 Unauthorized)
            else if (error.responseJSON && error.responseJSON.message) {
                showError(error.responseJSON.message);
            } else {
                showError("Error: Check Your Credentials");
            }

            // Reset inputs
            passwordInput.value = "";
            usernameInput.value = "";
            usernameInput.focus();
        }
    });
}

function getLogingUserDetails(userId) {
    return new Promise((resolve, reject) => {
        const headers = {
            'Authorization': 'Bearer ' + sessionStorage.getItem('JWT-TOKEN')
        }
        $.ajax({
            url: 'http://localhost:8080/v1/user/' + userId,
            method: 'GET',
            headers: headers,
            contentType: 'application/json',

            success: function (response) {
                console.log(response);
                sessionStorage.setItem('currentUser', JSON.stringify(response.body));
                console.log("User Loged in");
                resolve(true);
            },
            error: function (error) {
                console.log(error);
                resolve(false);
            }
        });
    });
}



function checkServerOnline() {
    return new Promise((resolve) => {
        $.ajax({
            url: 'http://localhost:8080/v1/test/ping',
            method: 'GET',
            contentType: 'application/json',

            success: function (response) {
                resolve(true);
                console.log(response);
            },
            error: function (error) {
                console.log("=======================================");
                console.log(error.status);
                console.log(error.readyState);
                if (error.readyState === 0) {
                    resolve(false);
                } else {
                    resolve(true);
                }
            }
        });
    });
}

function showError(msg) {
    errorTextSpan.textContent = msg;
    errorMessageBlock.classList.remove('hidden');
}

function hideError() {
    errorMessageBlock.classList.add('hidden');
}
