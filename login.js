// =========================================================================
// TRAVEL PACKER - LOGIN SYSTEM
// Prosty system logowania z przekierowaniem do app.html
// =========================================================================

console.log('🔐 Login system loading...');

// Storage keys
const USERS_STORAGE_KEY = 'travelPackerUsers';
const SESSION_STORAGE_KEY = 'travelPackerSession';

// Global variables
let currentForm = 'login';
let isProcessing = false;

// =========================================================================
// UTILITIES & HELPERS
// =========================================================================

function showToast(message, type = 'info') {
    console.log(`🍞 TOAST [${type.toUpperCase()}]: ${message}`);
    
    // Create toast container if it doesn't exist
    let container = document.getElementById('toastContainer');
    if (!container) {
        container = document.createElement('div');
        container.id = 'toastContainer';
        document.body.appendChild(container);
    }
    
    // Create toast element
    const toast = document.createElement('div');
    toast.className = `toast toast--${type}`;
    toast.textContent = message;
    
    // Add to container
    container.appendChild(toast);
    
    // Auto remove after 3 seconds
    setTimeout(() => {
        toast.remove();
    }, 3000);
}

function showLoading(show) {
    const overlay = document.getElementById('loadingOverlay');
    if (overlay) {
        if (show) {
            overlay.classList.remove('hidden');
        } else {
            overlay.classList.add('hidden');
        }
    }
}

function generateUserId() {
    return 'user_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
}

function hashPassword(password) {
    // Simple hash for demo - in real app use proper hashing
    let hash = 0;
    for (let i = 0; i < password.length; i++) {
        const char = password.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash = hash & hash; // Convert to 32bit integer
    }
    return 'hash_' + Math.abs(hash).toString(36);
}

function validateEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

function calculatePasswordStrength(password) {
    let score = 0;
    if (password.length >= 6) score += 1;
    if (password.length >= 8) score += 1;
    if (/[A-Z]/.test(password)) score += 1;
    if (/[0-9]/.test(password)) score += 1;
    if (/[^A-Za-z0-9]/.test(password)) score += 1;

    if (score <= 2) return { level: 'weak', score, text: 'Słabe hasło' };
    if (score === 3) return { level: 'medium', score, text: 'Średnie hasło' };
    if (score === 4) return { level: 'good', score, text: 'Dobre hasło' };
    return { level: 'strong', score, text: 'Silne hasło' };
}

// =========================================================================
// USER MANAGEMENT
// =========================================================================

function getAllUsers() {
    try {
        const usersData = localStorage.getItem(USERS_STORAGE_KEY);
        return usersData ? JSON.parse(usersData) : [];
    } catch (error) {
        console.error('Error loading users:', error);
        return [];
    }
}

function saveAllUsers(users) {
    localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));
}

function createDemoUsers() {
    const demoUsers = [
        {
            id: 'demo_jan',
            username: 'jan.kowalski',
            email: 'jan@example.com',
            firstName: 'Jan',
            lastName: 'Kowalski',
            password: hashPassword('haslo123'),
            created: new Date().toISOString()
        },
        {
            id: 'demo_anna',
            username: 'anna.nowak',
            email: 'anna@example.com',
            firstName: 'Anna',
            lastName: 'Nowak',
            password: hashPassword('haslo123'),
            created: new Date().toISOString()
        },
        {
            id: 'demo_admin',
            username: 'admin',
            email: 'admin@example.com',
            firstName: 'Admin',
            lastName: 'Administrator',
            password: hashPassword('admin'),
            created: new Date().toISOString()
        }
    ];

    const existingUsers = getAllUsers();
    demoUsers.forEach(demoUser => {
        if (!existingUsers.find(u => u.username === demoUser.username)) {
            existingUsers.push(demoUser);
        }
    });
    saveAllUsers(existingUsers);
    console.log('🧪 Demo users created/updated');
}

// =========================================================================
// SESSION MANAGEMENT
// =========================================================================

function createSession(user, rememberMe = false) {
    const sessionData = {
        user: {
            id: user.id,
            username: user.username,
            email: user.email,
            firstName: user.firstName,
            lastName: user.lastName
        },
        loginTime: Date.now(),
        rememberMe: rememberMe
    };
    
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(sessionData));
    console.log('✅ Session created for:', user.username);
    return sessionData;
}

function checkExistingSession() {
    try {
        const sessionData = localStorage.getItem(SESSION_STORAGE_KEY);
        if (sessionData) {
            const session = JSON.parse(sessionData);
            console.log('🔍 Found existing session for:', session.user?.username);
            return session;
        }
    } catch (error) {
        console.error('Error checking session:', error);
        localStorage.removeItem(SESSION_STORAGE_KEY);
    }
    return null;
}

