document.addEventListener('DOMContentLoaded', () => {
    // Inject custom font for Arabic if needed (Tajawal is great for luxury)
    const fontUrl = "https://fonts.googleapis.com/css2?family=Tajawal:wght@400;500;700;900&display=swap";
    if (!document.querySelector(`link[href="${fontUrl}"]`)) {
        const link = document.createElement('link');
        link.href = fontUrl;
        link.rel = 'stylesheet';
        document.head.appendChild(link);
    }

    // Add CSS rules for Arabic
    const style = document.createElement('style');
    style.textContent = `
        .ar-active {
            font-family: 'Tajawal', sans-serif !important;
        }
        .ar-active .tracking-[0.2em],
        .ar-active .tracking-[0.3em],
        .ar-active .tracking-[0.4em],
        .ar-active .tracking-[0.5em],
        .ar-active .tracking-widest {
            letter-spacing: normal !important; 
        }
        /* RTL Fixes removed as per request to keep direction from flipping */
        .ar-active #policy-label {
            flex-direction: row-reverse;
        }
    `;
    document.head.appendChild(style);

    // Inject the floating toggle button
    const toggleBtn = document.createElement('button');
    toggleBtn.id = 'i18n-toggle';
    toggleBtn.className = 'fixed bottom-6 right-6 z-[100] w-12 h-12 bg-primary/90 hover:bg-white text-white hover:text-primary border border-primary/50 hover:border-primary rounded-full shadow-[0_0_20px_rgba(160,13,30,0.4)] flex items-center justify-center font-bold font-sans text-xs transition-all backdrop-blur-md cursor-pointer';
    document.body.appendChild(toggleBtn);

    // Provide window.t for dynamic JS translation requests
    window.t = function(str) {
        if (!str) return str;
        const lang = localStorage.getItem('lineup_lang') || 'en';
        if (lang === 'ar' && window.translations && window.translations.ar && window.translations.ar[str]) {
            return window.translations.ar[str];
        }
        return str;
    };

    let textNodesMap = new Map(); // Map DOM text node to original English string

    function processNodeForTranslations(node) {
        if (node.nodeType === Node.TEXT_NODE) {
            let original = node.nodeValue;
            let trimmed = original.trim();
            if (trimmed && /[a-zA-Z]/.test(trimmed)) {
                // Ignore if parent is script or style
                let parent = node.parentElement;
                if (parent && (parent.tagName === 'SCRIPT' || parent.tagName === 'STYLE' || parent.tagName === 'TITLE')) return;
                
                // Don't map Material icon ligatures
                if (parent && (parent.classList.contains('material-icons') || parent.classList.contains('material-icons-round') || parent.classList.contains('material-symbols-outlined'))) return;

                // Save original if not already saved
                if (!textNodesMap.has(node)) {
                    textNodesMap.set(node, original);
                }
            }
        } else if (node.nodeType === Node.ELEMENT_NODE) {
            if (node.tagName === 'SCRIPT' || node.tagName === 'STYLE') return;
            
            // Allow translating inputs directly by checking value if it matches specific things
            if (node.tagName === 'INPUT' && (node.type === 'button' || node.type === 'submit')) {
                let v = node.value.trim();
                if (v && !node.hasAttribute('data-orig-val')) {
                    node.setAttribute('data-orig-val', v);
                }
            }

            // Handle Placeholders for inputs
            if (node.hasAttribute('placeholder')) {
                let p = node.getAttribute('placeholder');
                if (/[a-zA-Z]/.test(p) && !node.hasAttribute('data-orig-placeholder')) {
                    node.setAttribute('data-orig-placeholder', p);
                }
            }
            
            node.childNodes.forEach(child => processNodeForTranslations(child));
        }
    }

    function applyTranslations(lang) {
        const isAr = lang === 'ar';
        
        document.documentElement.lang = isAr ? 'ar' : 'en';
        document.documentElement.dir = 'ltr'; // Always keep LTR to prevent layout flipping
        
        if (isAr) {
            document.body.classList.add('ar-active');
            toggleBtn.innerHTML = 'EN';
        } else {
            document.body.classList.remove('ar-active');
            toggleBtn.innerHTML = 'عربي';
        }

        // Apply text nodes
        textNodesMap.forEach((originalText, node) => {
            let trimmed = originalText.trim();
            let normalized = trimmed.replace(/\s+/g, ' ');
            
            if (isAr && window.translations && window.translations.ar[normalized]) {
                node.nodeValue = originalText.replace(trimmed, window.translations.ar[normalized]);
            } else if (isAr && window.translations && window.translations.ar[trimmed]) {
                node.nodeValue = originalText.replace(trimmed, window.translations.ar[trimmed]);
            } else if (isAr) {
                // Handle complex dynamic variables like "Showing sizes for Height: 177cm | Weight: 77kg"
                if (originalText.includes('Showing sizes for Height:')) {
                     let regex = /Showing sizes for Height: (\d+)cm \| Weight: (\d+)kg/;
                     let match = originalText.match(regex);
                     if (match) {
                         node.nodeValue = originalText.replace(regex, `عرض المقاسات لطول: ${match[1]} سم | الوزن: ${match[2]} كجم`);
                     }
                } else if (originalText.includes('JOD ')) {
                   node.nodeValue = originalText.replace('JOD ', '') + ' دينار';
                } else if (originalText.includes('No products found in ')) {
                   let cat = originalText.replace('No products found in ', '').replace('.', '');
                   let catTrans = window.translations && window.translations.ar[cat] ? window.translations.ar[cat] : cat;
                   node.nodeValue = `لا توجد منتجات في ${catTrans}.`;
                } else if (originalText.includes('No products found matching ')) {
                   let queryMatches = originalText.match(/No products found matching "(.*)"\./);
                   if (queryMatches && queryMatches[1]) {
                       node.nodeValue = `لا توجد منتجات مطابقة للبحث "${queryMatches[1]}".`;
                   }
                }
            } else {
                node.nodeValue = originalText;
            }
        });

        // Apply placeholders
        document.querySelectorAll('[data-orig-placeholder]').forEach(el => {
            let orig = el.getAttribute('data-orig-placeholder');
            if (isAr && window.translations && window.translations.ar[orig]) {
                el.setAttribute('placeholder', window.translations.ar[orig]);
            } else {
                el.setAttribute('placeholder', orig);
            }
        });
        
        // Apply input values
        document.querySelectorAll('[data-orig-val]').forEach(el => {
            let orig = el.getAttribute('data-orig-val');
            if (isAr && window.translations && window.translations.ar[orig]) {
                el.value = window.translations.ar[orig];
            } else {
                el.value = orig;
            }
        });
    }

    // Initial scan
    processNodeForTranslations(document.body);

    // Watch for dynamic DOM changes
    const observer = new MutationObserver((mutations) => {
        let shouldApply = false;
        mutations.forEach(mutation => {
            mutation.addedNodes.forEach(added => {
                if (added.id === 'i18n-toggle') return;
                processNodeForTranslations(added);
                shouldApply = true;
            });
        });
        
        if (shouldApply) {
            observer.disconnect();
            let currentLang = localStorage.getItem('lineup_lang') || 'en';
            applyTranslations(currentLang);
            observer.observe(document.body, { childList: true, subtree: true });
        }
    });

    let currentLang = localStorage.getItem('lineup_lang') || 'en';
    
    // Disconnect before applying to prevent loops if we alter DOM
    observer.disconnect();
    applyTranslations(currentLang);
    observer.observe(document.body, { childList: true, subtree: true });

    // Toggle event
    toggleBtn.addEventListener('click', () => {
        let lang = localStorage.getItem('lineup_lang') === 'en' ? 'ar' : 'en';
        localStorage.setItem('lineup_lang', lang);
        
        observer.disconnect();
        applyTranslations(lang);
        observer.observe(document.body, { childList: true, subtree: true });

        // Re-render cart with translated product names
        if (window.updateCartUI) window.updateCartUI();
        if (window.renderOrderSummary) window.renderOrderSummary();
    });
    // Language Onboarding Modal (One-time)
    if (!localStorage.getItem('lineup_lang_chosen')) {
        const modalHtml = `
            <div id="language-onboarding-modal" class="fixed inset-0 z-[9999] flex items-center justify-center bg-background-dark/95 backdrop-blur-xl transition-opacity duration-500">
                <div class="relative w-full max-w-sm mx-4 p-8 rounded-2xl border border-primary/20 bg-background-dark/80 shadow-[0_0_40px_rgba(160,13,30,0.3)] text-center transform scale-100 transition-transform duration-500 overflow-hidden">
                    
                    <!-- Decorative background -->
                    <div class="absolute -top-24 -right-24 w-48 h-48 bg-primary/20 rounded-full blur-3xl pointer-events-none"></div>
                    <div class="absolute -bottom-24 -left-24 w-48 h-48 bg-sand/10 rounded-full blur-3xl pointer-events-none"></div>

                    <!-- Logo & Title -->
                    <div class="relative z-10 flex flex-col items-center">
                        <img src="1773122978131.png" alt="Line Up" class="w-16 h-16 rounded-full border-2 border-primary/30 shadow-lg mb-6 bg-white shrink-0">
                        <h2 class="text-sand text-xl font-black uppercase tracking-widest mb-2 font-display">Select Language</h2>
                        <h2 class="text-primary text-xl font-black mb-8 font-sans ar-text" style="font-family: 'Tajawal', sans-serif;">اختر لغتك</h2>
                        
                        <!-- Buttons -->
                        <div class="flex flex-col gap-4 w-full">
                            <button class="lang-select-btn uppercase tracking-[0.2em] font-bold text-sm w-full py-4 rounded-xl border border-primary/50 text-sand hover:bg-primary hover:text-white transition-all shadow-md group relative overflow-hidden" data-lang="en">
                                <span class="relative z-10">English</span>
                                <div class="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full group-hover:animate-[shimmer_1.5s_infinite]"></div>
                            </button>
                            <button class="lang-select-btn font-bold text-lg w-full py-3 rounded-xl border border-sand/30 text-accent-beige hover:bg-sand hover:text-background-dark transition-all shadow-md ar-text" style="font-family: 'Tajawal', sans-serif;" data-lang="ar">
                                العربية
                            </button>
                        </div>
                    </div>
                </div>
            </div>
            <style>
                @keyframes shimmer {
                    100% {
                        transform: translateX(100%);
                    }
                }
            </style>
        `;

        document.body.insertAdjacentHTML('beforeend', modalHtml);

        const modal = document.getElementById('language-onboarding-modal');
        const langBtns = modal.querySelectorAll('.lang-select-btn');

        langBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                const selectedLang = btn.getAttribute('data-lang');
                localStorage.setItem('lineup_lang_chosen', 'true');
                localStorage.setItem('lineup_lang', selectedLang);

                // Update UI visually without full reload
                observer.disconnect();
                applyTranslations(selectedLang);
                observer.observe(document.body, { childList: true, subtree: true });

                // Fade out animation
                modal.style.opacity = '0';
                modal.firstElementChild.style.transform = 'scale(0.95)';
                
                setTimeout(() => {
                    modal.remove();
                }, 500); // Wait for transition
            });
        });
    }
});
