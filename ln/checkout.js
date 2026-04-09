document.addEventListener('DOMContentLoaded', () => {
    let cart = [];
    try {
        cart = JSON.parse(localStorage.getItem('lineup_cart')) || [];
        let cartFixed = false;
        cart = cart.map(item => {
            if (item.img && item.img.endsWith('.png')) {
                if (item.img.includes('liverpool_home_1') || item.img.includes('real_madrid_home_1')) {
                    item.img = item.img.replace('.png', '.webp');
                    cartFixed = true;
                } else if (item.img.includes('barcelona_home_1') || item.img.includes('arsenal_home_1')) {
                    item.img = item.img.replace('.png', '.jpg');
                    cartFixed = true;
                }
            }
            return item;
        });
        if (cartFixed) {
            localStorage.setItem('lineup_cart', JSON.stringify(cart));
        }
    } catch (e) {
        console.error('Cart data corrupted, resetting.', e);
        localStorage.removeItem('lineup_cart');
        cart = [];
    }

    // elements
    const summaryItemsContainer = document.getElementById('summary-items');
    const subtotalEl = document.getElementById('summary-subtotal');
    const totalEl = document.getElementById('summary-total');
    const citySelect = document.getElementById('city-select');
    const summaryTotals = document.querySelector('.summary-totals');

    const BASE_DELIVERY = 2.00;
    const EXTRA_CHARGE = 1.00;

    const renderOrderSummary = () => {
        const emptyMessage = document.getElementById('empty-cart-message');

        if (cart.length === 0) {
            summaryItemsContainer.innerHTML = '';
            if (emptyMessage) emptyMessage.style.display = 'block';
            if (summaryTotals) summaryTotals.style.display = 'none';
            if (subtotalEl) subtotalEl.textContent = 'JOD 0.00';
            if (totalEl) totalEl.textContent = 'JOD 0.00';
            const deliveryEl = document.getElementById('summary-delivery');
            if (deliveryEl) deliveryEl.textContent = 'JOD 0.00';
            const serviceRow = document.getElementById('service-fee-row');
            if (serviceRow) serviceRow.style.display = 'none';
            return;
        }

        if (emptyMessage) emptyMessage.style.display = 'none';
        if (summaryTotals) summaryTotals.style.display = 'block';

        const groupedItems = {};
        let subtotal = 0;

        cart.forEach(item => {
            subtotal += parseFloat(item.price);
            if (!groupedItems[item.name]) {
                groupedItems[item.name] = { ...item, quantity: 0 };
            }
            groupedItems[item.name].quantity += 1;
        });

        summaryItemsContainer.innerHTML = '';

        Object.values(groupedItems).forEach((item) => {
            let checkoutDisplayName = item.name;
            if (window.t && typeof window.t === 'function') {
                const sizeMatch = item.name.match(/^(.+?)\s*\(([^)]+)\)$/);
                if (sizeMatch) {
                    checkoutDisplayName = `${window.t(sizeMatch[1])} (${sizeMatch[2]})`;
                } else {
                    checkoutDisplayName = window.t(item.name);
                }
            }
            const itemHTML = `
                <div class="relative flex items-stretch gap-4 bg-background-dark/50 p-3 rounded-2xl border border-primary/5 hover:border-primary/20 hover:bg-background-dark transition-all duration-300 group shadow-[0_4px_20px_rgba(0,0,0,0.2)]">
                    <div class="relative w-20 h-24 rounded-xl overflow-hidden bg-white/5 flex-shrink-0">
                        <div class="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent pointer-events-none z-10"></div>
                        <img src="${item.img}" alt="${item.name}" class="w-full h-full object-cover transform group-hover:scale-110 transition-transform duration-500">
                        <span class="absolute top-0 right-0 bg-primary text-white text-[10px] font-bold px-2 py-1 rounded-bl-xl shadow-md z-20">${item.quantity}</span>
                    </div>
                    <div class="flex-1 min-w-0 py-1 flex flex-col justify-between pr-8">
                        <div>
                            <h4 class="text-[13px] font-bold text-sand uppercase tracking-wide leading-snug line-clamp-2">${checkoutDisplayName}</h4>
                            <p class="text-[13px] text-primary font-bold mt-1 tracking-widest">JOD ${(parseFloat(item.price) * item.quantity).toFixed(2)}</p>
                        </div>
                        
                        <div class="flex items-center gap-2 mt-2 bg-white/5 w-fit rounded-lg p-1 border border-white/5">
                            <button class="qty-btn decrease-qty w-6 h-6 rounded-md flex items-center justify-center hover:bg-white/10 text-sand/70 hover:text-white transition-all pointer-events-auto" data-name="${item.name}">-</button>
                            <span class="text-xs font-bold text-sand w-5 text-center">${item.quantity}</span>
                            <button class="qty-btn increase-qty w-6 h-6 rounded-md flex items-center justify-center hover:bg-white/10 text-sand/70 hover:text-white transition-all pointer-events-auto" data-name="${item.name}">+</button>
                        </div>
                    </div>
                    <button class="remove-item-checkout absolute top-3 right-3 w-8 h-8 rounded-full bg-white/5 border border-white/5 flex items-center justify-center text-sand/60 hover:text-red-500 hover:bg-red-500/10 hover:border-red-500/30 transition-all opacity-0 group-hover:opacity-100 z-10" data-name="${item.name}">
                        <span class="material-icons-round text-[15px] pointer-events-none">delete</span>
                    </button>
                </div>
            `;
            summaryItemsContainer.innerHTML += itemHTML;
        });

        // delivery
        let deliveryFee = BASE_DELIVERY;
        const selectedCity = citySelect ? citySelect.value : 'Amman';
        if (selectedCity === 'Zarqa' || selectedCity === 'Madaba') {
            deliveryFee += EXTRA_CHARGE;
        }

        subtotalEl.textContent = `JOD ${subtotal.toFixed(2)}`;

        const deliveryEl = document.getElementById('summary-delivery');
        if (deliveryEl) {
            deliveryEl.textContent = `JOD ${deliveryFee.toFixed(2)}`;
        }

        // round up to whole number
        let rawTotal = subtotal + deliveryFee;
        rawTotal = Math.round(rawTotal * 100) / 100;

        let roundedTotal = Math.ceil(rawTotal);
        let serviceFee = roundedTotal - rawTotal;

        serviceFee = Math.round(serviceFee * 100) / 100;

        const serviceRow = document.getElementById('service-fee-row');
        const serviceEl = document.getElementById('summary-service');

        if (serviceFee > 0) {
            if (serviceRow) serviceRow.style.display = 'flex';
            if (serviceEl) serviceEl.textContent = `JOD ${serviceFee.toFixed(2)}`;
            totalEl.textContent = `JOD ${roundedTotal.toFixed(2)}`;
        } else {
            if (serviceRow) serviceRow.style.display = 'none';
            totalEl.textContent = `JOD ${rawTotal.toFixed(2)}`;
        }

        document.querySelectorAll('.remove-item-checkout').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const name = e.currentTarget.getAttribute('data-name');
                removeItemGroup(name);
            });
        });

        document.querySelectorAll('.increase-qty').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const name = e.currentTarget.getAttribute('data-name');
                adjustQuantity(name, 1);
            });
        });

        document.querySelectorAll('.decrease-qty').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const name = e.currentTarget.getAttribute('data-name');
                adjustQuantity(name, -1);
            });
        });

    };

    const removeItemGroup = (name) => {
        cart = cart.filter(item => item.name !== name);
        localStorage.setItem('lineup_cart', JSON.stringify(cart));
        renderOrderSummary();
    };

    const adjustQuantity = (name, change) => {
        if (change > 0) {
            // check stock before adding
            const stockData = JSON.parse(localStorage.getItem('lineup_stock') || '{}');
            const match = name.match(/^(.+?)\s*\((\w+)\)$/);
            if (match && stockData[match[1]]) {
                const productName = match[1];
                const size = match[2];
                const availableStock = stockData[productName][size] || 0;
                const currentQty = cart.filter(item => item.name === name).length;

                if (currentQty >= availableStock) {
                    showCheckoutStockWarning();
                    return;
                }
            }

            const itemToClone = cart.find(item => item.name === name);
            if (itemToClone) {
                cart.push({ ...itemToClone }); // Clone and push
            }
        } else {
            const indexToRemove = cart.findIndex(item => item.name === name);
            if (indexToRemove !== -1) {
                cart.splice(indexToRemove, 1);
            }
        }
        localStorage.setItem('lineup_cart', JSON.stringify(cart));
        renderOrderSummary();
    };

    const showCheckoutStockWarning = () => {
        const existing = document.getElementById('stock-warning-toast');
        if (existing) existing.remove();

        const toast = document.createElement('div');
        toast.id = 'stock-warning-toast';
        toast.innerHTML = `
            <div style="
                position: fixed; top: 0; left: 0; width: 100%; height: 100%;
                background: rgba(0,0,0,0.5); backdrop-filter: blur(4px); z-index: 99998;
            "></div>
            <div style="
                position: fixed; top: 50%; left: 50%;
                transform: translate(-50%, -50%) scale(0.8);
                background: linear-gradient(145deg, #1a1a1a, #2d2d2d);
                border: 1px solid rgba(212, 185, 150, 0.3);
                border-radius: 16px; padding: 32px 40px; z-index: 99999;
                text-align: center; box-shadow: 0 25px 60px rgba(0,0,0,0.6);
                animation: stockWarningIn 0.3s ease forwards;
                max-width: 340px; width: 90%;
            ">
                <div style="
                    width: 56px; height: 56px; border-radius: 50%;
                    background: rgba(220, 53, 69, 0.15);
                    display: flex; align-items: center; justify-content: center;
                    margin: 0 auto 16px;
                ">
                    <span class="material-symbols-outlined" style="color: #dc3545; font-size: 28px;">inventory</span>
                </div>
                <h3 style="
                    color: #f5f0eb; font-size: 18px; font-weight: 700;
                    margin: 0 0 8px; letter-spacing: 1px; text-transform: uppercase;
                ">${(window.t && typeof window.t === 'function') ? window.t('Out of Stock') : 'Out of Stock'}</h3>
                <p style="
                    color: #999; font-size: 14px; margin: 0 0 24px; line-height: 1.5;
                ">${(window.t && typeof window.t === 'function') ? window.t("Sorry, there isn't enough quantity available for this item.") : "Sorry, there isn't enough quantity available for this item."}</p>
                <button onclick="document.getElementById('stock-warning-toast').remove()" style="
                    background: linear-gradient(135deg, #a0091e, #c41230);
                    color: white; border: none; padding: 10px 32px;
                    border-radius: 8px; font-size: 13px; font-weight: 700;
                    letter-spacing: 1.5px; text-transform: uppercase;
                    cursor: pointer;
                ">OK</button>
            </div>
        `;

        if (!document.getElementById('stock-warning-style')) {
            const style = document.createElement('style');
            style.id = 'stock-warning-style';
            style.textContent = '@keyframes stockWarningIn { from { opacity: 0; transform: translate(-50%, -50%) scale(0.8); } to { opacity: 1; transform: translate(-50%, -50%) scale(1); } }';
            document.head.appendChild(style);
        }

        document.body.appendChild(toast);
        toast.querySelector('div').addEventListener('click', () => toast.remove());
    };

    renderOrderSummary();

    // Expose globally so i18n toggle can re-render with translated names
    window.renderOrderSummary = renderOrderSummary;

    if (citySelect) {
        citySelect.addEventListener('change', renderOrderSummary);
    }

    // phone validation
    const phoneInput = document.getElementById('phone-input');
    if (phoneInput) {
        phoneInput.addEventListener('input', (e) => {
            let val = e.target.value.replace(/\D/g, '');

            let maxLen = 9;
            if (val.startsWith('0')) {
                maxLen = 10;
            }

            if (val.length > maxLen) {
                val = val.slice(0, maxLen);
            }

            e.target.value = val;
        });
    }

    // place order
    const placeOrderBtn = document.getElementById('place-order-btn');
    placeOrderBtn.addEventListener('click', async () => {
        if (cart.length === 0) {
            alert('Your cart is empty!');
            return;
        }

        const inputs = document.querySelectorAll('#checkout-form input, #checkout-form select');
        let valid = true;
        inputs.forEach(input => {
            if (input.offsetParent === null) return;
            if (!input.value) valid = false;
        });

        if (!valid) {
            alert('Please fill in all details.');
            return;
        }

        const emailInput = document.getElementById('email-input');
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(emailInput.value)) {
            alert('Please enter a valid email address.');
            return;
        }

        // catch common gmail typos
        const email = emailInput.value.toLowerCase();
        const gmailTypos = ['@gmil.com', '@gmal.com', '@gmai.com', '@gimail.com', '@gmail.co', '@gmaill.com', '@gamil.com', '@gmnail.com', '@gnail.com'];

        for (const typo of gmailTypos) {
            if (email.endsWith(typo)) {
                const fix = confirm(`Did you mean "${email.replace(typo, '@gmail.com')}"?\n\nClick OK to correct it automatically, or Cancel to keep as is.`);
                if (fix) {
                    emailInput.value = email.replace(typo, '@gmail.com');
                    return;
                }
            }
        }

        placeOrderBtn.textContent = 'Processing...';
        placeOrderBtn.disabled = true;

        try {
            // format phone
            let rawPhone = document.getElementById('phone-input').value;
            let finalPhone = rawPhone.startsWith('0') ? rawPhone : '0' + rawPhone;

            const customer = {
                firstName: document.getElementById('first-name').value,
                lastName: document.getElementById('last-name').value,
                email: document.getElementById('email-input').value, // Capture Email
                phone: finalPhone,
                address: document.getElementById('address-input').value,
                city: citySelect ? citySelect.value : ''
            };

            const groupedItems = {};
            let subtotal = 0;

            cart.forEach(item => {
                const price = parseFloat(item.price);
                subtotal += price;

                if (!groupedItems[item.name]) {
                    groupedItems[item.name] = {
                        count: 0,
                        price: price
                    };
                }
                groupedItems[item.name].count += 1;
            });

            // totals
            const BASE_DELIVERY = 2.00;
            const EXTRA_CHARGE = 1.00;
            let deliveryFee = BASE_DELIVERY;
            const selectedCity = citySelect ? citySelect.value : 'Amman';
            if (selectedCity === 'Zarqa' || selectedCity === 'Madaba') {
                deliveryFee += EXTRA_CHARGE;
            }

            let rawTotal = subtotal + deliveryFee;
            rawTotal = Math.round(rawTotal * 100) / 100;
            let finalTotal = Math.ceil(rawTotal);
            let serviceFee = finalTotal - rawTotal;
            serviceFee = Math.round(serviceFee * 100) / 100;

            const itemsPayload = Object.keys(groupedItems).map(name => {
                const item = groupedItems[name];
                return {
                    name: name,
                    quantity: item.count,
                    price: (item.price * item.count).toFixed(2),
                    lineTotal: (item.price * item.count).toFixed(2)
                };
            });

            const orderPayload = JSON.stringify({
                customer: customer,
                items: itemsPayload,
                orderSummary: {
                    subtotal: subtotal.toFixed(2),
                    delivery: deliveryFee.toFixed(2),
                    serviceFee: serviceFee.toFixed(2),
                    total: finalTotal.toFixed(2)
                }
            });

            // send order
            Promise.all([
                fetch('https://script.google.com/macros/s/AKfycbxJEO_8z61ETWjILB16E0C-ucaUevYGlnsc4uuqHt-9ON18pFxrY7NoUWz8hCYAOMgW/exec', {
                    method: 'POST',
                    mode: 'no-cors',
                    headers: { 'Content-Type': 'text/plain' },
                    body: orderPayload
                }),
                fetch('https://script.google.com/macros/s/AKfycbw8JQXfuCzENv7z4GTJzBjl514HVWlpgIP8F2eX7XsMsLqRl0RKk9JLcPDgHvi29jQ6tg/exec', {
                    method: 'POST',
                    mode: 'no-cors',
                    headers: { 'Content-Type': 'text/plain' },
                    body: orderPayload
                })
            ]);

            console.log('Order sent.');

        } catch (err) {
            console.error('Order error:', err);
        }

        setTimeout(() => {
            const city = citySelect ? citySelect.value : 'your city';
            alert(`Order Placed Successfully for ${city}! Thank you.`);
            localStorage.removeItem('lineup_cart');
            window.location.href = 'home.html';
        }, 1500);
    });

    // Policy checkbox -> enable/disable Place Order
    const policyCheckbox = document.getElementById('policy-checkbox');
    if (policyCheckbox && placeOrderBtn) {
        policyCheckbox.addEventListener('change', () => {
            placeOrderBtn.disabled = !policyCheckbox.checked;
        });
    }
});

