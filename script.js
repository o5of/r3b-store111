// تأثير الخلفية المتحركة (Matrix Effect) باللون الأخضر الماتريكس المتناسق مع الموقع
const canvas = document.getElementById('matrixCanvas');
const ctx = canvas.getContext('2d');
canvas.width = window.innerWidth;
canvas.height = window.innerHeight;

const matrixChars = 'アイウエオカキクケコサシスセソタチツテトナニヌネノハヒفヘホマミムメモヤユヨラリルレロワヲン0123456789ABCDEF';
const fontSize = 14;
const columns = canvas.width / fontSize;
const drops = Array(Math.floor(columns)).fill(1);

function drawMatrix() {
    ctx.fillStyle = 'rgba(10, 10, 15, 0.05)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.font = fontSize + 'px monospace';
    for (let i = 0; i < drops.length; i++) {
        const text = matrixChars[Math.floor(Math.random() * matrixChars.length)];
        ctx.fillStyle = Math.random() > 0.98 ? '#66ff99' : '#00ff41';
        ctx.fillText(text, i * fontSize, drops[i] * fontSize);
        if (drops[i] * fontSize > canvas.height && Math.random() > 0.975) drops[i] = 0;
        drops[i]++;
    }
}
setInterval(drawMatrix, 45);

// رابط الديسكورد الافتراضي للطلب عند الضغط على الأزرار
const DISCORD_APP_URL = "discord://-";

// تحديد عنوان الـ API تلقائياً (محلي للاختبار، أو سحابي للموقع المرفوع)
const API_BASE_URL = window.location.hostname === "localhost" || window.location.protocol === "file:"
    ? "http://localhost:3000/api"
    : "https://r3b-store.onrender.com/api";

// بيانات المنتجات الأصلية داخل الموقع (مصفوفة احتياطية في حال فشل الاتصال بالخادم)
let productsData = [
    { id: 1, name: "لوحة مفاتيح ميكانيكية للبرمجة", price: 250, category: "hardware" },
    { id: 2, name: "جهاز محاكي محلي سعة 1TB", price: 800, category: "hardware" },
    { id: 3, name: "نظام أتمتة وإدارة المخزون", price: 450, category: "software" },
    { id: 4, name: "سكربت فلترة وفحص البيانات", price: 150, category: "software" },
    { id: 5, name: "أداة فحص الثغرات القياسية", price: 300, category: "hacktools" }
];

// السيشن الافتراضي للمستخدم (يبدأ كزائر حتى يتعرف البوت على رتبته)
let userSession = {
    username: "زائر",
    role: "guest"
};

// دالة لجلب المنتجات من الخلفية
async function loadProducts() {
    try {
        const response = await fetch(`${API_BASE_URL}/products`);
        if (response.ok) {
            productsData = await response.json();
        }
    } catch (error) {
        console.error("Failed to load products from server, using local fallback:", error);
    }
    renderStoreProducts();
}

// دالة التحقق من الرتب بربطها بالبوت وسيرفر Render الخاص بك مجاناً
async function verifyDiscordRole() {
    const discordTag = prompt("الرجاء إدخال اسم حسابك في ديسكورد (Username) للتحقق من الرتبة والصلاحيات:");
    if (!discordTag) return;

    try {
        showToast("جاري الاتصال بـ: " + API_BASE_URL, "success");
        
        const response = await fetch(`${API_BASE_URL}/check-role?discordTag=${encodeURIComponent(discordTag)}`);
        if (!response.ok) {
            const errText = await response.text();
            throw new Error(`HTTP ${response.status} - ${errText}`);
        }
        const data = await response.json();

        if (data.error) {
            showToast("فشل التحقق، يرجى المحاولة لاحقاً", "danger");
            return;
        }

        userSession.username = data.username;
        userSession.role = data.role;

        // تحديث حالة زر تسجيل الدخول/التحقق في الشريط العلوي
        const loginLink = document.getElementById('login-link');
        if (loginLink) {
            loginLink.innerHTML = `<i class="fas fa-user"></i> ${userSession.username}`;
            if (userSession.role === 'owner') {
                loginLink.style.color = 'var(--warning)';
            } else {
                loginLink.style.color = 'var(--accent)';
            }
        }

        // تحديث الصلاحيات وإعادة عرض المنتجات بناءً على رد البوت
        checkPermissions();
        renderStoreProducts();

        if (userSession.role === 'owner') {
            showToast(`مرحباً بك يا فاوندر ${userSession.username}، تم تفعيل لوحة التحكم بنجاح! 👑`, "success");
        } else if (userSession.role === 'admin') {
            showToast(`مرحباً بك ${userSession.username} (مشرف)، رتبتك لا تسمح بتعديل المتجر.`, "warning");
        } else if (userSession.role === 'member') {
            showToast(`مرحباً بك ${userSession.username} في متجر R3B. رتبتك الحالية: عضو في السيرفر.`, "success");
        } else {
            showToast(`مرحباً بك ${userSession.username} في متجر R3B. رتبتك الحالية: زائر خارجي.`, "success");
        }

    } catch (error) {
        console.error(error);
        alert("❌ خطأ أثناء الاتصال بالخادم:\n" + error.toString() + "\n\nالرابط المستدعى:\n" + `${API_BASE_URL}/check-role?discordTag=${discordTag}`);
        showToast("لا يمكن الاتصال ببوت التحقق حالياً", "danger");
    }
}

