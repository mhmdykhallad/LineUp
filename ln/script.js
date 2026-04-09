document.addEventListener('DOMContentLoaded', () => {
    // stock check
    const STOCK_API_URL = 'https://script.google.com/macros/s/AKfycbxJEO_8z61ETWjILB16E0C-ucaUevYGlnsc4uuqHt-9ON18pFxrY7NoUWz8hCYAOMgW/exec';

    window.lineupStock = null; // global stock ref

    // global size calculation function for both home and collection pages
    window.calculateSize = function(h, w, name) {
        if (!h || !w) return null;
        var isTop4 = ['Liverpool Home', 'Real Madrid Home', 'Barcelona Home', 'Arsenal Home'].includes(name);
        
        // Base size on weight
        var sizeScore = 3; // L
        if (w < 60) sizeScore = 1; // S
        else if (w >= 60 && w < 73) sizeScore = 2; // M
        else if (w >= 73 && w < 84) sizeScore = 3; // L
        else if (w >= 84 && w < 96) sizeScore = 4; // XL
        else if (w >= 96 && w < 108) sizeScore = 5; // XXL
        else if (w >= 108) sizeScore = 6; // XXXL

        // Adjust for height (ensure length is adequate)
        var minSizeByHeight = 1;
        if (h >= 190) minSizeByHeight = 4; // At least XL for >190cm
        else if (h >= 180) minSizeByHeight = 3; // At least L for >180cm
        else if (h >= 170) minSizeByHeight = 2; // At least M for >170cm

        // Take the larger of the two to ensure it fits both chest and length
        var finalScore = Math.max(sizeScore, minSizeByHeight);

        // Player versions (Top 4) run slightly tighter
        if (isTop4) {
            if (w > 90 && h < 185) {
                finalScore = Math.min(finalScore + 1, 6);
            }
        }

        const sizeMap = {1: 'S', 2: 'M', 3: 'L', 4: 'XL', 5: 'XXL', 6: 'XXXL'};
        return sizeMap[finalScore] || 'L';
    };

    // global stock validation function
    window.checkSizeStock = function(name, size) {
        if (!window.lineupStock || !window.lineupStock[name]) return true; // API fail fallback
        
        let cartQty = 0;
        try {
            let cart = JSON.parse(localStorage.getItem('lineup_cart')) || [];
            cartQty = cart.filter(item => item.name === name + ' (' + size + ')').length;
        } catch(e) {}
        
        const availableStock = window.lineupStock[name][size] || 0;
        return (availableStock - cartQty) > 0;
    };

    // out of stock popup
    const showStockWarning = () => {
        const existing = document.getElementById('stock-warning-toast');
        if (existing) existing.remove();

        const toast = document.createElement('div');
        toast.id = 'stock-warning-toast';
        toast.innerHTML = `
            <div style="
                position: fixed;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                background: rgba(0,0,0,0.5);
                backdrop-filter: blur(4px);
                z-index: 99998;
            "></div>
            <div style="
                position: fixed;
                top: 50%;
                left: 50%;
                transform: translate(-50%, -50%) scale(0.8);
                background: linear-gradient(145deg, #1a1a1a, #2d2d2d);
                border: 1px solid rgba(212, 185, 150, 0.3);
                border-radius: 16px;
                padding: 32px 40px;
                z-index: 99999;
                text-align: center;
                box-shadow: 0 25px 60px rgba(0,0,0,0.6);
                animation: stockWarningIn 0.3s ease forwards;
                max-width: 340px;
                width: 90%;
            ">
                <div style="
                    width: 56px;
                    height: 56px;
                    border-radius: 50%;
                    background: rgba(220, 53, 69, 0.15);
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    margin: 0 auto 16px;
                ">
                    <span class="material-symbols-outlined" style="color: #dc3545; font-size: 28px;">inventory</span>
                </div>
                <h3 style="
                    color: #f5f0eb;
                    font-size: 18px;
                    font-weight: 700;
                    margin: 0 0 8px;
                    letter-spacing: 1px;
                    text-transform: uppercase;
                ">${(window.t && typeof window.t === 'function') ? window.t('Out of Stock') : 'Out of Stock'}</h3>
                <p style="
                    color: #999;
                    font-size: 14px;
                    margin: 0 0 24px;
                    line-height: 1.5;
                ">${(window.t && typeof window.t === 'function') ? window.t("Sorry, there isn't enough quantity available for this item.") : "Sorry, there isn't enough quantity available for this item."}</p>
                <button onclick="document.getElementById('stock-warning-toast').remove()" style="
                    background: linear-gradient(135deg, #a0091e, #c41230);
                    color: white;
                    border: none;
                    padding: 10px 32px;
                    border-radius: 8px;
                    font-size: 13px;
                    font-weight: 700;
                    letter-spacing: 1.5px;
                    text-transform: uppercase;
                    cursor: pointer;
                    transition: transform 0.2s, box-shadow 0.2s;
                ">OK</button>
            </div>
        `;

        if (!document.getElementById('stock-warning-style')) {
            const style = document.createElement('style');
            style.id = 'stock-warning-style';
            style.textContent = `
                @keyframes stockWarningIn {
                    from { opacity: 0; transform: translate(-50%, -50%) scale(0.8); }
                    to { opacity: 1; transform: translate(-50%, -50%) scale(1); }
                }
            `;
            document.head.appendChild(style);
        }

        document.body.appendChild(toast);
        toast.querySelector('div').addEventListener('click', () => toast.remove());
    };

    const applyStockVisibility = (inventory) => {
        const productCards = document.querySelectorAll('.product-card[data-product]');

        productCards.forEach(card => {
            const productName = card.getAttribute('data-product');
            const productStock = inventory[productName];

            if (!productStock) return;

            const allSizes = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL'];
            let availableSizesCount = 0;

            const hiddenSelect = card.querySelector('.size-dropdown');
            const customOptionsContainer = card.querySelector('.custom-options');
            const selectedValueSpan = card.querySelector('.selected-value');
            let firstAvailableSize = null;

            allSizes.forEach(size => {
                const stock = productStock[size] || 0;

                if (stock <= 0) {
                    if (hiddenSelect) {
                        const option = hiddenSelect.querySelector(`option[value="${size}"]`);
                        if (option) option.remove();
                    }
                    if (customOptionsContainer) {
                        const customOption = customOptionsContainer.querySelector(`.option-item[data-value="${size}"]`);
                        if (customOption) customOption.remove();
                    }
                } else {
                    availableSizesCount++;
                    if (!firstAvailableSize) firstAvailableSize = size;
                }
            });

            if (availableSizesCount === 0) {
                card.style.display = 'none';
            } else {
                // Default size priority: M → L → S → first available
                const defaultPriority = ['M', 'L', 'S'];
                let preferredDefault = firstAvailableSize;
                for (const size of defaultPriority) {
                    if (productStock[size] && productStock[size] > 0) {
                        preferredDefault = size;
                        break;
                    }
                }
                if (selectedValueSpan && preferredDefault) {
                    selectedValueSpan.textContent = `Size: ${preferredDefault}`;
                }
                if (hiddenSelect && preferredDefault) {
                    hiddenSelect.value = preferredDefault;
                }
            }
        });
    };

    // apply cached stock first
    const cachedStock = localStorage.getItem('lineup_stock');
    if (cachedStock) {
        try {
            const parsed = JSON.parse(cachedStock);
            window.lineupStock = parsed;
            applyStockVisibility(parsed);
        } catch (e) { /* ignore parse errors */ }
    }

    // then fetch fresh data
    fetch(STOCK_API_URL)
        .then(response => response.json())
        .then(inventory => {
            localStorage.setItem('lineup_stock', JSON.stringify(inventory));
            window.lineupStock = inventory;
            if (!cachedStock) {
                applyStockVisibility(inventory);
            }

            // auto-add missing products to sheet
            const pageProducts = document.querySelectorAll('.product-card[data-product]');
            pageProducts.forEach(card => {
                const name = card.getAttribute('data-product');
                if (name && !inventory[name]) {
                    fetch(STOCK_API_URL + '?action=addProduct&product=' + encodeURIComponent(name))
                        .then(r => r.json())
                        .then(updated => {
                            localStorage.setItem('lineup_stock', JSON.stringify(updated));
                        })
                        .catch(() => {});
                }
            });
        })
        .catch(error => {
            console.warn('Could not fetch stock data:', error);
        });

    // mobile menu
    const menuToggles = document.querySelectorAll('.menu-toggle');
    const nav = document.querySelector('nav');

    if (menuToggles.length > 0 && nav) {
        menuToggles.forEach(toggle => {
            toggle.addEventListener('click', (e) => {
                e.stopPropagation();
                nav.classList.toggle('active');
                menuToggles.forEach(t => {
                    const icon = t.querySelector('.material-icons-round');
                    if (icon) {
                        icon.textContent = nav.classList.contains('active') ? 'close' : (icon.getAttribute('data-original') || 'menu');
                    }
                });
            });
        });

        nav.querySelectorAll('a').forEach(link => {
            link.addEventListener('click', () => {
                nav.classList.remove('active');
                menuToggles.forEach(t => {
                    const icon = t.querySelector('.material-icons-round');
                    if (icon) icon.textContent = icon.getAttribute('data-original') || 'menu';
                });
            });
        });

        // Close mobile menu when clicking outside
        document.addEventListener('click', (e) => {
            if (nav.classList.contains('active') && !e.target.closest('nav')) {
                nav.classList.remove('active');
                menuToggles.forEach(t => {
                    const icon = t.querySelector('.material-icons-round');
                    if (icon) icon.textContent = icon.getAttribute('data-original') || 'menu';
                });
            }
        });
    }

    const searchIcons = document.querySelectorAll('.search-icon');
    const searchOverlay = document.querySelector('.search-overlay');
    const closeSearch = document.querySelector('.close-search');
    const searchInput = document.getElementById('search-input');

    if (searchIcons.length > 0 && searchOverlay && closeSearch) {
        searchIcons.forEach(icon => {
            icon.addEventListener('click', () => {
                searchOverlay.classList.add('active');
                setTimeout(() => searchInput.focus(), 100);
            });
        });

        closeSearch.addEventListener('click', () => {
            searchOverlay.classList.remove('active');
        });
        searchOverlay.addEventListener('click', (e) => {
            if (e.target === searchOverlay) {
                searchOverlay.classList.remove('active');
            }
        });

        searchInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                const term = searchInput.value.trim();
                if (term) {
                    if (document.querySelector('.product-grid') && typeof performSearch === 'function') {
                        performSearch(term);
                        const newUrl = window.location.protocol + "//" + window.location.host + window.location.pathname + '?q=' + encodeURIComponent(term);
                        window.history.pushState({ path: newUrl }, '', newUrl);
                        searchOverlay.classList.remove('active');
                    } else {
                        window.location.href = `collection.html?q=${encodeURIComponent(term)}`;
                    }
                }
            }
        });
    }

    // search
    window.performSearch = (query) => {
        if (!query) return;

        const products = document.querySelectorAll('.product-card');

        let matchCount = 0;

        // arabic search support
        const translationMap = {
            'ليفربول': 'liverpool',
            'مدريد': 'madrid',
            'ريال': 'real',
            'برشلونة': 'barcelona',
            'برشلونه': 'barcelona', // Variation with 'h' instead of 'taa marbuta'
            'ارسنال': 'arsenal',
            'قميص': 'home', // 'Shirt' -> approx 'Home' or just general match
            'طقم': 'jersey',
            'ملابس': 'collection',
            'اساسي': 'home',
        };

        let processedQuery = query.toLowerCase().trim();
        for (const [arabic, english] of Object.entries(translationMap)) {
            if (processedQuery.includes(arabic)) {
                processedQuery = english;
                break;
            }
        }

        const newTitle = document.getElementById('collection-title');

        if (newTitle) {
            newTitle.dataset.query = query;
            const updateTitleLang = () => {
                const currentQuery = newTitle.dataset.query;
                const isAr = localStorage.getItem('lineup_lang') === 'ar';
                const resultsText = isAr ? 'نتائج البحث عن:' : 'Results for:';
                newTitle.innerHTML = `
                    <span class="h-px w-12 bg-primary flex-shrink-0"></span>
                    <span dir="${isAr ? 'rtl' : 'ltr'}">${resultsText} "${currentQuery}"</span>
                `;
            };
            
            updateTitleLang();
            
            if (!newTitle.dataset.langBound) {
                newTitle.dataset.langBound = 'true';
                document.addEventListener('click', (e) => {
                    if (e.target && e.target.id === 'i18n-toggle') {
                        setTimeout(() => {
                            if (newTitle.dataset.query) {
                                updateTitleLang();
                            }
                        }, 50);
                    }
                });
            }
        }

        const existingMsg = document.querySelector('.no-results-msg');
        if (existingMsg) existingMsg.remove();

        products.forEach(card => {
            let name = card.getAttribute('data-product');
            if (!name) name = card.querySelector('.product-name').textContent;
            name = name.replace(/\s+/g, ' ').trim().toLowerCase();

            let category = card.querySelector('.product-category').textContent.replace(/\s+/g, ' ').trim().toLowerCase();
            if (window.translations && window.translations.ar) {
                for (const [eng, ar] of Object.entries(window.translations.ar)) {
                    if (ar.toLowerCase() === category) {
                        category = eng.toLowerCase();
                        break;
                    }
                }
            }

            if (name.includes(processedQuery) || category.includes(processedQuery)) {
                card.style.display = 'block';
                setTimeout(() => {
                    card.style.opacity = '1';
                    card.style.transform = 'translateY(0)';
                }, 10);
                matchCount++;
            } else {
                card.style.display = 'none';
            }
        });

        if (matchCount === 0) {
            var grid = document.querySelector('.product-grid');
            var msg = document.createElement('div');
            msg.className = 'no-results-msg col-span-full'; // Tailwind col-span-full for grid
            msg.style.textAlign = 'center';
            msg.style.fontSize = '1.2rem';
            msg.style.color = '#9ca3af'; // text-gray-400
            msg.style.padding = '3rem';
            msg.textContent = `No products found matching "${query}".`;
            grid.appendChild(msg);
        }
    };

    const params = new URLSearchParams(window.location.search);
    const query = params.get('q');
    if (query && document.querySelector('.product-grid')) {
        window.performSearch(query);
    }

    // cart
    let cart = JSON.parse(localStorage.getItem('lineup_cart')) || [];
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

    const addButtons = document.querySelectorAll('.add-btn');
    const cartBadges = document.querySelectorAll('.cart-badge');
    const cartIcons = document.querySelectorAll('.cart-icon');
    const cartSidebar = document.querySelector('.cart-sidebar');
    const cartOverlay = document.querySelector('.cart-overlay');
    const closeCartBtn = document.querySelector('.close-cart');
    const cartItemsContainer = document.querySelector('.cart-items');
    const cartTotalPrice = document.getElementById('cart-total-price');
    const toast = document.getElementById('toast');

    const updateCartUI = () => {
        // badges
        if (cartBadges.length > 0) {
            cartBadges.forEach(badge => {
                badge.textContent = cart.length;
                if (cart.length > 0) {
                    badge.classList.remove('hidden');
                } else {
                    // badge.classList.add('hidden');
                }
            });
        }

        if (cartItemsContainer) {
            cartItemsContainer.innerHTML = '';
            let total = 0;

            if (cart.length === 0) {
                cartItemsContainer.innerHTML = `
                    <div class="flex flex-col items-center justify-center h-full text-center mt-20 opacity-70">
                        <span class="material-icons-round text-6xl text-primary/40 mb-4 inline-block">shopping_bag</span>
                        <p class="text-sand/80 text-sm uppercase tracking-widest font-bold mb-2">Your basket is empty</p>
                        <p class="text-xs text-sand/50 max-w-[200px] mx-auto">Looks like you haven't added any items yet.</p>
                    </div>
                `;
            } else {
                let cartHTML = '<div class="space-y-4">';
                cart.forEach((item, index) => {
                    total += parseFloat(item.price);
                    let cartDisplayName = item.name;
                    if (window.t && typeof window.t === 'function') {
                        const sizeMatch = item.name.match(/^(.+?)\s*\(([^)]+)\)$/);
                        if (sizeMatch) {
                            cartDisplayName = `${window.t(sizeMatch[1])} (${sizeMatch[2]})`;
                        } else {
                            cartDisplayName = window.t(item.name);
                        }
                    }
                    cartHTML += `
                        <div class="cart-item relative flex items-stretch gap-4 bg-background-dark/50 p-3 rounded-2xl border border-primary/5 hover:border-primary/20 hover:bg-background-dark transition-all duration-300 group shadow-lg">
                            <div class="w-20 h-24 rounded-xl overflow-hidden bg-white/5 flex-shrink-0 relative">
                                <div class="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent pointer-events-none"></div>
                                <img src="${item.img}" alt="${item.name}" class="w-full h-full object-cover transform group-hover:scale-110 transition-transform duration-500">
                            </div>
                            <div class="flex-1 min-w-0 py-1 flex flex-col justify-between">
                                <div>
                                    <h4 class="text-sand text-[13px] font-bold uppercase tracking-wide leading-snug line-clamp-2 pr-6">${cartDisplayName}</h4>
                                </div>
                                <div class="flex items-end justify-between mt-2">
                                    <p class="text-primary font-bold text-sm tracking-widest">JOD ${item.price}</p>
                                </div>
                            </div>
                            <button class="remove-item absolute top-3 right-3 w-8 h-8 rounded-full bg-white/5 border border-white/5 flex items-center justify-center text-sand/60 hover:text-red-500 hover:bg-red-500/10 hover:border-red-500/30 transition-all opacity-0 group-hover:opacity-100" data-index="${index}">
                                <span class="material-icons-round text-[15px] pointer-events-none">delete</span>
                            </button>
                        </div>
                    `;
                });
                cartHTML += '</div>';
                cartItemsContainer.innerHTML = cartHTML;
            }

            if (cartTotalPrice) {
                cartTotalPrice.textContent = `JOD ${Math.ceil(total).toFixed(2)}`;
            }

            document.querySelectorAll('.remove-item').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    const index = parseInt(e.currentTarget.dataset.index);
                    removeItem(index);
                });
            });
        }

        localStorage.setItem('lineup_cart', JSON.stringify(cart));
    };

    const addItem = (name, price, img) => {
        cart.push({ name, price, img });
        updateCartUI();
        showToast(name);

        const baseName = name.replace(/\s*\(.*\)$/, '');
        let popularity = JSON.parse(localStorage.getItem('lineup_product_popularity')) || {};
        popularity[baseName] = (popularity[baseName] || 0) + 1;
        localStorage.setItem('lineup_product_popularity', JSON.stringify(popularity));

        cartBadges.forEach(badge => {
            badge.style.transform = 'scale(1.5)';
            setTimeout(() => badge.style.transform = 'scale(1)', 200);
        });
    };
    
    // allow dynamic HTML to add items
    window.addCartItem = addItem;
    window.updateCartUI = updateCartUI;

    const removeItem = (index) => {
        cart.splice(index, 1);
        updateCartUI();
    };

    const showToast = (productName) => {
        const addedText = (window.t && typeof window.t === 'function') ? window.t('added to cart!') : 'added to cart!';
        let displayName = productName;
        const isAr = localStorage.getItem('lineup_lang') === 'ar';
        if (window.t && typeof window.t === 'function') {
            const sizeMatch = productName.match(/^(.+?)\s*\(([^)]+)\)$/);
            if (sizeMatch) {
                const translatedName = window.t(sizeMatch[1]);
                displayName = isAr ? `\u200F(${sizeMatch[2]}) ${translatedName}` : `${translatedName} (${sizeMatch[2]})`;
            } else {
                displayName = window.t(productName);
            }
        }
        toast.textContent = isAr ? `${addedText} ${displayName}` : `${displayName} ${addedText}`;
        toast.classList.add('show');
        setTimeout(() => {
            toast.classList.remove('show');
        }, 3000);
    };

    let langToggleTimeout;
    const toggleCart = (show) => {
        const langToggle = document.getElementById('i18n-toggle');
        if (show) {
            cartSidebar.classList.add('active');
            cartOverlay.classList.add('active');
            if (langToggle) {
                langToggle.classList.add('opacity-0', 'scale-90', 'pointer-events-none');
            }
        } else {
            cartSidebar.classList.remove('active');
            cartOverlay.classList.remove('active');
            if (langToggle) {
                langToggleTimeout = setTimeout(() => {
                    langToggle.classList.remove('opacity-0', 'scale-90', 'pointer-events-none');
                }, 125);
            }
        }
    };

    if (toast) {
        toast.addEventListener('click', () => {
            window.location.href = 'checkout.html';
        });
    }
    addButtons.forEach(btn => {
        btn.addEventListener('click', function() {
            const name = this.getAttribute('data-name');
            const price = this.getAttribute('data-price');
            const img = this.getAttribute('data-img');

            const productCard = this.closest('.product-card');
            const sizeSelect = productCard.querySelector('.size-dropdown');
            const size = sizeSelect ? sizeSelect.value : 'M';

            if (window.lineupStock && window.lineupStock[name]) {
                const availableStock = window.lineupStock[name][size] || 0;
                const nameWithSizeCheck = `${name} (${size})`;
                const currentCart = JSON.parse(localStorage.getItem('lineup_cart') || '[]');
                const currentQty = currentCart.filter(item => item.name === nameWithSizeCheck).length;

                if (currentQty >= availableStock) {
                    showStockWarning();
                    return;
                }
            }

            const nameWithSize = `${name} (${size})`;

            addItem(nameWithSize, price, img);
        });
    });

    if (cartIcons.length > 0) {
        cartIcons.forEach(icon => {
            icon.addEventListener('click', () => toggleCart(true));
        });
    }

    if (closeCartBtn) {
        closeCartBtn.addEventListener('click', () => toggleCart(false));
    }

    if (cartOverlay) {
        cartOverlay.addEventListener('click', () => toggleCart(false));
    }


    // gallery images
    const productImages = {
        'Liverpool Home': [
            'assets/liverpool_home_1.webp',
            'assets/liverpool_home_2.jpg',
            'assets/liverpool_home_3.jpg',
            'assets/liverpool_home_4.jpg',
            'assets/liverpool_home_5.webp'
        ],
        'Real Madrid Home': [
            'assets/real_madrid_home_1.webp',
            'assets/real_madrid_home_2.webp',
            'assets/real_madrid_home_3.jpg',
            'assets/real_madrid_home_4.jpg',
            'assets/real_madrid_home_5.jpg'
        ],
        'Barcelona Home': [
            'assets/barcelona_home_1.jpg',
            'assets/barcelona_home_2.jpg',
            'assets/barcelona_home_3.png',
            'assets/barcelona_home_4.png',
            'assets/barcelona_home_5.png'
        ],
        'Arsenal Home': [
            'assets/arsenal_home_1.jpg',
            'assets/arsenal_home_2.jpg',
            'assets/arsenal_home_3.jpg',
            'assets/arsenal_home_4.jpg',
            'assets/arsenal_home_5.jpg'
        ]
    };

    // preload
    Object.values(productImages).forEach(arr => {
        arr.forEach(src => { new Image().src = src; });
    });

    const SLIDE_DURATION = 250;
    const SLIDE_EASING = 'cubic-bezier(0.4, 0, 0.2, 1)';

    const slideProductImage = (container, direction) => {
        if (container.dataset.isAnimating === 'true') return;
        container.dataset.isAnimating = 'true';

        const imgEl = container.querySelector('.current-img');
        const productName = container.getAttribute('data-product') || container.querySelector('.product-name').textContent.trim();

        let currentIndex = parseInt(imgEl.getAttribute('data-index') || '0');
        const images = productImages[productName] || [imgEl.src];

        if (direction > 0) {
            currentIndex = (currentIndex + 1) % images.length;
        } else {
            currentIndex = (currentIndex - 1 + images.length) % images.length;
        }

        const clone = imgEl.cloneNode(true);
        clone.style.position = 'absolute';
        clone.style.top = '0';
        clone.style.left = '0';
        clone.style.width = '100%';
        clone.style.height = '100%';
        clone.style.zIndex = '5';
        clone.style.transition = `opacity ${SLIDE_DURATION}ms ${SLIDE_EASING}`;
        clone.style.transform = window.getComputedStyle(imgEl).transform; 
        
        imgEl.parentNode.appendChild(clone);
        imgEl.src = images[currentIndex];
        imgEl.setAttribute('data-index', currentIndex);
        
        void clone.offsetWidth; // force reflow of clone

        clone.style.opacity = '0';

        setTimeout(() => {
            if (clone.parentNode) {
                clone.parentNode.removeChild(clone);
            }
            container.dataset.isAnimating = 'false';
        }, SLIDE_DURATION);
    };

    document.addEventListener('click', (e) => {
        if (e.target.classList.contains('slider-arrow')) {
            e.preventDefault();
            e.stopPropagation();

            const arrow = e.target;
            const container = arrow.closest('.product-card');
            const isNext = arrow.classList.contains('next');
            slideProductImage(container, isNext ? 1 : -1);
        }
    });

    // swipe
    let touchStartX = 0, touchStartY = 0;
    let touchCard = null;
    const SWIPE_THRESHOLD = 50;

    document.addEventListener('touchstart', (e) => {
        const card = e.target.closest('.product-card');
        if (card && e.target.closest('.gallery-container')) {
            touchStartX = e.touches[0].clientX;
            touchStartY = e.touches[0].clientY;
            touchCard = card;
        }
    }, { passive: true });

    document.addEventListener('touchend', (e) => {
        if (!touchCard) return;

        const touchEndX = e.changedTouches[0].clientX;
        const touchEndY = e.changedTouches[0].clientY;
        const deltaX = touchEndX - touchStartX;
        const deltaY = touchEndY - touchStartY;
        if (Math.abs(deltaX) > SWIPE_THRESHOLD && Math.abs(deltaX) > Math.abs(deltaY)) {
            slideProductImage(touchCard, deltaX < 0 ? 1 : -1);
        }

        touchCard = null;
    }, { passive: true });

    // lightbox
    const lightbox = document.getElementById('lightbox-modal');
    if (lightbox) {
        const lightboxImg = document.getElementById('lightbox-img');
        const closeBtn = lightbox.querySelector('.close-lightbox');
        const prevBtn = lightbox.querySelector('.lightbox-arrow.prev');
        const nextBtn = lightbox.querySelector('.lightbox-arrow.next');

        const closeLightbox = () => {
            lightbox.classList.remove('active');
            setTimeout(() => {
                if (!lightbox.classList.contains('active')) {
                    lightboxImg.src = '';
                }
            }, 300);
        };

        if (closeBtn) closeBtn.addEventListener('click', closeLightbox);

        lightbox.addEventListener('click', (e) => {
            if (e.target === lightbox || e.target.classList.contains('lightbox-container')) {
                closeLightbox();
            }
        });

        const updateLightboxImage = (direction) => {
            const productName = lightboxImg.getAttribute('data-product');
            const images = productImages[productName];

            if (images && images.length > 0) {
                let currentIndex = parseInt(lightboxImg.getAttribute('data-index') || '0');
                if (direction === 'next') {
                    currentIndex = (currentIndex + 1) % images.length;
                } else {
                    currentIndex = (currentIndex - 1 + images.length) % images.length;
                }
                
                const clone = lightboxImg.cloneNode(true);
                clone.style.position = 'absolute';
                clone.style.top = '0';
                clone.style.left = '0';
                clone.style.width = '100%';
                clone.style.height = '100%';
                clone.style.zIndex = '5';
                clone.style.transition = `opacity ${SLIDE_DURATION}ms ${SLIDE_EASING}`;
                clone.style.transform = window.getComputedStyle(lightboxImg).transform;
                
                lightboxImg.parentNode.appendChild(clone);
                lightboxImg.src = images[currentIndex];
                lightboxImg.setAttribute('data-index', currentIndex);

                void clone.offsetWidth; // force reflow of clone

                clone.style.opacity = '0';

                setTimeout(() => {
                    if (clone.parentNode) {
                        clone.parentNode.removeChild(clone);
                    }
                }, SLIDE_DURATION);
            }
        };

        if (prevBtn) {
            prevBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                updateLightboxImage('prev');
            });
        }

        if (nextBtn) {
            nextBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                updateLightboxImage('next');
            });
        }

        document.addEventListener('keydown', (e) => {
            if (!lightbox.classList.contains('active')) return;
            if (e.key === 'Escape') closeLightbox();
        });
    }

    let lastClickedImage = null;

    document.addEventListener('click', (e) => {
        if (e.target.classList.contains('current-img')) {
            // mobile needs double tap
            if (window.innerWidth < 768) {
                if (lastClickedImage !== e.target) {
                    e.preventDefault();
                    e.stopPropagation();
                    lastClickedImage = e.target;
                    return;
                }
            }

            const lightbox = document.getElementById('lightbox-modal');
            const lightboxImg = document.getElementById('lightbox-img');
            const container = e.target.closest('.product-card');
            const productName = container.getAttribute('data-product') || container.querySelector('.product-name').textContent.trim();
            const currentIndex = e.target.getAttribute('data-index') || '0';

            if (lightbox && lightboxImg) {
                lightboxImg.onload = () => {
                    const maxW = window.innerWidth * 0.9;
                    const maxH = window.innerHeight * 0.9;
                    const imgRatio = lightboxImg.naturalWidth / lightboxImg.naturalHeight;
                    const screenRatio = maxW / maxH;

                    if (imgRatio > screenRatio) {
                        lightboxImg.style.width = `${maxW}px`;
                        lightboxImg.style.height = 'auto';
                    } else {
                        lightboxImg.style.width = 'auto';
                        lightboxImg.style.height = `${maxH}px`;
                    }
                };

                lightboxImg.src = e.target.src;
                lightboxImg.setAttribute('data-product', productName);
                lightboxImg.setAttribute('data-index', currentIndex);
                lightbox.classList.add('active');
            }
        } else {
            if (window.innerWidth < 768) {
                lastClickedImage = null;
            }
        }
    });
    // custom size dropdown
    const setupCustomDropdowns = () => {
        const selectors = document.querySelectorAll('.size-selector-custom');
        selectors.forEach(selector => {
            const trigger = selector.querySelector('.selector-trigger');
            const menu = selector.querySelector('.custom-options');
            const select = selector.querySelector('select');
            const selectedValueSpan = selector.querySelector('.selected-value');
            const arrow = selector.querySelector('.material-icons-round'); // Specific class

            if (!trigger || !menu || !select || !selectedValueSpan) return;

            trigger.addEventListener('click', (e) => {
                e.stopPropagation();
                document.querySelectorAll('.custom-options').forEach(el => {
                    if (el !== menu) el.classList.add('hidden');
                });
                document.querySelectorAll('.material-icons-round').forEach(el => {
                    if (el !== arrow && el.closest('.selector-trigger')) el.style.transform = 'rotate(0deg)';
                });

                menu.classList.toggle('hidden');
                if (arrow) arrow.style.transform = menu.classList.contains('hidden') ? 'rotate(0deg)' : 'rotate(180deg)';
            });

            menu.querySelectorAll('.option-item').forEach(option => {
                option.addEventListener('click', (e) => {
                    e.stopPropagation();
                    const value = option.getAttribute('data-value');
                    const text = option.textContent;

                    selectedValueSpan.textContent = `Size: ${text}`;

                    select.value = value;

                    menu.classList.add('hidden');
                    if (arrow) arrow.style.transform = 'rotate(0deg)';
                });
            });
        });

        document.addEventListener('click', () => {
            document.querySelectorAll('.custom-options').forEach(el => el.classList.add('hidden'));
            document.querySelectorAll('.selector-trigger .material-icons-round').forEach(el => el.style.transform = 'rotate(0deg)');
        });
    };
    setupCustomDropdowns();

    updateCartUI();
});

