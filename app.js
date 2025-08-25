// =========================================================================
// TRAVEL PACKER - MAIN APPLICATION
// Uproszczona wersja - tylko niezbędne funkcje
// =========================================================================

console.log('🚀 Travel Packer App loading...');

// Storage keys
const APP_STORAGE_KEY = 'travelPackingApp';
const SESSION_STORAGE_KEY = 'travelPackerSession';
const USER_DATA_KEY_PREFIX = 'travelPackerUserData_';

// Global variables
let currentUser = null;
let app = null;

// =========================================================================
// UTILITIES
// =========================================================================

function showToast(message, type = 'info') {
    console.log(`🍞 TOAST [${type.toUpperCase()}]: ${message}`);
    
    let container = document.getElementById('toastContainer');
    if (!container) {
        container = document.createElement('div');
        container.id = 'toastContainer';
        container.style.cssText = `
            position: fixed;
            bottom: 20px;
            left: 50%;
            transform: translateX(-50%);
            z-index: 10000;
            display: flex;
            flex-direction: column;
            gap: 8px;
            pointer-events: none;
        `;
        document.body.appendChild(container);
    }
    
    const toast = document.createElement('div');
    toast.style.cssText = `
        background: ${getToastColor(type)};
        color: white;
        padding: 12px 24px;
        border-radius: 8px;
        font-size: 14px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.2);
        animation: slideUp 0.3s ease-out;
        pointer-events: auto;
    `;
    toast.textContent = message;
    
    container.appendChild(toast);
    
    setTimeout(() => {
        toast.style.animation = 'slideDown 0.3s ease-in forwards';
        setTimeout(() => {
            toast.remove();
            if (container.children.length === 0) {
                container.remove();
            }
        }, 300);
    }, 3000);
}

function getToastColor(type) {
    switch(type) {
        case 'success': return '#22c55e';
        case 'error': return '#ef4444';
        case 'warning': return '#f59e0b';
        default: return '#3b82f6';
    }
}

// Add CSS animations
const style = document.createElement('style');
style.textContent = `
    @keyframes slideUp {
        from { transform: translateY(100px); opacity: 0; }
        to { transform: translateY(0); opacity: 1; }
    }
    @keyframes slideDown {
        from { transform: translateY(0); opacity: 1; }
        to { transform: translateY(20px); opacity: 0; }
    }
`;
document.head.appendChild(style);

function hideLoadingOverlay() {
    const overlay = document.getElementById('appLoadingOverlay');
    if (overlay) {
        overlay.style.opacity = '0';
        setTimeout(() => {
            overlay.style.display = 'none';
        }, 500);
    }
}

// =========================================================================
// SESSION MANAGEMENT
// =========================================================================

function checkSession() {
    try {
        const sessionData = localStorage.getItem(SESSION_STORAGE_KEY);
        if (!sessionData) {
            console.log('❌ No session found');
            redirectToLogin();
            return null;
        }
        
        const session = JSON.parse(sessionData);
        if (!session.user) {
            console.log('❌ Invalid session');
            redirectToLogin();
            return null;
        }
        
        console.log('✅ Session valid for:', session.user.username);
        currentUser = session.user;
        return session;
    } catch (error) {
        console.error('❌ Session check error:', error);
        redirectToLogin();
        return null;
    }
}

function redirectToLogin() {
    console.log('🔄 Redirecting to login...');
    showToast('Sesja wygasła, przekierowywanie...', 'warning');
    
    setTimeout(() => {
        window.location.href = 'login.html';
    }, 1000);
}

function logout() {
    console.log('🚪 Logging out...');
    
    // Save current data
    if (app && currentUser) {
        saveUserData();
    }
    
    // Clear session
    localStorage.removeItem(SESSION_STORAGE_KEY);
    
    showToast('Wylogowano pomyślnie', 'info');
    
    setTimeout(() => {
        redirectToLogin();
    }, 1000);
}

// =========================================================================
// USER DATA MANAGEMENT
// =========================================================================

