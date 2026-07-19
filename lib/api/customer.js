const LOCAL_STORAGE_KEY = 'apexpos_customers';

const DEFAULT_CUSTOMERS = [
    {
        id: 'C001',
        name: 'John Doe',
        phone: '+94 77 123 4567',
        address: '123, Main Street, Colombo 03'
    },
    {
        id: 'C002',
        name: 'Sarah Jenkins',
        phone: '+94 71 987 6543',
        address: '45/A, Galle Road, Moratuwa'
    },
    {
        id: 'C003',
        name: 'Robert Chen',
        phone: '+94 75 444 8888',
        address: '89, Park Avenue, Kandy'
    },
    {
        id: 'C004',
        name: 'Emily Watson',
        phone: '+94 72 555 1122',
        address: '12, Flower Gardens, Negombo'
    }
];

export function getCustomers() {
    const data = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!data) {
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(DEFAULT_CUSTOMERS));
        return DEFAULT_CUSTOMERS;
    }
    try {
        return JSON.parse(data);
    } catch (e) {
        console.error('Failed to parse customers data, resetting store', e);
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(DEFAULT_CUSTOMERS));
        return DEFAULT_CUSTOMERS;
    }
}

export function saveCustomer(customer) {
    const customers = getCustomers();
    const index = customers.findIndex(c => c.id === customer.id);
    if (index > -1) {
        customers[index] = { ...customers[index], ...customer };
    } else {
        customers.push(customer);
    }
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(customers));
    return customers;
}

export function deleteCustomer(id) {
    let customers = getCustomers();
    customers = customers.filter(c => c.id !== id);
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(customers));
    return customers;
}