// contact form
window.sendContactMessage = async (e) => {
    e.preventDefault();
    const btn = e.target.querySelector('button[type="submit"]');
    const originalText = btn.textContent;
    btn.disabled = true;
    btn.textContent = 'Sending...';

    const name = document.getElementById('contact-name').value;
    const email = document.getElementById('contact-email').value;
    const message = document.getElementById('contact-message').value;

    try {
        await fetch('https://script.google.com/macros/s/AKfycbzpFWgGiYu2XBokYmU6tyYTLbZbmXbRknSIRCAGEHCnsGFmqD4MCHmINXm_qaK7z_vVGw/exec', {
            method: 'POST',
            mode: 'no-cors',
            headers: { 'Content-Type': 'text/plain' },
            body: JSON.stringify({ type: 'contact', name, email, message })
        });

        alert('Message sent successfully!');
        e.target.reset();
    } catch (error) {
        console.error('Error sending message:', error);
        alert('Failed to send message. Please try again.');
    } finally {
        if (btn) {
            btn.disabled = false;
            btn.textContent = originalText;
        }
    }
};

// Shipping & Returns Policy Modal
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
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0,0,0,0.5);
            backdrop-filter: blur(4px);
            z-index: 99998;
        "></div>
        <div style="
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%) scale(0.8);
            background: linear-gradient(145deg, #1a1a1a, #2d2d2d);
            border: 1px solid rgba(212, 185, 150, 0.3);
            border-radius: 16px;
            padding: 32px 28px;
            z-index: 99999;
            box-shadow: 0 25px 60px rgba(0,0,0,0.6);
            animation: stockWarningIn 0.3s ease forwards;
            max-width: 400px;
            width: 90%;
            direction: ${isAr ? 'rtl' : 'ltr'};
        ">
            <div style="text-align: center; margin-bottom: 20px;">
                <div style="
                    width: 56px;
                    height: 56px;
                    border-radius: 50%;
                    background: rgba(160, 13, 30, 0.15);
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    margin: 0 auto 12px;
                ">
                    <span class="material-symbols-outlined" style="color: #a00d1e; font-size: 28px;">package_2</span>
                </div>
                <h3 style="
                    color: #d4c3a1;
                    font-size: 18px;
                    font-weight: 700;
                    margin: 0;
                    letter-spacing: 1px;
                    text-transform: uppercase;
                ">${title}</h3>
            </div>
            <div style="display: flex; flex-direction: column; gap: 16px; margin-bottom: 24px;">
                ${items.map(item => `
                    <div style="
                        display: flex;
                        align-items: flex-start;
                        gap: 12px;
                        padding: 12px;
                        background: rgba(255,255,255,0.03);
                        border: 1px solid rgba(255,255,255,0.06);
                        border-radius: 10px;
                    ">
                        <span class="material-symbols-outlined" style="color: #a00d1e; font-size: 22px; flex-shrink: 0; margin-top: 1px;">${item.icon}</span>
                        <p style="color: #ccc; font-size: 13px; margin: 0; line-height: 1.6;">${item.text}</p>
                    </div>
                `).join('')}
            </div>
            <button id="shipping-policy-close-btn" style="
                background: linear-gradient(135deg, #a0091e, #c41230);
                color: white;
                border: none;
                padding: 10px 32px;
                border-radius: 8px;
                font-size: 13px;
                font-weight: 700;
                letter-spacing: 1.5px;
                text-transform: uppercase;
                cursor: pointer;
                width: 100%;
                transition: transform 0.2s, box-shadow 0.2s;
            ">${isAr ? 'فهمت' : 'Got It'}</button>
        </div>
    `;

    if (!document.getElementById('policy-modal-style')) {
        const style = document.createElement('style');
        style.id = 'policy-modal-style';
        style.textContent = `
            @keyframes stockWarningIn {
                from { opacity: 0; transform: translate(-50%, -50%) scale(0.8); }
                to { opacity: 1; transform: translate(-50%, -50%) scale(1); }
            }
            @keyframes policyModalOut {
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
        const overlay = modal.children[0];
        const content = modal.children[1];
        overlay.style.animation = 'policyModalOut 0.25s ease forwards';
        content.style.animation = 'policyContentOut 0.25s ease forwards';
        setTimeout(() => modal.remove(), 250);
    };

    modal.children[0].addEventListener('click', closeModal);
    modal.querySelector('button').addEventListener('click', (e) => {
        e.preventDefault();
        closeModal();
    });
};

document.addEventListener('DOMContentLoaded', () => {
    // Drag to scroll functionality for horizontal containers
    const makeScrollable = (ele) => {
        if (!ele) return;
        let isDown = false;
        let startX;
        let scrollLeft;

        ele.addEventListener('mousedown', (e) => {
            isDown = true;
            startX = e.pageX - ele.offsetLeft;
            scrollLeft = ele.scrollLeft;
            ele.style.cursor = 'grabbing';
            ele.style.userSelect = 'none'; // prevent text highlighting
        });
        ele.addEventListener('mouseleave', () => {
            isDown = false;
            ele.style.cursor = 'grab';
            ele.style.userSelect = '';
        });
        ele.addEventListener('mouseup', () => {
            isDown = false;
            ele.style.cursor = 'grab';
            ele.style.userSelect = '';
        });
        ele.addEventListener('mousemove', (e) => {
            if (!isDown) return;
            e.preventDefault();
            const x = e.pageX - ele.offsetLeft;
            const walk = (x - startX) * 2; // Scroll-fast
            ele.scrollLeft = scrollLeft - walk;
        });
        
        ele.style.cursor = 'grab';
    };

    makeScrollable(document.getElementById('category-filters'));
});
