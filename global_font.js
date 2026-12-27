/**
 * ============================================================================
 *  global_font.js — Bộ Đổi Font Chữ Đồng Bộ Toàn Hệ Sinh Thái HabitFlow
 *  Cách dùng:
 *    1. Đặt file này cùng thư mục với index.html trên GitHub.
 *    2. Dán đúng 1 dòng <script src="global_font.js"></script> ngay trước </body>
 *       ở tất cả các trang (index.html, anki.html, focus.html, expense.html,
 *       no_relapse.html, wheel.html).
 *    3. Nút chọn font "Aa" sẽ tự xuất hiện gọn ở góc dưới bên trái trang index.html;
 *       mọi trang khác tự động nhận font đã chọn đồng bộ qua localStorage.
 * ============================================================================
 */
(function () {
    'use strict';

    const STORAGE_KEY = 'habitflow_global_font_v1';

    // 1. DANH SÁCH 10 FONT CHỮ HỖ TRỢ TIẾNG VIỆT ĐẸP NHẤT TỪ GOOGLE FONTS
    const FONTS = [
        {
            id: 'inter',
            name: 'Inter',
            tag: 'Mặc định • Sắc nét',
            cssFamily: "'Inter', system-ui, -apple-system, sans-serif",
            googleUrl: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap'
        },
        {
            id: 'be-vietnam',
            name: 'Be Vietnam Pro',
            tag: 'Thiết kế chuẩn Tiếng Việt',
            cssFamily: "'Be Vietnam Pro', system-ui, sans-serif",
            googleUrl: 'https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700;800;900&display=swap'
        },
        {
            id: 'jakarta',
            name: 'Plus Jakarta Sans',
            tag: 'Hiện đại • Sang trọng',
            cssFamily: "'Plus Jakarta Sans', system-ui, sans-serif",
            googleUrl: 'https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap'
        },
        {
            id: 'lexend',
            name: 'Lexend',
            tag: 'Siêu dễ đọc • Đỡ mỏi mắt',
            cssFamily: "'Lexend', system-ui, sans-serif",
            googleUrl: 'https://fonts.googleapis.com/css2?family=Lexend:wght@400;500;600;700;800&display=swap'
        },
        {
            id: 'nunito',
            name: 'Nunito',
            tag: 'Bo tròn • Thân thiện',
            cssFamily: "'Nunito', system-ui, sans-serif",
            googleUrl: 'https://fonts.googleapis.com/css2?family=Nunito:wght@400;600;700;800;900&display=swap'
        },
        {
            id: 'quicksand',
            name: 'Quicksand',
            tag: 'Thanh thoát • Nhẹ nhàng',
            cssFamily: "'Quicksand', system-ui, sans-serif",
            googleUrl: 'https://fonts.googleapis.com/css2?family=Quicksand:wght@500;600;700&display=swap'
        },
        {
            id: 'manrope',
            name: 'Manrope',
            tag: 'Tối giản • Cân đối',
            cssFamily: "'Manrope', system-ui, sans-serif",
            googleUrl: 'https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&display=swap'
        },
        {
            id: 'space-grotesk',
            name: 'Space Grotesk',
            tag: 'Cá tính • Công nghệ',
            cssFamily: "'Space Grotesk', system-ui, sans-serif",
            googleUrl: 'https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&display=swap'
        },
        {
            id: 'lora',
            name: 'Lora',
            tag: 'Có chân • Phong cách sách',
            cssFamily: "'Lora', Georgia, serif",
            googleUrl: 'https://fonts.googleapis.com/css2?family=Lora:ital,wght@0,500;0,600;0,700;1,500&display=swap'
        },
        {
            id: 'jetbrains',
            name: 'JetBrains Mono',
            tag: 'Lập trình viên • Gọn đều',
            cssFamily: "'JetBrains Mono', monospace",
            googleUrl: 'https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600;700;800&display=swap'
        }
    ];

    const loadedUrls = new Set();

    function getSavedFontId() {
        try {
            const id = localStorage.getItem(STORAGE_KEY);
            return FONTS.some(f => f.id === id) ? id : 'inter';
        } catch {
            return 'inter';
        }
    }

    function saveFontId(id) {
        try { localStorage.setItem(STORAGE_KEY, id); } catch {}
    }

    function loadFontStylesheet(fontObj) {
        if (!fontObj || !fontObj.googleUrl || loadedUrls.has(fontObj.googleUrl)) return;
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = fontObj.googleUrl;
        document.head.appendChild(link);
        loadedUrls.add(fontObj.googleUrl);
    }

    // 2. ÁP DỤNG FONT CHO TOÀN TRANG (GIỮ NGUYÊN FONT ĐỒNG HỒ RIÊNG Ở FOCUS.HTML)
    function applyGlobalFont(fontId) {
        const font = FONTS.find(f => f.id === fontId) || FONTS[0];
        loadFontStylesheet(font);

        let styleEl = document.getElementById('hf-global-font-style');
        if (!styleEl) {
            styleEl = document.createElement('style');
            styleEl.id = 'hf-global-font-style';
            document.head.appendChild(styleEl);
        }

        styleEl.textContent = `
            html, body, button, input, select, textarea {
                font-family: ${font.cssFamily} !important;
            }
        `;

        // Cập nhật trạng thái nút chọn nếu bảng đang mở trên index.html
        const items = document.querySelectorAll('.hf-font-option');
        items.forEach(btn => {
            const active = btn.dataset.fontId === font.id;
            btn.classList.toggle('hf-active', active);
        });
        const badge = document.getElementById('hf-font-cur-name');
        if (badge) badge.textContent = font.name;
    }

    // Kiểm tra xem trang hiện tại có phải trang chính (index.html) hay không
    function isIndexPage() {
        const path = (window.location.pathname || '').toLowerCase();
        const file = path.split('/').pop() || '';
        return file === '' || file === 'index.html' || file === 'habit_tracker.html';
    }

    // 3. TỰ CHÈN NÚT NỔI "Aa" & BẢNG CHỌN FONT CHỈ TRÊN TRANG CHÍNH (index.html)
    function mountFontPickerUI() {
        if (!isIndexPage() || document.getElementById('hf-font-widget')) return;

        // Nạp sẵn toàn bộ font khi người dùng mở bảng chọn lần đầu để xem trước đúng dáng chữ
        let allPreviewLoaded = false;
        function preloadAllForPreview() {
            if (allPreviewLoaded) return;
            allPreviewLoaded = true;
            FONTS.forEach(loadFontStylesheet);
        }

        // CSS riêng tự khép kín cho nút & bảng chọn (hỗ trợ cả Light & Dark mode)
        const uiStyle = document.createElement('style');
        uiStyle.id = 'hf-font-widget-css';
        uiStyle.textContent = `
            #hf-font-widget {
                position: fixed;
                left: 18px;
                bottom: 18px;
                z-index: 48;
                font-family: 'Inter', system-ui, sans-serif;
            }
            #hf-font-fab {
                display: inline-flex;
                align-items: center;
                gap: 6px;
                height: 40px;
                padding: 0 13px;
                border-radius: 9999px;
                border: 1px solid rgba(148, 163, 184, 0.35);
                background: rgba(255, 255, 255, 0.92);
                color: #0f172a;
                font-size: 12px;
                font-weight: 800;
                cursor: pointer;
                backdrop-filter: blur(12px);
                -webkit-backdrop-filter: blur(12px);
                box-shadow: 0 8px 24px -6px rgba(15, 23, 42, 0.18);
                transition: transform 0.18s ease, box-shadow 0.18s ease, background 0.18s ease;
            }
            #hf-font-fab:hover {
                transform: translateY(-2px);
                box-shadow: 0 12px 26px -6px rgba(99, 102, 241, 0.28);
            }
            #hf-font-fab:active { transform: scale(0.95); }
            html.dark #hf-font-fab {
                background: rgba(15, 23, 42, 0.88);
                color: #f8fafc;
                border-color: rgba(148, 163, 184, 0.25);
                box-shadow: 0 8px 24px -6px rgba(0, 0, 0, 0.55);
            }
            #hf-font-panel {
                position: absolute;
                left: 0;
                bottom: 50px;
                width: 295px;
                max-width: calc(100vw - 36px);
                border-radius: 20px;
                border: 1px solid rgba(148, 163, 184, 0.3);
                background: rgba(255, 255, 255, 0.97);
                color: #0f172a;
                backdrop-filter: blur(18px);
                -webkit-backdrop-filter: blur(18px);
                box-shadow: 0 20px 48px -12px rgba(15, 23, 42, 0.28);
                padding: 14px;
                display: none;
                animation: hfFontPop 0.2s cubic-bezier(0.22, 1, 0.36, 1) both;
            }
            #hf-font-panel.hf-open { display: block; }
            html.dark #hf-font-panel {
                background: rgba(15, 23, 42, 0.96);
                color: #f8fafc;
                border-color: rgba(148, 163, 184, 0.22);
                box-shadow: 0 20px 48px -12px rgba(0, 0, 0, 0.7);
            }
            @keyframes hfFontPop {
                from { opacity: 0; transform: translateY(10px) scale(0.95); }
                to   { opacity: 1; transform: translateY(0) scale(1); }
            }
            .hf-font-head {
                display: flex;
                align-items: center;
                justify-content: space-between;
                margin-bottom: 10px;
                padding-bottom: 8px;
                border-bottom: 1px solid rgba(148, 163, 184, 0.2);
            }
            .hf-font-title { font-size: 13px; font-weight: 800; }
            .hf-font-sub { font-size: 10.5px; color: #64748b; margin-top: 2px; }
            html.dark .hf-font-sub { color: #94a3b8; }
            .hf-font-list {
                display: flex;
                flex-direction: column;
                gap: 6px;
                max-height: 310px;
                overflow-y: auto;
                padding-right: 2px;
            }
            .hf-font-option {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 8px;
                width: 100%;
                padding: 8px 10px;
                border-radius: 12px;
                border: 1px solid rgba(148, 163, 184, 0.22);
                background: transparent;
                color: inherit;
                text-align: left;
                cursor: pointer;
                transition: all 0.15s ease;
            }
            .hf-font-option:hover {
                background: rgba(99, 102, 241, 0.08);
                border-color: rgba(99, 102, 241, 0.45);
            }
            .hf-font-option.hf-active {
                background: rgba(99, 102, 241, 0.14);
                border-color: #6366f1;
                box-shadow: inset 0 0 0 1px #6366f1;
            }
            .hf-font-sample {
                font-size: 13px;
                font-weight: 700;
                line-height: 1.25;
            }
            .hf-font-tag {
                font-size: 10px;
                color: #64748b;
                margin-top: 2px;
            }
            html.dark .hf-font-tag { color: #94a3b8; }
            .hf-font-check {
                font-size: 12px;
                font-weight: 900;
                color: #6366f1;
                opacity: 0;
            }
            .hf-font-option.hf-active .hf-font-check { opacity: 1; }
        `;
        document.head.appendChild(uiStyle);

        const curId = getSavedFontId();
        const curFont = FONTS.find(f => f.id === curId) || FONTS[0];

        const root = document.createElement('div');
        root.id = 'hf-font-widget';
        root.innerHTML = `
            <div id="hf-font-panel" role="dialog" aria-label="Chọn font chữ toàn web">
                <div class="hf-font-head">
                    <div>
                        <div class="hf-font-title">🔤 Font chữ toàn HabitFlow</div>
                        <div class="hf-font-sub">Tự đồng bộ cho cả 6 trang (Anki, Focus, Chi tiêu...)</div>
                    </div>
                    <button id="hf-font-close" type="button" style="border:none;background:transparent;color:inherit;opacity:0.6;cursor:pointer;font-size:15px;padding:2px 6px;">✕</button>
                </div>
                <div class="hf-font-list">
                    ${FONTS.map(f => `
                        <button type="button" class="hf-font-option ${f.id === curId ? 'hf-active' : ''}" data-font-id="${f.id}">
                            <div>
                                <div class="hf-font-sample" style="font-family: ${f.cssFamily} !important;">${f.name} — Tiếng Việt</div>
                                <div class="hf-font-tag">${f.tag}</div>
                            </div>
                            <span class="hf-font-check">✓</span>
                        </button>
                    `).join('')}
                </div>
            </div>
            <button id="hf-font-fab" type="button" title="Đổi font chữ cho toàn bộ HabitFlow">
                <span style="font-size:14px;color:#6366f1;font-weight:900;">Aa</span>
                <span id="hf-font-cur-name">${curFont.name}</span>
            </button>
        `;
        document.body.appendChild(root);

        const panel = document.getElementById('hf-font-panel');
        const fab = document.getElementById('hf-font-fab');
        const closeBtn = document.getElementById('hf-font-close');

        fab.addEventListener('click', (e) => {
            e.stopPropagation();
            preloadAllForPreview();
            panel.classList.toggle('hf-open');
        });
        closeBtn.addEventListener('click', () => panel.classList.remove('hf-open'));

        root.querySelectorAll('.hf-font-option').forEach(btn => {
            btn.addEventListener('click', () => {
                const id = btn.dataset.fontId;
                saveFontId(id);
                applyGlobalFont(id);
            });
        });

        document.addEventListener('click', (e) => {
            if (!root.contains(e.target)) panel.classList.remove('hf-open');
        });
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') panel.classList.remove('hf-open');
        });
    }

    // 4. KHỞI CHẠY NGAY LẬP TỨC & ĐỒNG BỘ TỨC THÌ GIỮA CÁC TAB ĐANG MỞ
    applyGlobalFont(getSavedFontId());

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', mountFontPickerUI);
    } else {
        mountFontPickerUI();
    }

    window.addEventListener('storage', (e) => {
        if (e.key === STORAGE_KEY) applyGlobalFont(getSavedFontId());
    });

    // Xuất API nhỏ phòng khi cần gọi bằng tay từ console hoặc trang khác
    window.HabitFlowFont = {
        fonts: FONTS,
        get: getSavedFontId,
        set(id) {
            if (!FONTS.some(f => f.id === id)) return;
            saveFontId(id);
            applyGlobalFont(id);
        }
    };
})();
