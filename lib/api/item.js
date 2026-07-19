const LOCAL_STORAGE_KEY = 'apexpos_items';

const DEFAULT_ITEMS = [
    {
        id: 'IT-001',
        name: 'Double Cheese Burger',
        category: 'Food & Beverage',
        price: 8.50,
        qty: 45
    },
    {
        id: 'IT-002',
        name: 'Avocado Milkshake',
        category: 'Food & Beverage',
        price: 4.20,
        qty: 8
    },
    {
        id: 'IT-003',
        name: 'Cream Cracker 100g',
        category: 'Groceries',
        price: 1.80,
        qty: 120
    },
    {
        id: 'IT-004',
        name: 'Organic Green Tea',
        category: 'Groceries',
        price: 5.50,
        qty: 0
    }
];

export function getItems() {
    const data = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!data) {
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(DEFAULT_ITEMS));
        return DEFAULT_ITEMS;
    }
    try {
        return JSON.parse(data);
    } catch (e) {
        console.error('Failed to parse items data, resetting store', e);
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(DEFAULT_ITEMS));
        return DEFAULT_ITEMS;
    }
}

export function saveItem(item) {
    const items = getItems();
    const index = items.findIndex(i => i.id === item.id);
    // Parse numeric values to ensure numbers
    item.price = parseFloat(item.price);
    item.qty = parseInt(item.qty);
    
    if (index > -1) {
        items[index] = { ...items[index], ...item };
    } else {
        items.push(item);
    }
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(items));
    return items;
}

export function deleteItem(id) {
    let items = getItems();
    items = items.filter(i => i.id !== id);
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(items));
    return items;
}
