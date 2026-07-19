import { getItems, saveItem } from './item.js';

const LOCAL_STORAGE_KEY = 'apexpos_orders';

const DEFAULT_ORDERS = [
    {
        id: 'ORD-9024',
        customerId: 'C001',
        customerName: 'John Doe',
        dateTime: 'Today, 02:40 PM',
        timestamp: Date.now() - 2 * 60 * 60 * 1000, // 2 hours ago
        total: 185.00,
        method: 'Credit Card',
        status: 'Completed',
        items: [{ itemId: 'IT-001', name: 'Double Cheese Burger', qty: 10, price: 8.50 }]
    },
    {
        id: 'ORD-9023',
        customerId: 'C002',
        customerName: 'Sarah Jenkins',
        dateTime: 'Today, 01:15 PM',
        timestamp: Date.now() - 4 * 60 * 60 * 1000, // 4 hours ago
        total: 45.50,
        method: 'Cash',
        status: 'Completed',
        items: [{ itemId: 'IT-002', name: 'Avocado Milkshake', qty: 5, price: 4.20 }]
    },
    {
        id: 'ORD-9022',
        customerId: 'C003',
        customerName: 'Robert Chen',
        dateTime: 'Today, 11:30 AM',
        timestamp: Date.now() - 6 * 60 * 60 * 1000,
        total: 320.00,
        method: 'Mobile Pay',
        status: 'Pending',
        items: [{ itemId: 'IT-003', name: 'Cream Cracker 100g', qty: 20, price: 1.80 }]
    },
    {
        id: 'ORD-9021',
        customerId: 'C004',
        customerName: 'Emily Watson',
        dateTime: 'Yesterday, 06:45 PM',
        timestamp: Date.now() - 24 * 60 * 60 * 1000,
        total: 98.20,
        method: 'Credit Card',
        status: 'Cancelled',
        items: [{ itemId: 'IT-001', name: 'Double Cheese Burger', qty: 4, price: 8.50 }]
    }
];

export function getOrders() {
    const data = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!data) {
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(DEFAULT_ORDERS));
        return DEFAULT_ORDERS;
    }
    try {
        return JSON.parse(data);
    } catch (e) {
        console.error('Failed to parse orders data, resetting store', e);
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(DEFAULT_ORDERS));
        return DEFAULT_ORDERS;
    }
}

export function saveOrder(order) {
    const orders = getOrders();
    orders.unshift(order); // Put new orders at the top
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(orders));
    return orders;
}

// POS checkout implementation
export function placeOrder(orderData) {
    // 1. Save the order to DB
    saveOrder(orderData);

    // 2. Deduct item inventory quantities
    const items = getItems();
    orderData.items.forEach(orderItem => {
        const dbItem = items.find(i => i.id === orderItem.itemId);
        if (dbItem) {
            dbItem.qty = Math.max(0, dbItem.qty - orderItem.qty);
            saveItem(dbItem);
        }
    });

    return orderData;
}
