const BASE_URL = 'http://localhost:8080/api/v1/orders';

export async function getOrders() {
    const response = await fetch(BASE_URL);
    if (!response.ok) throw new Error('Failed to fetch orders from server');
    return await response.json();
}

export async function saveOrder(order) {
    const response = await fetch(BASE_URL, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(order)
    });
    if (!response.ok) throw new Error('Failed to save order transaction to server');
    return await response.json();
}

export async function placeOrder(orderData) {
    // In real systems, the backend database handles transactional updates (e.g. stock reductions)
    // inside the order placement handler endpoint, so we just POST the transaction directly.
    return await saveOrder(orderData);
}