// Shipping & Returns Policy Modal (standalone for checkout page)
window.showShippingPolicy = function() {
    const existing = document.getElementById('shipping-policy-modal');
    if (existing) existing.remove();

    const isAr = localStorage.getItem('lineup_lang') === 'ar';

    const title = isAr ? 'الشحن والإرجاع' : 'Shipping & Returns';
    const items = isAr ? [
        { icon: 'local_shipping', text: 'نقوم بتوصيل طلبك خلال 24 ساعة من وقت تأكيد الطلب.' },
        { icon: 'checkroom', text: 'نسمح لك بفحص المنتج وقياسه قبل الدفع للتأكد من رضاك التام.' },
        { icon: 'block', text: 'لا نقبل إرجاع المنتج بعد إتمام عملية الدفع.' }
    ] : [
        { icon: 'local_shipping', text: 'We deliver your order within 24 hours of order confirmation.' },
        { icon: 'checkroom', text: 'You can inspect and try on the product before paying to ensure your complete satisfaction.' },
        { icon: 'block', text: 'We do not accept returns after payment has been made.' }
    ];

    const modal = document.createElement('div');
    modal.id = 'shipping-policy-modal';
    modal.innerHTML = `
        <div style="
            position: fixed; top: 0; left: 0; width: 100%; height: 100%;
            background: rgba(0,0,0,0.5); backdrop-filter: blur(4px); z-index: 99998;
        "></div>
        <div style="
            position: fixed; top: 50%; left: 50%;
            transform: translate(-50%, -50%) scale(0.8);
            background: linear-gradient(145deg, #1a1a1a, #2d2d2d);
            border: 1px solid rgba(212, 185, 150, 0.3);
            border-radius: 16px; padding: 32px 28px; z-index: 99999;
            box-shadow: 0 25px 60px rgba(0,0,0,0.6);
            animation: policyIn 0.3s ease forwards;
            max-width: 400px; width: 90%;
            direction: ${isAr ? 'rtl' : 'ltr'};
        ">
            <div style="text-align: center; margin-bottom: 20px;">
                <div style="
                    width: 56px; height: 56px; border-radius: 50%;
                    background: rgba(160, 13, 30, 0.15);
                    display: flex; align-items: center; justify-content: center;
                    margin: 0 auto 12px;
                ">
                    <span class="material-symbols-outlined" style="color: #a00d1e; font-size: 28px;">package_2</span>
                </div>
                <h3 style="
                    color: #d4c3a1; font-size: 18px; font-weight: 700;
                    margin: 0; letter-spacing: 1px; text-transform: uppercase;
                ">${title}</h3>
            </div>
            <div style="display: flex; flex-direction: column; gap: 16px; margin-bottom: 24px;">
                ${items.map(item => `
                    <div style="
                        display: flex; align-items: flex-start; gap: 12px; padding: 12px;
                        background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.06);
                        border-radius: 10px;
                    ">
                        <span class="material-symbols-outlined" style="color: #a00d1e; font-size: 22px; flex-shrink: 0; margin-top: 1px;">${item.icon}</span>
                        <p style="color: #ccc; font-size: 13px; margin: 0; line-height: 1.6;">${item.text}</p>
                    </div>
                `).join('')}
            </div>
            <button id="policy-modal-close" style="
                background: linear-gradient(135deg, #a0091e, #c41230);
                color: white; border: none; padding: 10px 32px;
                border-radius: 8px; font-size: 13px; font-weight: 700;
                letter-spacing: 1.5px; text-transform: uppercase;
                cursor: pointer; width: 100%;
            ">${isAr ? 'فهمت' : 'Got It'}</button>
        </div>
    `;

    if (!document.getElementById('policy-modal-style')) {
        const style = document.createElement('style');
        style.id = 'policy-modal-style';
        style.textContent = `
            @keyframes policyIn {
                from { opacity: 0; transform: translate(-50%, -50%) scale(0.8); }
                to { opacity: 1; transform: translate(-50%, -50%) scale(1); }
            }
            @keyframes policyOut {
                from { opacity: 1; }
                to { opacity: 0; }
            }
            @keyframes policyContentOut {
                from { opacity: 1; transform: translate(-50%, -50%) scale(1); }
                to { opacity: 0; transform: translate(-50%, -50%) scale(0.85); }
            }
        `;
        document.head.appendChild(style);
    }

    document.body.appendChild(modal);

    const closeModal = () => {
        modal.children[0].style.animation = 'policyOut 0.25s ease forwards';
        modal.children[1].style.animation = 'policyContentOut 0.25s ease forwards';
        setTimeout(() => modal.remove(), 250);
    };

    modal.children[0].addEventListener('click', closeModal);
    modal.querySelector('#policy-modal-close').addEventListener('click', closeModal);
};