function saveUserData() {
    if (!currentUser || !app) return;
    
    try {
        const userDataKey = USER_DATA_KEY_PREFIX + currentUser.id;
        const userData = {
            items: app.items || [],
            categories: app.categories || [],
            travelPlan: app.travelPlan || null,
            lastSaved: new Date().toISOString()
        };
        
        localStorage.setItem(userDataKey, JSON.stringify(userData));
        console.log('💾 User data saved');
        
        // Update UI
        updateSettingsDataStatus();
    } catch (error) {
        console.error('❌ Error saving user data:', error);
    }
}

function loadUserData() {
    if (!currentUser) return;
    
    try {
        const userDataKey = USER_DATA_KEY_PREFIX + currentUser.id;
        const userData = localStorage.getItem(userDataKey);
        
        if (!userData) {
            console.log('📁 No user data found, initializing...');
            initializeUserData();
            return;
        }
        
        const parsedData = JSON.parse(userData);
        
        if (app) {
            app.items = parsedData.items || [];
            app.categories = parsedData.categories || app.categories;
            app.travelPlan = parsedData.travelPlan || null;
            
            // Render data
            app.renderItems();
            app.updateProgressAndCounters();
            updateSidebarCounters();
            
            if (app.travelPlan) {
                app.updateHeaderWithTravelInfo();
            }
        }
        
        console.log('✅ User data loaded:', {
            items: parsedData.items?.length || 0,
            travelPlan: parsedData.travelPlan ? 'Yes' : 'No'
        });
        
        showToast('Dane załadowane! 📂', 'success');
    } catch (error) {
        console.error('❌ Error loading user data:', error);
        initializeUserData();
    }
}

function initializeUserData() {
    if (!currentUser || !app) return;
    
    try {
        const userDataKey = USER_DATA_KEY_PREFIX + currentUser.id;
        const initialData = {
            items: [],
            categories: [
                'Dokumenty', 'Ubrania', 'Elektronika', 'Kosmetyki', 
                'Akcesoria', 'Obuwie', 'Medyczne'
            ],
            travelPlan: null,
            created: new Date().toISOString(),
            lastSaved: new Date().toISOString()
        };
        
        localStorage.setItem(userDataKey, JSON.stringify(initialData));
        
        if (app) {
            app.categories = initialData.categories;
        }
        
        console.log('✅ User data initialized');
    } catch (error) {
        console.error('❌ Error initializing user data:', error);
    }
}

// =========================================================================
// MAIN APPLICATION CLASS
// =========================================================================

class TravelPackingApp {
    constructor() {
        this.items = [];
        this.categories = ['Dokumenty', 'Ubrania', 'Elektronika', 'Kosmetyki', 'Akcesoria', 'Obuwie', 'Medyczne'];
        this.travelPlan = null;
        this.selectedDestination = null;
        this.filteredCategories = new Set();
        this.itemToDelete = null;
        
        console.log('🎯 TravelPackingApp initialized');
    }

    init() {
        this.bindEvents();
        this.renderItems();
        this.updateSidebarFilters();
        this.updateProgressAndCounters();
        this.updateHeaderWithTravelInfo();
        console.log('✅ App ready');
    }

