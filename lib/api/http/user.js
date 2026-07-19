const BASE_URL = 'http://localhost:8080/api/v1/users';

export async function getUsers() {
    const response = await fetch(BASE_URL);
    if (!response.ok) throw new Error('Failed to fetch users from server');
    return await response.json();
}

export async function saveUser(user) {
    const users = await getUsers();
    const exists = users.some(u => u.id === user.id);
    
    const url = exists ? `${BASE_URL}/${user.id}` : BASE_URL;
    const method = exists ? 'PUT' : 'POST';
    
    const response = await fetch(url, {
        method: method,
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(user)
    });
    if (!response.ok) throw new Error('Failed to save user profile to server');
    return await response.json();
}

export async function deleteUser(id) {
    const response = await fetch(`${BASE_URL}/${id}`, {
        method: 'DELETE'
    });
    if (!response.ok) throw new Error('Failed to delete user from server');
    return true;
}
