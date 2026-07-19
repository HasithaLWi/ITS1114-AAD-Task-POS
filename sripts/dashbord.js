import { getItems } from '../lib/api/item.js';
import { getCustomers } from '../lib/api/customer.js';
import { getOrders } from '../lib/api/order.js';

// DOM Elements
const statRevenue = document.getElementById('stat-revenue');
const statOrders = document.getElementById('stat-orders');
const statCustomers = document.getElementById('stat-customers');
const statItems = document.getElementById('stat-items');
const statItemsSub = document.getElementById('stat-items-sub');

const lowStockBanner = document.getElementById('low-stock-alert-banner');
const lowStockCountText = document.getElementById('low-stock-count-text');

const categoryDistribution = document.getElementById('category-distribution');
const recentOrdersTableBody = document.getElementById('recent-orders-table-body');
const weeklyChartContainer = document.getElementById('weekly-revenue-chart');

function checkAuth() {
    const session = sessionStorage.getItem('currentUser');
    if (!session) {
        window.location.href = 'login.html';
        return null;
    }
    const currentUser = JSON.parse(session);
    const initials = currentUser.name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
    
    const avatar = document.querySelector('header .bg-brand-100');
    if (avatar) avatar.textContent = initials;
    
    const nameEl = document.querySelector('header .text-xs.font-bold');
    if (nameEl) nameEl.textContent = currentUser.name;
    
    const roleEl = document.querySelector('header .text-\\[10px\\]');
    if (roleEl) roleEl.textContent = currentUser.role;
    
    return currentUser;
}

document.addEventListener('DOMContentLoaded', () => {
    if (checkAuth()) {
        loadDashboardData();
    }
});