    bindEvents() {
        // Add item button
        document.getElementById('addItemBtn')?.addEventListener('click', () => this.openAddItemModal());
        
        // Trip title click
        document.getElementById('tripTitle')?.addEventListener('click', () => this.openTravelPlanModal());
        
        // Modal close buttons
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('modal__close') || e.target.classList.contains('modal__backdrop')) {
                this.closeAllModals();
            }
        });
        
        // Settings button
        document.getElementById('settingsBtn')?.addEventListener('click', () => this.openSettingsModal());
        
        // Logout button
        document.getElementById('logoutBtn')?.addEventListener('click', logout);
        
        // Clear all button
        document.getElementById('clearAllBtn')?.addEventListener('click', () => this.clearAllItems());
        
        // Mobile hamburger
        this.setupMobileMenu();
        
        // Form submissions
        document.getElementById('addItemForm')?.addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleAddItem();
        });
        
        document.getElementById('saveTravelPlan')?.addEventListener('click', () => this.handleSaveTravelPlan());
        
        // Delete confirmation
        document.getElementById('confirmDeleteBtn')?.addEventListener('click', () => this.confirmDelete());
        
        console.log('🔗 Event listeners bound');
    }

    setupMobileMenu() {
        const hamburgerBtn = document.getElementById('hamburgerBtn');
        const sidebar = document.getElementById('sidebar');
        const sidebarOverlay = document.getElementById('sidebarOverlay');
        const sidebarClose = document.getElementById('sidebarClose');

        if (hamburgerBtn && sidebar) {
            hamburgerBtn.addEventListener('click', () => {
                sidebar.classList.add('active');
                if (sidebarOverlay) sidebarOverlay.classList.add('active');
                hamburgerBtn.classList.add('active');
            });
        }

        const closeSidebar = () => {
            if (sidebar) sidebar.classList.remove('active');
            if (sidebarOverlay) sidebarOverlay.classList.remove('active');
            if (hamburgerBtn) hamburgerBtn.classList.remove('active');
        };

        if (sidebarClose) sidebarClose.addEventListener('click', closeSidebar);
        if (sidebarOverlay) sidebarOverlay.addEventListener('click', closeSidebar);
    }

    // =========================================================================
    // ITEM MANAGEMENT
    // =========================================================================

    addItem(itemData) {
        const newItem = {
            id: Date.now().toString(),
            name: itemData.name,
            category: itemData.category,
            quantity: parseInt(itemData.quantity),
            packed: 0,
            image: itemData.image || null,
            createdAt: new Date().toISOString()
        };

        this.items.push(newItem);
        this.renderItems();
        this.updateProgressAndCounters();
        this.updateSidebarFilters();
        saveUserData();
        showToast(`Dodano: ${newItem.name}`, 'success');
        console.log('✅ Item added:', newItem);
    }

    deleteItem(itemId) {
        const itemIndex = this.items.findIndex(item => item.id === itemId);
        if (itemIndex !== -1) {
            const deletedItem = this.items.splice(itemIndex, 1)[0];
            this.renderItems();
            this.updateProgressAndCounters();
            this.updateSidebarFilters();
            saveUserData();
            showToast(`Usunięto: ${deletedItem.name}`, 'info');
            console.log('🗑️ Item deleted:', deletedItem);
        }
    }

    updateItemQuantity(itemId, change) {
        const item = this.items.find(item => item.id === itemId);
        if (item) {
            const newPacked = Math.max(0, Math.min(item.quantity, item.packed + change));
            item.packed = newPacked;
            this.renderItems();
            this.updateProgressAndCounters();
            saveUserData();
            console.log(`📊 Updated ${item.name}: ${item.packed}/${item.quantity}`);
        }
    }

    editItemName(itemId, newName) {
        const item = this.items.find(item => item.id === itemId);
        if (item && newName.trim()) {
            const oldName = item.name;
            item.name = newName.trim();
            this.renderItems();
            saveUserData();
            showToast(`Zmieniono: ${oldName} → ${item.name}`, 'info');
        }
    }

    clearAllItems() {
        if (this.items.length === 0) {
            showToast('Lista jest już pusta', 'info');
            return;
        }
        
        if (confirm('Czy na pewno chcesz usunąć wszystkie przedmioty?')) {
            this.items = [];
            this.renderItems();
            this.updateProgressAndCounters();
            this.updateSidebarFilters();
            saveUserData();
            showToast('Wszystkie przedmioty zostały usunięte', 'info');
        }
    }

    // =========================================================================
    // UI RENDERING
    // =========================================================================

    renderItems() {
        const container = document.getElementById('itemsContainer');
        if (!container) return;

        // Filter items based on selected categories
        let filteredItems = this.items;
        if (this.filteredCategories.size > 0) {
            filteredItems = this.items.filter(item => this.filteredCategories.has(item.category));
        }

        if (filteredItems.length === 0) {
            container.innerHTML = `
                <div class="empty-message">
                    <h3>👋 ${this.items.length === 0 ? 'Witaj w Travel Packer!' : 'Brak przedmiotów w wybranych kategoriach'}</h3>
                    <p>${this.items.length === 0 ? 'Zacznij od dodania przedmiotów do swojej listy podróży.' : 'Zmień filtr kategorii lub dodaj nowe przedmioty.'}</p>
                    <p>Kliknij przycisk <strong>"+"</strong> aby dodać ${this.items.length === 0 ? 'pierwszy' : 'nowy'} przedmiot.</p>
                </div>
            `;
            return;
        }

        container.innerHTML = filteredItems.map(item => this.createItemCard(item)).join('');
        this.bindItemEvents();
    }

    createItemCard(item) {
        const isComplete = item.packed >= item.quantity;
        const completionClass = isComplete ? 'item-card--completed' : '';
        const statusClass = isComplete ? 'item-card__status--complete' : 'item-card__status--incomplete';
        const statusText = isComplete ? '✅ Spakowane' : '📋 Do spakowania';
        const counterClass = isComplete ? 'counter-display--complete' : '';

        return `
            <div class="item-card ${completionClass}" data-item-id="${item.id}">
                <div class="item-card__header">
                    <div class="item-card__image">
                        ${item.image ? 
                            `<img src="${item.image}" alt="${item.name}" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">
                             <div class="item-card__image-placeholder" style="display:none;">${item.name.charAt(0)}</div>` :
                            `<div class="item-card__image-placeholder">${item.name.charAt(0)}</div>`
                        }
                    </div>
                    <div class="item-card__info">
                        <div class="item-card__name" data-editable="true">${item.name}</div>
                        <div class="item-card__category">${item.category}</div>
                        <div class="item-card__status ${statusClass}">${statusText}</div>
                    </div>
                </div>
                <div class="item-card__controls">
                    <div class="item-card__counter">
                        <button class="counter-btn" data-action="decrease" ${item.packed === 0 ? 'disabled' : ''}>−</button>
                        <div class="counter-display ${counterClass}">${item.packed}/${item.quantity}</div>
                        <button class="counter-btn" data-action="increase" ${item.packed >= item.quantity ? 'disabled' : ''}>+</button>
                    </div>
                    <button class="item-card__delete" data-action="delete">🗑️</button>
                </div>
            </div>
        `;
    }

    bindItemEvents() {
        // Counter buttons
        document.querySelectorAll('.counter-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const itemCard = e.target.closest('.item-card');
                const itemId = itemCard.getAttribute('data-item-id');
                const action = e.target.getAttribute('data-action');
                const change = action === 'increase' ? 1 : -1;
                this.updateItemQuantity(itemId, change);
            });
        });

        // Delete buttons
        document.querySelectorAll('[data-action="delete"]').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const itemCard = e.target.closest('.item-card');
                const itemId = itemCard.getAttribute('data-item-id');
                this.showDeleteModal(itemId);
            });
        });

        // Editable names
        document.querySelectorAll('[data-editable="true"]').forEach(el => {
            el.addEventListener('click', (e) => {
                this.makeEditable(e.target);
            });
        });
    }

    makeEditable(element) {
        const currentText = element.textContent;
        element.contentEditable = true;
        element.focus();
        element.classList.add('item-card__name--editing');

        const saveEdit = () => {
            element.contentEditable = false;
            element.classList.remove('item-card__name--editing');
            
            const newText = element.textContent.trim();
            if (newText && newText !== currentText) {
                const itemCard = element.closest('.item-card');
                const itemId = itemCard.getAttribute('data-item-id');
                this.editItemName(itemId, newText);
            } else {
                element.textContent = currentText;
            }
        };

        element.addEventListener('blur', saveEdit, { once: true });
        element.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                element.blur();
            } else if (e.key === 'Escape') {
                element.textContent = currentText;
                element.blur();
            }
        });
    }

    updateProgressAndCounters() {
        const totalItems = this.items.reduce((sum, item) => sum + item.quantity, 0);
        const packedItems = this.items.reduce((sum, item) => sum + item.packed, 0);
        const progress = totalItems > 0 ? Math.round((packedItems / totalItems) * 100) : 0;

        // Update progress bar
        const progressFill = document.getElementById('progressFill');
        const progressText = document.getElementById('progressText');
        
        if (progressFill) progressFill.style.width = `${progress}%`;
        if (progressText) progressText.textContent = `${progress}% spakowane (${packedItems}/${totalItems})`;

        console.log(`📊 Progress: ${progress}% (${packedItems}/${totalItems})`);
    }

    updateSidebarFilters() {
        const categoryFilter = document.getElementById('categoryFilter');
        if (!categoryFilter) return;

        // Count items per category
        const categoryCounts = {};
        this.categories.forEach(cat => categoryCounts[cat] = 0);
        this.items.forEach(item => {
            if (categoryCounts.hasOwnProperty(item.category)) {
                categoryCounts[item.category]++;
            }
        });

        const totalItems = this.items.length;

        let html = `
            <div class="category-item" data-category="all">
                <input type="checkbox" id="category-all" class="category-checkbox" ${this.filteredCategories.size === 0 ? 'checked' : ''}>
                <span class="checkmark"></span>
                <span class="label-text">Wszystkie</span>
                <span class="count">(${totalItems})</span>
            </div>
        `;

        this.categories.forEach(category => {
            const count = categoryCounts[category];
            const isChecked = this.filteredCategories.has(category);
            
            html += `
                <div class="category-item" data-category="${category}">
                    <input type="checkbox" id="category-${category}" class="category-checkbox" ${isChecked ? 'checked' : ''}>
                    <span class="checkmark"></span>
                    <span class="label-text">${category}</span>
                    <span class="count">(${count})</span>
                </div>
            `;
        });

        categoryFilter.innerHTML = html;

        // Bind filter events
        categoryFilter.addEventListener('click', (e) => {
            const categoryItem = e.target.closest('.category-item');
            if (!categoryItem) return;

            const category = categoryItem.getAttribute('data-category');
            const checkbox = categoryItem.querySelector('.category-checkbox');

            if (category === 'all') {
                this.filteredCategories.clear();
                this.renderItems();
                this.updateSidebarFilters();
            } else {
                if (this.filteredCategories.has(category)) {
                    this.filteredCategories.delete(category);
                } else {
                    this.filteredCategories.add(category);
                }
                this.renderItems();
                this.updateSidebarFilters();
            }
        });
    }

    updateHeaderWithTravelInfo() {
        const tripTitle = document.getElementById('tripTitle');
        if (!tripTitle) return;

        if (this.travelPlan && this.travelPlan.destination) {
            const dest = this.travelPlan.destination;
            tripTitle.innerHTML = `🌍 ${dest.name} ${dest.flag || ''}`;
        } else {
            tripTitle.innerHTML = '🌍 Zaplanuj swoją podróż';
        }
    }

    // =========================================================================
    // MODALS
    // =========================================================================

    openAddItemModal() {
        const modal = document.getElementById('addItemModal');
        if (modal) {
            modal.classList.remove('hidden');
            document.getElementById('itemName')?.focus();
        }
    }

    openTravelPlanModal() {
        const modal = document.getElementById('travelPlanModal');
        if (modal) {
            modal.classList.remove('hidden');
        }
    }

    openSettingsModal() {
        this.updateSettingsUI();
        const modal = document.getElementById('settingsModal');
        if (modal) {
            modal.classList.remove('hidden');
        }
    }

    showDeleteModal(itemId) {
        this.itemToDelete = itemId;
        const modal = document.getElementById('deleteModal');
        if (modal) {
            modal.classList.remove('hidden');
        }
    }

    closeAllModals() {
        document.querySelectorAll('.modal').forEach(modal => {
            modal.classList.add('hidden');
        });
        this.resetForms();
    }

    resetForms() {
        document.getElementById('addItemForm')?.reset();
        const imagePreview = document.getElementById('imagePreview');
        if (imagePreview) imagePreview.classList.add('hidden');
    }

    confirmDelete() {
        if (this.itemToDelete) {
            this.deleteItem(this.itemToDelete);
            this.itemToDelete = null;
        }
        this.closeAllModals();
    }

    // =========================================================================
    // FORM HANDLERS
    // =========================================================================

    handleAddItem() {
        const formData = {
            name: document.getElementById('itemName')?.value?.trim(),
            category: document.getElementById('itemCategory')?.value,
            quantity: document.getElementById('itemQuantity')?.value,
            image: document.getElementById('previewImage')?.src
        };

        if (!formData.name || !formData.category || !formData.quantity) {
            showToast('Wypełnij wszystkie wymagane pola', 'error');
            return;
        }

        this.addItem(formData);
        this.closeAllModals();
    }

    handleSaveTravelPlan() {
        // Simple travel plan saving
        const duration = document.getElementById('tripDuration')?.value;
        const tripDate = document.getElementById('tripDate')?.value;
        
        if (!this.selectedDestination) {
            showToast('Wybierz miejsce docelowe', 'error');
            return;
        }

        this.travelPlan = {
            destination: this.selectedDestination,
            duration: duration,
            tripDate: tripDate,
            createdAt: new Date().toISOString()
        };

        this.updateHeaderWithTravelInfo();
        saveUserData();
        this.closeAllModals();
        showToast('Plan podróży zapisany! 🗺️', 'success');
    }

    setSelectedDestination(destination) {
        this.selectedDestination = destination;
        console.log('Selected destination:', destination);
    }

    // =========================================================================
    // SETTINGS UI
    // =========================================================================

    updateSettingsUI() {
        if (!currentUser) return;

        // Update user info
        const userInitials = document.getElementById('userInitials');
        const userName = document.getElementById('userName');
        const userEmail = document.getElementById('userEmail');

        if (userInitials) {
            userInitials.textContent = (currentUser.firstName?.charAt(0) || '') + (currentUser.lastName?.charAt(0) || '');
        }
        
        if (userName) {
            userName.textContent = `${currentUser.firstName || ''} ${currentUser.lastName || ''}`.trim();
        }
        
        if (userEmail) {
            userEmail.textContent = currentUser.email;
        }

        // Update data status
        this.updateSettingsDataStatus();
    }

    updateSettingsDataStatus() {
        const itemsCount = document.getElementById('itemsCount');
        const travelPlanStatus = document.getElementById('travelPlanStatus');
        const lastSaved = document.getElementById('lastSaved');

        if (itemsCount) itemsCount.textContent = this.items.length;
        if (travelPlanStatus) travelPlanStatus.textContent = this.travelPlan ? 'Zapisany' : 'Brak';
        if (lastSaved) lastSaved.textContent = new Date().toLocaleString('pl-PL');
    }
}