function redirectToApp() {
    console.log('🚀 Redirecting to app...');
    showLoading(true);
    
    setTimeout(() => {
        window.location.href = 'app.html';
    }, 1000);
}

// =========================================================================
// AUTHENTICATION FUNCTIONS
// =========================================================================

async function handleLogin() {
    if (isProcessing) return;
    
    try {
        isProcessing = true;
        setFormLoading(true, 'login');
        
        const username = document.getElementById('loginUsername').value.trim();
        const password = document.getElementById('loginPassword').value;
        const rememberMe = document.getElementById('rememberMe').checked;

        if (!username || !password) {
            throw new Error('Wypełnij wszystkie pola');
        }

        // Find user
        const users = getAllUsers();
        const user = users.find(u => 
            u.username === username || u.email === username
        );

        if (!user) {
            throw new Error('Użytkownik nie istnieje');
        }

        // Verify password
        if (hashPassword(password) !== user.password) {
            throw new Error('Nieprawidłowe hasło');
        }

        // Create session
        createSession(user, rememberMe);
        
        showToast('Zalogowano pomyślnie! 🎉', 'success');
        
        // Redirect after short delay
        setTimeout(() => {
            redirectToApp();
        }, 1500);

    } catch (error) {
        console.error('Login error:', error);
        showToast(error.message, 'error');
    } finally {
        setFormLoading(false, 'login');
        isProcessing = false;
    }
}

async function handleRegister() {
    if (isProcessing) return;
    
    try {
        isProcessing = true;
        setFormLoading(true, 'register');
        
        const userData = {
            firstName: document.getElementById('registerFirstName').value.trim(),
            lastName: document.getElementById('registerLastName').value.trim(),
            username: document.getElementById('registerUsername').value.trim(),
            email: document.getElementById('registerEmail').value.trim(),
            password: document.getElementById('registerPassword').value,
            passwordConfirm: document.getElementById('registerPasswordConfirm').value
        };

        // Validate
        if (!userData.firstName || userData.firstName.length < 2) {
            throw new Error('Podaj prawidłowe imię');
        }
        if (!userData.lastName || userData.lastName.length < 2) {
            throw new Error('Podaj prawidłowe nazwisko');
        }
        if (!userData.username || userData.username.length < 3) {
            throw new Error('Nazwa użytkownika musi mieć minimum 3 znaki');
        }
        if (!userData.email || !validateEmail(userData.email)) {
            throw new Error('Podaj prawidłowy adres email');
        }
        if (!userData.password || userData.password.length < 6) {
            throw new Error('Hasło musi mieć minimum 6 znaków');
        }
        if (userData.password !== userData.passwordConfirm) {
            throw new Error('Hasła nie pasują do siebie');
        }
        if (!document.getElementById('acceptTerms').checked) {
            throw new Error('Musisz zaakceptować regulamin');
        }

        // Check if user already exists
        const users = getAllUsers();
        if (users.find(u => u.username === userData.username)) {
            throw new Error('Nazwa użytkownika już istnieje');
        }
        if (users.find(u => u.email === userData.email)) {
            throw new Error('Email już jest używany');
        }

        // Create new user
        const newUser = {
            id: generateUserId(),
            username: userData.username,
            email: userData.email,
            firstName: userData.firstName,
            lastName: userData.lastName,
            password: hashPassword(userData.password),
            created: new Date().toISOString()
        };

        // Save user
        users.push(newUser);
        saveAllUsers(users);

        showToast('Konto utworzone pomyślnie! 🎉', 'success');

        // Auto login after registration
        setTimeout(() => {
            createSession(newUser, false);
            redirectToApp();
        }, 1500);

    } catch (error) {
        console.error('Register error:', error);
        showToast(error.message, 'error');
    } finally {
        setFormLoading(false, 'register');
        isProcessing = false;
    }
}

function handleForgotPassword() {
    const email = document.getElementById('forgotEmail').value.trim();
    
    if (!email) {
        showToast('Podaj adres email', 'error');
        return;
    }
    
    if (!validateEmail(email)) {
        showToast('Podaj prawidłowy adres email', 'error');
        return;
    }

    // Simulate password reset (demo)
    showToast('Instrukcje resetowania hasła zostały wysłane na email (demo)', 'info');
    
    setTimeout(() => {
        showForm('login');
    }, 2000);
}

// =========================================================================
// UI FUNCTIONS
// =========================================================================