// دالة رندرة آمنة تعرض الأزرار وتدعم التصميم الأحمر الفخم المتناسق مع الموقع
function renderStoreProducts() {
    const categories = {
        hardware: document.getElementById('hardware-grid'),
        software: document.getElementById('software-grid'),
        hacktools: document.getElementById('hacktools-grid')
    };

    if (!categories.hardware || !categories.software || !categories.hacktools) return;

    Object.values(categories).forEach(grid => grid.innerHTML = '');

    productsData.forEach(prod => {
        const card = document.createElement('div');
        card.className = 'product-card';
        
        const infoDiv = document.createElement('div');
        infoDiv.className = 'product-info';
        
        const h4 = document.createElement('h4');
        h4.textContent = prod.name;
        
        const p = document.createElement('p');
        p.className = 'price';
        p.style.cssText = "color: #ff2222; font-weight: bold; margin-top: 10px;";
        p.textContent = `السعر: ${prod.price} ر.س`;

        infoDiv.appendChild(h4);
        infoDiv.appendChild(p);
        card.appendChild(infoDiv);

        // إنشاء حاوية الأزرار لتكون متناسقة في نفس السطر
        const btnContainer = document.createElement('div');
        btnContainer.style.cssText = "margin-top: 15px; display: flex; gap: 8px; flex-wrap: wrap;";

        // زر فتح تطبيق ديسكورد للطلب باللون الأحمر المميز للموقع
        const orderBtn = document.createElement('button');
        orderBtn.style.cssText = "background: #ff2222; color: #fff; border: none; padding: 8px 16px; border-radius: 6px; cursor: pointer; font-weight: bold; font-family: var(--font-main); display: flex; align-items: center; gap: 6px;";
        orderBtn.innerHTML = `<i class="fab fa-discord"></i> فتح تطبيق ديسكورد للطلب`;
        orderBtn.addEventListener('click', redirectToDiscordApp);
        btnContainer.appendChild(orderBtn);

        // يظهر زر الحذف فقط للمالك والفاوندر إذا أكد البوت رتبتهم
        if (userSession.role === 'owner') {
            const deleteBtn = document.createElement('button');
            deleteBtn.style.cssText = "background: #d92121; color: #fff; border: none; padding: 8px 16px; border-radius: 6px; cursor: pointer; font-weight: bold; font-family: var(--font-main); display: flex; align-items: center; gap: 6px;";
            deleteBtn.innerHTML = `<i class="fas fa-trash-alt"></i> حذف المنتج`;
            deleteBtn.addEventListener('click', () => deleteProduct(prod.id));
            btnContainer.appendChild(deleteBtn);
        }

        card.appendChild(btnContainer);

        if (categories[prod.category]) {
            categories[prod.category].appendChild(card);
        }
    });
}

function redirectToDiscordApp() {
    showToast("جاري فتح تطبيق الديسكورد...", "success");
    setTimeout(() => {
        window.location.href = DISCORD_APP_URL;
    }, 500);
}

// دالة فحص الصلاحيات وعرض لوحة الإدارة بناء على أدوار الديسكورد
function checkPermissions() {
    const dashboard = document.getElementById('admin-dashboard');
    const roleText = document.getElementById('role-text');
    const navAdminLink = document.getElementById('nav-admin-link');

    if (!dashboard) return;

    if (userSession.role === 'owner') {
        dashboard.style.display = 'block';
        if (navAdminLink) navAdminLink.style.display = 'inline-block';
        if (roleText) roleText.textContent = `الرتبة الحالية: المالك / الفاوندر للموقع R3B 👑`;
    } else {
        dashboard.style.display = 'none';
        if (navAdminLink) navAdminLink.style.display = 'none';
    }
}