// Privacy Policy Modal (standalone for checkout page)
window.showPrivacyPolicy = function(e) {
    if (e) e.preventDefault();
    const existing = document.getElementById('privacy-policy-modal');
    if (existing) existing.remove();

    const isAr = localStorage.getItem('lineup_lang') === 'ar';

    const title = isAr ? 'سياسة الخصوصية' : 'Privacy Policy';
    const text = isAr ? 'نحن نحفظ جميع المعلومات الخاصة بالعميل بأعلى معايير الأمان ولا نسمح بأن يتم تسريبها أو مشاركتها مع أي طرف ثالث.' : 'We securely save all customer information with the highest security standards and do not allow it to be leaked or shared with any third party.';

    const modal = document.createElement('div');
    modal.id = 'privacy-policy-modal';
    modal.innerHTML = `
        <div style="
            position: fixed; top: 0; left: 0; width: 100%; height: 100%;
            background: rgba(0,0,0,0.5); backdrop-filter: blur(4px); z-index: 99998;
        "></div>
        <div style="
            position: fixed; top: 50%; left: 50%;
            transform: translate(-50%, -50%) scale(0.8);
            background: linear-gradient(145deg, #1a1a1a, #2d2d2d);
            border: 1px solid rgba(212, 185, 150, 0.3);
            border-radius: 16px; padding: 32px 28px; z-index: 99999;
            box-shadow: 0 25px 60px rgba(0,0,0,0.6);
            animation: policyIn 0.3s ease forwards;
            max-width: 400px; width: 90%;
            direction: ${isAr ? 'rtl' : 'ltr'};
        ">
            <div style="text-align: center; margin-bottom: 20px;">
                <div style="
                    width: 56px; height: 56px; border-radius: 50%;
                    background: rgba(160, 13, 30, 0.15);
                    display: flex; align-items: center; justify-content: center;
                    margin: 0 auto 12px;
                ">
                    <span class="material-symbols-outlined" style="color: #a00d1e; font-size: 28px;">security</span>
                </div>
                <h3 style="
                    color: #d4c3a1; font-size: 18px; font-weight: 700;
                    margin: 0; letter-spacing: 1px; text-transform: uppercase;
                ">${title}</h3>
            </div>
            <div style="display: flex; flex-direction: column; gap: 16px; margin-bottom: 24px;">
                <div style="
                    display: flex; align-items: flex-start; gap: 12px; padding: 12px;
                    background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.06);
                    border-radius: 10px;
                ">
                    <span class="material-symbols-outlined" style="color: #a00d1e; font-size: 22px; flex-shrink: 0; margin-top: 1px;">lock</span>
                    <p style="color: #ccc; font-size: 13px; margin: 0; line-height: 1.6;">${text}</p>
                </div>
            </div>
            <button id="privacy-modal-close" style="
                background: linear-gradient(135deg, #a0091e, #c41230);
                color: white; border: none; padding: 10px 32px;
                border-radius: 8px; font-size: 13px; font-weight: 700;
                letter-spacing: 1.5px; text-transform: uppercase;
                cursor: pointer; width: 100%;
            ">${isAr ? 'فهمت' : 'Got It'}</button>
        </div>
    `;

    if (!document.getElementById('policy-modal-style')) {
        const style = document.createElement('style');
        style.id = 'policy-modal-style';
        style.textContent = `
            @keyframes policyIn {
                from { opacity: 0; transform: translate(-50%, -50%) scale(0.8); }
                to { opacity: 1; transform: translate(-50%, -50%) scale(1); }
            }
            @keyframes policyOut {
                from { opacity: 1; }
                to { opacity: 0; }
            }
            @keyframes policyContentOut {
                from { opacity: 1; transform: translate(-50%, -50%) scale(1); }
                to { opacity: 0; transform: translate(-50%, -50%) scale(0.85); }
            }
        `;
        document.head.appendChild(style);
    }

    document.body.appendChild(modal);

    const closeModal = () => {
        modal.children[0].style.animation = 'policyOut 0.25s ease forwards';
        modal.children[1].style.animation = 'policyContentOut 0.25s ease forwards';
        setTimeout(() => modal.remove(), 250);
    };

    modal.children[0].addEventListener('click', closeModal);
    modal.querySelector('#privacy-modal-close').addEventListener('click', closeModal);
};