function showForm(formType) {
    const forms = ['login', 'register', 'forgot'];
    
    forms.forEach(type => {
        const form = document.getElementById(`${type}Form`);
        if (form) {
            if (type === formType) {
                form.classList.add('active');
            } else {
                form.classList.remove('active');
            }
        }
    });
    
    currentForm = formType;
    console.log('📋 Switched to form:', formType);
}

function setFormLoading(loading, formType) {
    const form = document.getElementById(`${formType}FormFields`);
    if (!form) return;

    const btn = form.querySelector('.auth-btn');
    if (!btn) return;

    const btnText = btn.querySelector('.btn-text');
    const btnLoading = btn.querySelector('.btn-loading');

    if (loading) {
        btn.disabled = true;
        if (btnText) btnText.classList.add('hidden');
        if (btnLoading) btnLoading.classList.remove('hidden');
    } else {
        btn.disabled = false;
        if (btnText) btnText.classList.remove('hidden');
        if (btnLoading) btnLoading.classList.add('hidden');
    }
}

function togglePasswordVisibility(input, toggle) {
    if (input.type === 'password') {
        input.type = 'text';
        toggle.textContent = '🙈';
    } else {
        input.type = 'password';
        toggle.textContent = '👁️';
    }
}

function updatePasswordStrength() {
    const passwordInput = document.getElementById('registerPassword');
    const strengthIndicator = document.getElementById('passwordStrength');
    
    if (!passwordInput || !strengthIndicator) return;
    
    const password = passwordInput.value;
    const strength = calculatePasswordStrength(password);
    
    const strengthFill = strengthIndicator.querySelector('.strength-fill');
    const strengthText = strengthIndicator.querySelector('.strength-text');
    
    if (strengthFill && strengthText) {
        strengthFill.className = `strength-fill ${strength.level}`;
        strengthText.textContent = strength.text;
    }
}

// =========================================================================
// EVENT LISTENERS
// =========================================================================

function setupEventListeners() {
    console.log('🎯 Setting up event listeners...');

    // Form switching
    document.getElementById('showRegisterForm')?.addEventListener('click', (e) => {
        e.preventDefault();
        showForm('register');
    });

    document.getElementById('showLoginForm')?.addEventListener('click', (e) => {
        e.preventDefault();
        showForm('login');
    });

    document.getElementById('forgotPasswordLink')?.addEventListener('click', (e) => {
        e.preventDefault();
        showForm('forgot');
    });

    document.getElementById('backToLogin')?.addEventListener('click', (e) => {
        e.preventDefault();
        showForm('login');
    });

    // Form submissions
    document.getElementById('loginFormFields')?.addEventListener('submit', (e) => {
        e.preventDefault();
        handleLogin();
    });

    document.getElementById('registerFormFields')?.addEventListener('submit', (e) => {
        e.preventDefault();
        handleRegister();
    });

    document.getElementById('forgotFormFields')?.addEventListener('submit', (e) => {
        e.preventDefault();
        handleForgotPassword();
    });

    // Password toggles
    document.getElementById('loginPasswordToggle')?.addEventListener('click', () => {
        const input = document.getElementById('loginPassword');
        const toggle = document.getElementById('loginPasswordToggle');
        togglePasswordVisibility(input, toggle);
    });

    document.getElementById('registerPasswordToggle')?.addEventListener('click', () => {
        const input = document.getElementById('registerPassword');
        const toggle = document.getElementById('registerPasswordToggle');
        togglePasswordVisibility(input, toggle);
    });

    // Password strength
    document.getElementById('registerPassword')?.addEventListener('input', updatePasswordStrength);

    // Demo user buttons
    document.querySelectorAll('.demo-user-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const username = btn.getAttribute('data-username');
            const password = btn.getAttribute('data-password');
            
            if (username && password) {
                document.getElementById('loginUsername').value = username;
                document.getElementById('loginPassword').value = password;
                showForm('login');
                showToast(`Demo user: ${username}`, 'info');
            }
        });
    });

    console.log('✅ Event listeners ready');
}

// =========================================================================
// INITIALIZATION
// =========================================================================

function init() {
    console.log('🚀 Initializing login system...');
    
    // Check for existing session
    const existingSession = checkExistingSession();
    if (existingSession) {
        console.log('🔑 Found existing session, redirecting to app...');
        showToast('Sesja odnaleziona, przekierowywanie...', 'info');
        setTimeout(() => {
            redirectToApp();
        }, 1000);
        return;
    }
    
    // Create demo users
    createDemoUsers();
    
    // Setup UI
    setupEventListeners();
    showForm('login');
    
    console.log('✅ Login system ready!');
    showToast('System logowania gotowy! 🎉', 'success');
}

// =========================================================================
// START APPLICATION
// =========================================================================

// Wait for DOM to be ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}

console.log('🔐 Login script loaded');