// دالة إضافة منتج جديد وإرساله للخلفية ليتسجل بشكل دائم
async function submitProduct() {
    const nameInput = document.getElementById('prod-name');
    const priceInput = document.getElementById('prod-price');
    const categoryInput = document.getElementById('prod-category');

    const name = nameInput.value.trim();
    const price = parseFloat(priceInput.value);
    const category = categoryInput.value;

    if (!name || isNaN(price) || price <= 0) {
        showToast("يرجى إكمال بيانات المنتج بشكل صحيح", "danger");
        return;
    }

    if (userSession.role !== 'owner') {
        showToast("خطأ أمني: لا تمتلك الصلاحية لهذه العملية (مالك/فاوندر فقط)!", "danger");
        return;
    }

    try {
        showToast("جاري نشر المنتج على السيرفر...", "success");
        const response = await fetch(`${API_BASE_URL}/products`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                discordTag: userSession.username,
                name: name,
                price: price,
                category: category
            })
        });

        const data = await response.json();
        if (data.error) {
            showToast(`فشل النشر: ${data.error}`, "danger");
        } else {
            showToast(`تم نشر منتج "${name}" بنجاح!`, "success");
            nameInput.value = '';
            priceInput.value = '';
            // إعادة جلب ورسم المنتجات المحدثة
            await loadProducts();
        }
    } catch (error) {
        console.error(error);
        showToast("لا يمكن الاتصال بالخادم لنشر المنتج", "danger");
    }
}

// دالة الحذف الآمن للمنتجات من الخلفية
async function deleteProduct(productId) {
    if (userSession.role !== 'owner') {
        showToast("إجراء غير مصرح به (مالك/فاوندر فقط)!", "danger");
        return;
    }

    const confirmAction = confirm("هل أنت متأكد من رغبتك في حذف هذا المنتج نهائياً؟");
    if (!confirmAction) return;

    try {
        showToast("جاري حذف المنتج من السيرفر...", "success");
        const response = await fetch(`${API_BASE_URL}/products/${productId}`, {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                discordTag: userSession.username
            })
        });

        const data = await response.json();
        if (data.error) {
            showToast(`فشل الحذف: ${data.error}`, "danger");
        } else {
            showToast("تم حذف المنتج بنجاح من الموقع", "success");
            await loadProducts();
        }
    } catch (error) {
        console.error(error);
        showToast("لا يمكن الاتصال بالخادم لحذف المنتج", "danger");
    }
}

// دالة تفعيل الأكواد (تجريبية محلياً)
function submitCoupon() {
    const code = document.getElementById('coupon-code').value.trim();
    const pct = parseInt(document.getElementById('coupon-pct').value, 10);
    
    if (!code || isNaN(pct) || pct < 1 || pct > 100) {
        showToast("يرجى إدخال كود صحيح ونسبة مئوية بين 1 و 100", "danger");
        return;
    }
    showToast(`تم تفعيل الخصم الخاص بكود [ ${code} ] بنسبة ${pct}%`, "success");
}

// دالة إرسال إعلان عبر البوت إلى قناة الديسكورد
async function sendDiscordAnnouncement() {
    const channelIdInput = document.getElementById('discord-channel-id');
    const msgContentInput = document.getElementById('discord-msg-content');
    
    const channelId = channelIdInput.value.trim();
    const message = msgContentInput.value.trim();

    if (!channelId || !message) {
        showToast("يرجى ملء جميع الحقول لإرسال الرسالة", "danger");
        return;
    }

    if (userSession.role !== 'owner') {
        showToast("خطأ أمني: هذا الإجراء متاح للمالك والفاوندر فقط!", "danger");
        return;
    }

    try {
        showToast("جاري إرسال الرسالة عبر البوت...", "success");
        const response = await fetch(`${API_BASE_URL}/send-message`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                discordTag: userSession.username,
                channelId: channelId,
                message: message
            })
        });

        const data = await response.json();
        if (data.error) {
            showToast(`فشل الإرسال: ${data.error}`, "danger");
        } else {
            showToast("تم إرسال الرسالة إلى القناة بنجاح! 💬", "success");
            msgContentInput.value = '';
        }
    } catch (error) {
        console.error(error);
        showToast("لا يمكن الاتصال بالخادم حالياً", "danger");
    }
}

// دالة التنبيهات (Toast) المحدثة لحماية الـ DOM
function showToast(message, type = 'success') {
    const container = document.querySelector('.toast-container') || (() => {
        const c = document.createElement('div'); c.className = 'toast-container'; document.body.appendChild(c); return c;
    })();
    const toast = document.createElement('div');
    toast.className = `toast ${type === 'success' ? 'success' : 'error'}`;
    
    const icon = document.createElement('i');
    icon.className = `fas ${type === 'success' ? 'fa-check-circle' : 'fa-exclamation-circle'}`;
    
    const textSpan = document.createElement('span');
    textSpan.textContent = message;
    
    toast.appendChild(icon);
    toast.appendChild(textSpan);
    container.appendChild(toast);
    
    setTimeout(() => toast.remove(), 3000);
}

// ربط التنقل السلس
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function(e) { 
        if (this.getAttribute('href') === '#') return; 
        e.preventDefault(); 
        const target = document.querySelector(this.getAttribute('href')); 
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' }); 
    });
});

// بدء التشغيل التلقائي وعرض المنتجات للجميع فوراً
document.addEventListener('DOMContentLoaded', () => {
    loadProducts();
});