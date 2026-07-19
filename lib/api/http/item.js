const BASE_URL = 'http://localhost:8080/api/v1/items';

export async function getItems() {
    const response = await fetch(BASE_URL);
    if (!response.ok) throw new Error('Failed to fetch items from server');
    return await response.json();
}

export async function saveItem(item) {
    const items = await getItems();
    const exists = items.some(i => i.id === item.id);
    
    const url = exists ? `${BASE_URL}/${item.id}` : BASE_URL;
    const method = exists ? 'PUT' : 'POST';
    
    const response = await fetch(url, {
        method: method,
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(item)
    });
    if (!response.ok) throw new Error('Failed to save item to server');
    return await response.json();
}

export async function deleteItem(id) {
    const response = await fetch(`${BASE_URL}/${id}`, {
        method: 'DELETE'
    });
    if (!response.ok) throw new Error('Failed to delete item from server');
    return true;
}
