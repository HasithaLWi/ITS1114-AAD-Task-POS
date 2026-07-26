const LOCAL_STORAGE_KEY = 'apexpos_users';

const DEFAULT_USERS = [
    {
        id: 'U001',
        name: 'Admin User',
        username: 'admin',
        email: 'admin@apexpos.com',
        role: 'Admin',
        status: 'Active',
        password: 'admin123'
    },
    {
        id: 'U002',
        name: 'Jane Smith',
        username: 'janesmith',
        email: 'jane@apexpos.com',
        role: 'Manager',
        status: 'Active',
        password: 'manager123'
    },
    {
        id: 'U003',
        name: 'Bob Miller',
        username: 'bobmiller',
        email: 'bob@apexpos.com',
        role: 'Cashier',
        status: 'Active',
        password: 'cashier123'
    },
    {
        id: 'U004',
        name: 'Alice Davis',
        username: 'alicedavis',
        email: 'alice@apexpos.com',
        role: 'Cashier',
        status: 'Inactive',
        password: 'cashier456'
    }
];

// export function getUsers() {
//     const data = localStorage.getItem(LOCAL_STORAGE_KEY);
//     if (!data) {
//         localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(DEFAULT_USERS));
//         return DEFAULT_USERS;
//     }
//     try {
//         return JSON.parse(data);
//     } catch (e) {
//         console.error('Failed to parse users data, resetting store', e);
//         localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(DEFAULT_USERS));
//         return DEFAULT_USERS;
//     }
// }

export function getUsers() {
    return new Promise((resolve, reject) => {
        const headers = {
            'Authorization': 'Bearer ' + sessionStorage.getItem('JWT-TOKEN')
        }
        $.ajax({
            url: 'http://localhost:8080/v1/user/all',
            method: 'GET',
            headers: headers,
            contentType: 'application/json',

            success: function (response) {
                localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(response.body));
                console.log(response);
                resolve(response.body);
            },
            error: function (error) {
                console.log(error);
                resolve([]);
            }
        });
    });
}

// export function saveUser(user) {
//     const users = getUsers();
//     const index = users.findIndex(u => u.id === user.id);
//     if (index > -1) {
//         users[index] = { ...users[index], ...user };
//     } else {
//         users.push(user);
//     }
//     localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(users));
//     return users;
// }

export function saveUser(user) {
    return new Promise((resolve, reject) => {
        console.log("sssssssssssssssssssssssssssssssssssssss");
        console.log(user);
        console.log("======================================");
        console.log(sessionStorage.getItem('JWT-TOKEN'));
        console.log("======================================");

        const headers = {
            'Authorization': 'Bearer ' + sessionStorage.getItem('JWT-TOKEN')
        }
        $.ajax({
            url: 'http://localhost:8080/v1/user/save',
            method: 'POST',
            headers: headers,
            contentType: 'application/json',
            data: JSON.stringify(user),

            success: function (response) {
                console.log(response);
                resolve(response);
            },
            error: function (error) {
                console.log(error);
                resolve([]);
            }
        });
    });

}

export function getUserByName(name) {
    return new Promise((resolve, reject) => {
        const headers = {
            'Authorization': 'Bearer ' + sessionStorage.getItem('JWT-TOKEN')
        }
        $.ajax({
            url: 'http://localhost:8080/v1/user/name/' + name,
            method: 'GET',
            headers: headers,
            contentType: 'application/json',

            success: function (response) {
                console.log(response);
                resolve(response.body);
            },
            error: function (error) {
                console.log(error);
                resolve([]);
            }
        });
    });
}

export function getUserByUserRole(role) {
    return new Promise((resolve, reject) => {
        const headers = {
            'Authorization': 'Bearer ' + sessionStorage.getItem('JWT-TOKEN')
        }
        $.ajax({
            url: 'http://localhost:8080/v1/user/role/' + role,
            method: 'GET',
            headers: headers,
            contentType: 'application/json',

            success: function (response) {
                console.log(response);
                resolve(response.body);
            },
            error: function (error) {
                console.log(error);
                resolve([]);
            }
        });
    });
}

export function getUserByStatus(status) {
    return new Promise((resolve, reject) => {
        const headers = {
            'Authorization': 'Bearer ' + sessionStorage.getItem('JWT-TOKEN')
        }
        $.ajax({
            url: 'http://localhost:8080/v1/user/status/' + status,
            method: 'GET',
            headers: headers,
            contentType: 'application/json',

            success: function (response) {
                console.log(response);
                resolve(response.body);
            },
            error: function (error) {
                console.log(error);
                resolve([]);
            }
        });
    });
}

export function deleteUser(id) {
    return new Promise((resolve, reject) => {
        const headers = {
            'Authorization': 'Bearer ' + sessionStorage.getItem('JWT-TOKEN')
        }
        $.ajax({
            url: 'http://localhost:8080/v1/user/delete/' + id,
            method: 'DELETE',
            headers: headers,
            contentType: 'application/json',

            success: function (response) {
                console.log(response);
                resolve(response.body);
            },
            error: function (error) {
                console.log(error);
                resolve([]);
            }
        });
    });
}