function loadDashboardData() {
    const products = getItems();
    const customers = getCustomers();
    const orders = getOrders();

    // 1. Calculate today's stats
    const today = new Date();
    const startOfToday = new Date(today);
    startOfToday.setHours(0, 0, 0, 0);
    const todayTimestamp = startOfToday.getTime();

    const todayOrders = orders.filter(o => o.timestamp >= todayTimestamp && o.status !== 'Cancelled');
    const revenueToday = todayOrders.reduce((sum, o) => sum + o.total, 0);

    statRevenue.textContent = `Rs. ${revenueToday.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    statOrders.textContent = todayOrders.length;
    statCustomers.textContent = customers.length;

    // Yesterday comparison
    const startOfYesterday = todayTimestamp - 24 * 60 * 60 * 1000;
    const yesterdayOrders = orders.filter(o => o.timestamp >= startOfYesterday && o.timestamp < todayTimestamp && o.status !== 'Cancelled');
    const revenueYesterday = yesterdayOrders.reduce((sum, o) => sum + o.total, 0);

    let revChangeHtml = '';
    const revSubtext = statRevenue.nextElementSibling;
    if (revSubtext) {
        if (revenueYesterday === 0) {
            revChangeHtml = `<i class="fa-solid fa-arrow-trend-up"></i> +100% <span class="text-slate-400 font-medium">since yesterday</span>`;
            revSubtext.className = 'text-xs text-emerald-600 mt-1 font-semibold flex items-center gap-1';
        } else {
            const changePercent = ((revenueToday - revenueYesterday) / revenueYesterday) * 100;
            if (changePercent >= 0) {
                revChangeHtml = `<i class="fa-solid fa-arrow-trend-up"></i> +${changePercent.toFixed(1)}% <span class="text-slate-400 font-medium">since yesterday</span>`;
                revSubtext.className = 'text-xs text-emerald-600 mt-1 font-semibold flex items-center gap-1';
            } else {
                revChangeHtml = `<i class="fa-solid fa-arrow-trend-down"></i> ${changePercent.toFixed(1)}% <span class="text-slate-400 font-medium">since yesterday</span>`;
                revSubtext.className = 'text-xs text-rose-600 mt-1 font-semibold flex items-center gap-1';
            }
        }
        revSubtext.innerHTML = revChangeHtml;
    }

    // Orders Count comparison
    let ordersChangeHtml = '';
    const ordersSubtext = statOrders.nextElementSibling;
    if (ordersSubtext) {
        const yesterdayCount = yesterdayOrders.length;
        if (yesterdayCount === 0) {
            ordersChangeHtml = `<i class="fa-solid fa-arrow-trend-up"></i> +100% <span class="text-slate-400 font-medium">since yesterday</span>`;
            ordersSubtext.className = 'text-xs text-emerald-600 mt-1 font-semibold flex items-center gap-1';
        } else {
            const changePercent = ((todayOrders.length - yesterdayCount) / yesterdayCount) * 100;
            if (changePercent >= 0) {
                ordersChangeHtml = `<i class="fa-solid fa-arrow-trend-up"></i> +${changePercent.toFixed(1)}% <span class="text-slate-400 font-medium">since yesterday</span>`;
                ordersSubtext.className = 'text-xs text-emerald-600 mt-1 font-semibold flex items-center gap-1';
            } else {
                ordersChangeHtml = `<i class="fa-solid fa-arrow-trend-down"></i> ${changePercent.toFixed(1)}% <span class="text-slate-400 font-medium">since yesterday</span>`;
                ordersSubtext.className = 'text-xs text-rose-600 mt-1 font-semibold flex items-center gap-1';
            }
        }
        ordersSubtext.innerHTML = ordersChangeHtml;
    }

    // 2. Inventory stats
    const totalItems = products.reduce((sum, p) => sum + p.qty, 0);
    const lowStockItems = products.filter(p => p.qty < 10);
    const lowStockCount = lowStockItems.length;

    statItems.textContent = `${products.length} Items & ${totalItems} Units`;
    statItemsSub.innerHTML = `
        <span>${lowStockCount > 0 ? 'Attention Needed' : 'Stable'}</span> 
        <span class="text-slate-400 font-medium">&bull; ${lowStockCount} low stock alerts</span>
    `;

    // 3. Low stock alert banner
    if (lowStockCount > 0) {
        lowStockBanner.classList.remove('hidden');
        lowStockCountText.innerHTML = `There are <strong>${lowStockCount}</strong> items currently running low on stock. Please review <a href="items.html" class="font-semibold underline">Items Inventory</a> to replenish.`;
    } else {
        lowStockBanner.classList.add('hidden');
    }

    // 4. Weekly revenue chart calculation
    if (weeklyChartContainer) {
        const dayOfWeek = today.getDay(); // 0 is Sun, 1 is Mon
        const distanceToMon = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
        const startOfWeek = new Date(today);
        startOfWeek.setDate(today.getDate() + distanceToMon);
        startOfWeek.setHours(0, 0, 0, 0);
        const startOfWeekTime = startOfWeek.getTime();

        const weekdaysName = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
        const dailyTotals = [0, 0, 0, 0, 0, 0, 0];

        for (let i = 0; i < 7; i++) {
            const dayStart = new Date(startOfWeekTime);
            dayStart.setDate(startOfWeek.getDate() + i);
            const dayStartTime = dayStart.getTime();
            const dayEndTime = dayStartTime + 24 * 60 * 60 * 1000;

            const dayOrders = orders.filter(o => o.timestamp >= dayStartTime && o.timestamp < dayEndTime && o.status !== 'Cancelled');
            dailyTotals[i] = dayOrders.reduce((sum, o) => sum + o.total, 0);
        }

        const maxTotal = Math.max(...dailyTotals) || 1;
        weeklyChartContainer.innerHTML = '';
        const currentDayIndex = today.getDay() === 0 ? 6 : today.getDay() - 1;

        dailyTotals.forEach((total, index) => {
            const heightPercent = Math.max(10, Math.round((total / maxTotal) * 100));
            const dayName = weekdaysName[index];
            const isToday = index === currentDayIndex;

            const barClass = isToday 
                ? 'w-full bg-brand-500 h-full rounded-t-lg relative' 
                : 'w-full bg-brand-200 hover:bg-brand-500 h-full rounded-t-lg transition-all duration-300 relative';
                
            const labelClass = isToday
                ? 'text-[10px] text-slate-600 font-bold font-sans'
                : 'text-[10px] text-slate-400 font-semibold font-sans';

            const wrapper = document.createElement('div');
            wrapper.className = 'w-10 h-full flex flex-col items-center justify-end gap-2 group';
            wrapper.innerHTML = `
                <div class="w-full flex items-end justify-center" style="height: ${heightPercent}%">
                    <div class="${barClass}">
                        <span class="absolute -top-7 left-1/2 -translate-x-1/2 bg-slate-800 text-white font-bold text-[9px] px-1.5 py-0.5 rounded shadow opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10">Rs. ${total.toFixed(0)}</span>
                    </div>
                </div>
                <span class="${labelClass}">${dayName}</span>
            `;
            weeklyChartContainer.appendChild(wrapper);
        });
    }

    // 5. Category Shares
    const categoriesCount = {};
    products.forEach(p => {
        categoriesCount[p.category] = (categoriesCount[p.category] || 0) + p.qty;
    });

    categoryDistribution.innerHTML = '';
    const totalQty = Object.values(categoriesCount).reduce((sum, val) => sum + val, 0) || 1;

    // Sort categories by share size
    const sortedCategories = Object.entries(categoriesCount).sort((a, b) => b[1] - a[1]);

    const colorMap = {
        'Food & Beverage': 'bg-brand-500',
        'Groceries': 'bg-indigo-500',
        'Household': 'bg-emerald-500',
        'Electronics': 'bg-amber-500'
    };

    if (sortedCategories.length === 0) {
        categoryDistribution.innerHTML = '<p class="text-xxs text-slate-400">No stock data available</p>';
    } else {
        sortedCategories.forEach(([catName, catQty]) => {
            const sharePercent = Math.round((catQty / totalQty) * 100);
            const colorClass = colorMap[catName] || 'bg-slate-500';

            const shareRow = document.createElement('div');
            shareRow.className = 'space-y-1';
            shareRow.innerHTML = `
                <div class="flex justify-between text-xs font-semibold text-slate-700">
                    <span>${catName}</span>
                    <span>${sharePercent}%</span>
                </div>
                <div class="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                    <div class="${colorClass} h-full rounded-full" style="width: ${sharePercent}%"></div>
                </div>
            `;
            categoryDistribution.appendChild(shareRow);
        });
    }

    // 6. Recent Transactions
    recentOrdersTableBody.innerHTML = '';
    const latestOrders = orders.slice(0, 5); // Latest 5 orders

    if (latestOrders.length === 0) {
        recentOrdersTableBody.innerHTML = `
            <tr>
                <td colspan="6" class="py-6 text-center text-slate-400 font-medium">
                    No transactions recorded
                </td>
            </tr>
        `;
    } else {
        latestOrders.forEach(o => {
            const row = document.createElement('tr');
            row.className = 'hover:bg-slate-50/50 transition-colors border-b border-slate-50';

            const statusClass = o.status === 'Completed'
                ? 'bg-emerald-50 text-emerald-700'
                : o.status === 'Pending'
                    ? 'bg-amber-50 text-amber-700'
                    : 'bg-rose-50 text-rose-700';

            row.innerHTML = `
                <td class="py-4 px-6 font-bold text-slate-800">#${o.id}</td>
                <td class="py-4 px-6 font-medium text-slate-700">${o.customerName}</td>
                <td class="py-4 px-6 text-slate-500">${o.dateTime}</td>
                <td class="py-4 px-6 font-bold text-slate-800">Rs. ${o.total.toFixed(2)}</td>
                <td class="py-4 px-6 text-slate-500">${o.method}</td>
                <td class="py-4 px-6">
                    <span class="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${statusClass}">${o.status}</span>
                </td>
            `;
            recentOrdersTableBody.appendChild(row);
        });
    }
}