// Terms and Conditions Modal (standalone for checkout page)
window.showTermsPolicy = function(e) {
    if (e) e.preventDefault();
    const existing = document.getElementById('terms-policy-modal');
    if (existing) existing.remove();

    const isAr = localStorage.getItem('lineup_lang') === 'ar';

    const title = isAr ? 'الشروط والأحكام' : 'Terms & Conditions';

    const termsAr = [
        { title: '1. الأهلية والعمر', text: 'يجب أن لا يقل عمر المستخدم عن 15 عاماً لاستخدام خدمات الموقع بشكل مستقل. إذا كنت دون هذا السن، يجب عليك استخدام الموقع تحت إشراف أحد الوالدين أو الوصي القانوني.' },
        { title: '2. حقوق الملكية الفكرية', text: 'كل ما تراه في الموقع من شعارات، تصاميم، نصوص، وصور هو ملك حصري لـ LineUp Collective. يُمنع منعاً باتاً نسخ، تقليد، أو إعادة استخدام أي جزء من محتوى الموقع لأغراض تجارية دون إذن خطي مسبق منا.' },
        { title: '3. الاستخدام المقبول', text: 'يجب استخدام الموقع لأغراض قانونية فقط. يُمنع القيام بأي فعل قد يضر بالموقع، مثل محاولات الاختراق، أو نشر فيروسات، أو مضايقة المستخدمين الآخرين.' },
        { title: '4. إخلاء المسؤولية', text: 'نحن نبذل قصارى جهدنا لضمان دقة المعلومات وعمل الموقع بكفاءة، لكننا لا نضمن خلو الموقع من الأخطاء التقنية الخارجة عن إرادتنا. LineUp غير مسؤولة عن أي خسائر مباشرة أو غير مباشرة ناتجة عن استخدام الموقع أو عدم القدرة على الوصول إليه.' },
        { title: '5. سياسة الطلبات', text: 'عند طلب أي خدمة أو منتج، يجب تزويدنا بمعلومات دقيقة وصحيحة. نحتفظ بالحق في رفض أو إلغاء أي طلب في حال وجود خطأ في التسعير أو اشتباه في عملية غير قانونية.' },
        { title: '6. التعديلات على الشروط', text: 'نحتفظ بالحق في تعديل هذه الشروط في أي وقت. سيتم نشر التعديلات فوراً على هذه الصفحة، واستمرارك في استخدام الموقع يعني موافقتك على الشروط الجديدة.' },
        { title: '7. القانون المطبق', text: 'تخضع هذه الشروط وتفسر وفقاً للقوانين المعمول بها في المملكة الأردنية الهاشمية.' }
    ];

    const termsEn = [
        { title: '1. Eligibility & Age', text: 'You must be at least 15 years old to use the site services independently. If you are under this age, you must use the site under the supervision of a parent or legal guardian.' },
        { title: '2. Intellectual Property', text: 'Everything you see on the site, including logos, designs, texts, and images, is the exclusive property of LineUp Collective. It is strictly forbidden to copy, imitate, or reuse any part of the site content for commercial purposes without prior written permission.' },
        { title: '3. Acceptable Use', text: 'The site must be used for lawful purposes only. It is prohibited to engage in any act that may harm the site, such as hacking attempts, spreading viruses, or harassing other users.' },
        { title: '4. Disclaimer', text: 'We do our best to ensure accuracy and efficient operation, but we do not guarantee the site is free from technical errors beyond our control. LineUp is not responsible for any direct or indirect losses resulting from the use of the site.' },
        { title: '5. Orders Policy', text: 'When ordering any product, you must provide accurate and correct information. We reserve the right to refuse or cancel any order in the event of a pricing error or suspicion of an illegal transaction.' },
        { title: '6. Amendments', text: 'We reserve the right to amend these terms at any time. Modifications will be posted immediately, and your continued use of the site implies acceptance of the new terms.' },
        { title: '7. Applicable Law', text: 'These terms are governed by and construed in accordance with the applicable laws of the Hashemite Kingdom of Jordan.' }
    ];

    const items = isAr ? termsAr : termsEn;

    const modal = document.createElement('div');
    modal.id = 'terms-policy-modal';
    modal.innerHTML = `
        <div style="
            position: fixed; top: 0; left: 0; width: 100%; height: 100%;
            background: rgba(0,0,0,0.5); backdrop-filter: blur(4px); z-index: 99998;
        "></div>
        <div style="
            position: fixed; top: 50%; left: 50%;
            transform: translate(-50%, -50%) scale(0.8);
            background: linear-gradient(145deg, #1a1a1a, #2d2d2d);
            border: 1px solid rgba(212, 185, 150, 0.3);
            border-radius: 16px; padding: 32px 28px; z-index: 99999;
            box-shadow: 0 25px 60px rgba(0,0,0,0.6);
            animation: policyIn 0.3s ease forwards;
            max-width: 500px; width: 90%;
            direction: ${isAr ? 'rtl' : 'ltr'};
            display: flex; flex-direction: column;
            max-height: 85vh;
        ">
            <div style="text-align: center; margin-bottom: 20px; flex-shrink: 0;">
                <div style="
                    width: 56px; height: 56px; border-radius: 50%;
                    background: rgba(160, 13, 30, 0.15);
                    display: flex; align-items: center; justify-content: center;
                    margin: 0 auto 12px;
                ">
                    <span class="material-symbols-outlined" style="color: #a00d1e; font-size: 28px;">gavel</span>
                </div>
                <h3 style="
                    color: #d4c3a1; font-size: 18px; font-weight: 700;
                    margin: 0; letter-spacing: 1px; text-transform: uppercase;
                ">${title}</h3>
            </div>
            
            <div class="custom-scrollbar" style="
                display: flex; flex-direction: column; gap: 16px; margin-bottom: 24px;
                overflow-y: auto; overflow-x: hidden; padding-right: ${isAr ? '0' : '8px'}; padding-left: ${isAr ? '8px' : '0'};
                flex-grow: 1; min-height: 0;
            ">
                ${items.map(item => `
                    <div style="
                        display: flex; flex-direction: column; gap: 6px; padding: 16px;
                        background: rgba(255,255,255,0.02); border: 1px solid rgba(255,255,255,0.05);
                        border-radius: 10px; text-align: ${isAr ? 'right' : 'left'};
                    ">
                        <h4 style="color: #d4c3a1; font-size: 14px; margin: 0; font-weight: 700;">${item.title}</h4>
                        <p style="color: #9ca3af; font-size: 13px; margin: 0; line-height: 1.6;">${item.text}</p>
                    </div>
                `).join('')}
            </div>
            
            <div style="flex-shrink: 0;">
                <button id="terms-modal-close" style="
                    background: linear-gradient(135deg, #a0091e, #c41230);
                    color: white; border: none; padding: 12px 32px;
                    border-radius: 8px; font-size: 13px; font-weight: 700;
                    letter-spacing: 1.5px; text-transform: uppercase;
                    cursor: pointer; width: 100%;
                ">${isAr ? 'فهمت' : 'Got It'}</button>
            </div>
        </div>
    `;

    if (!document.getElementById('policy-modal-style')) {
        const style = document.createElement('style');
        style.id = 'policy-modal-style';
        style.textContent = `
            @keyframes policyIn {
                from { opacity: 0; transform: translate(-50%, -50%) scale(0.8); }
                to { opacity: 1; transform: translate(-50%, -50%) scale(1); }
            }
            @keyframes policyOut {
                from { opacity: 1; }
                to { opacity: 0; }
            }
            @keyframes policyContentOut {
                from { opacity: 1; transform: translate(-50%, -50%) scale(1); }
                to { opacity: 0; transform: translate(-50%, -50%) scale(0.85); }
            }
            .custom-scrollbar::-webkit-scrollbar {
                width: 6px;
            }
            .custom-scrollbar::-webkit-scrollbar-track {
                background: rgba(255, 255, 255, 0.02);
                border-radius: 4px;
            }
            .custom-scrollbar::-webkit-scrollbar-thumb {
                background: rgba(212, 185, 150, 0.2);
                border-radius: 4px;
            }
        `;
        document.head.appendChild(style);
    } else {
        // Ensure scrollbar styles exist
        const styleEl = document.getElementById('policy-modal-style');
        if (!styleEl.textContent.includes('.custom-scrollbar')) {
            styleEl.textContent += `
                .custom-scrollbar::-webkit-scrollbar { width: 6px; }
                .custom-scrollbar::-webkit-scrollbar-track { background: rgba(255, 255, 255, 0.02); border-radius: 4px; }
                .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(212, 185, 150, 0.2); border-radius: 4px; }
            `;
        }
    }

    document.body.appendChild(modal);

    const closeModal = () => {
        modal.children[0].style.animation = 'policyOut 0.25s ease forwards';
        modal.children[1].style.animation = 'policyContentOut 0.25s ease forwards';
        setTimeout(() => modal.remove(), 250);
    };

    modal.children[0].addEventListener('click', closeModal);
    modal.querySelector('#terms-modal-close').addEventListener('click', closeModal);
};
