const BASE_URL = 'http://localhost:8080/api/v1/customers';

export async function getCustomers() {
    const response = await fetch(BASE_URL);
    if (!response.ok) throw new Error('Failed to fetch customers from server');
    return await response.json();
}

export async function saveCustomer(customer) {
    const customers = await getCustomers();
    const exists = customers.some(c => c.id === customer.id);
    
    const url = exists ? `${BASE_URL}/${customer.id}` : BASE_URL;
    const method = exists ? 'PUT' : 'POST';
    
    const response = await fetch(url, {
        method: method,
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(customer)
    });
    if (!response.ok) throw new Error('Failed to save customer profile to server');
    return await response.json();
}

export async function deleteCustomer(id) {
    const response = await fetch(`${BASE_URL}/${id}`, {
        method: 'DELETE'
    });
    if (!response.ok) throw new Error('Failed to delete customer from server');
    return true;
}