// =========================================================================
// SIDEBAR COUNTER UPDATE FUNCTION
// =========================================================================

function updateSidebarCounters() {
    if (app) {
        app.updateSidebarFilters();
    }
}

// =========================================================================
// INITIALIZATION
// =========================================================================

function initApp() {
    console.log('🚀 Initializing Travel Packer App...');
    
    // Check session first
    const session = checkSession();
    if (!session) return;

    // Initialize app
    app = new TravelPackingApp();
    window.app = app; // Make it globally accessible
    
    // Load user data
    loadUserData();
    
    // Initialize app
    app.init();
    
    // Hide loading overlay
    setTimeout(() => {
        hideLoadingOverlay();
        showToast(`Witaj, ${currentUser.firstName}! 👋`, 'success');
    }, 1000);
    
    // Setup auto-save
    setInterval(() => {
        if (app && currentUser) {
            saveUserData();
        }
    }, 30000); // Every 30 seconds
    
    // Save on page unload
    window.addEventListener('beforeunload', () => {
        if (app && currentUser) {
            saveUserData();
        }
    });
    
    console.log('✅ Travel Packer App ready!');
}

// =========================================================================
// START APPLICATION
// =========================================================================

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initApp);
} else {
    initApp();
}

console.log('🚀 Travel Packer App script loaded');