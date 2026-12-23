/**
 * ============================================================================
 *  trees.js — Module Bộ Sưu Tập 24 Loài Cây SVG cho AnkiForest
 *  Đặt file này nằm cùng thư mục với anki.html trên GitHub.
 *  anki.html sẽ tự động đọc window.AnkiTrees để vẽ đảo 3D, lưới cây & chậu ươm.
 * ============================================================================
 */
(function () {
    'use strict';

    // Nhãn độ hiếm hiển thị trong Bộ sưu tập cây
    const RARITY_BADGE = {
        common:    { label: 'Phổ thông',   cls: 'text-emerald-200/90' },
        rare:      { label: 'Hiếm',        cls: 'text-sky-300' },
        epic:      { label: 'Sử thi',      cls: 'text-fuchsia-300' },
        legendary: { label: 'Huyền thoại', cls: 'text-amber-300' },
        mythic:    { label: 'Thần thoại',  cls: 'text-violet-200' }
    };

    // Danh sách 24 loài cây đặc sắc (mở khóa dần theo tổng số cây trồng được)
    const TREE_SPECIES = [
        // 1. Phổ thông (Common)
        { id: 'pine',        name: 'Thông Xanh',        emoji: '🌲', unlockAt: 0,  rarity: 'common',    accent: '#10b981' },
        { id: 'oak',         name: 'Sồi Cổ Thụ',        emoji: '🌳', unlockAt: 0,  rarity: 'common',    accent: '#22c55e' },
        { id: 'bamboo',      name: 'Trúc Quân Tử',      emoji: '🎋', unlockAt: 0,  rarity: 'common',    accent: '#4ade80' },
        { id: 'palm',        name: 'Dừa Nhiệt Đới',     emoji: '🌴', unlockAt: 0,  rarity: 'common',    accent: '#84cc16' },
        { id: 'cactus',      name: 'Xương Rồng Hoa',    emoji: '🌵', unlockAt: 1,  rarity: 'common',    accent: '#16a34a' },

        // 2. Hiếm (Rare)
        { id: 'sakura',      name: 'Anh Đào Hồng',      emoji: '🌸', unlockAt: 2,  rarity: 'rare',      accent: '#f472b6' },
        { id: 'maple',       name: 'Phong Lá Đỏ',       emoji: '🍁', unlockAt: 3,  rarity: 'rare',      accent: '#f97316' },
        { id: 'ginkgo',      name: 'Bạch Quả Vàng',     emoji: '🍂', unlockAt: 4,  rarity: 'rare',      accent: '#eab308' },
        { id: 'cypress',     name: 'Bách Xanh Đỉnh',    emoji: '🌿', unlockAt: 5,  rarity: 'rare',      accent: '#059669' },
        { id: 'snow_pine',   name: 'Thông Tuyết',       emoji: '❄️', unlockAt: 6,  rarity: 'rare',      accent: '#38bdf8' },
        { id: 'willow',      name: 'Liễu Rủ Bờ Hồ',     emoji: '🍃', unlockAt: 8,  rarity: 'rare',      accent: '#2dd4bf' },

        // 3. Sử thi (Epic)
        { id: 'wisteria',    name: 'Tử Đằng Tím',       emoji: '🍇', unlockAt: 10, rarity: 'epic',      accent: '#a855f7' },
        { id: 'jacaranda',   name: 'Phượng Tím',        emoji: '🪻', unlockAt: 12, rarity: 'epic',      accent: '#818cf8' },
        { id: 'bonsai',      name: 'Bonsai Nghệ Nhân',  emoji: '🪴', unlockAt: 14, rarity: 'epic',      accent: '#10b981' },
        { id: 'baobab',      name: 'Baobab Thảo Nguyên',emoji: '🪵', unlockAt: 16, rarity: 'epic',      accent: '#d97706' },
        { id: 'mushroom',    name: 'Nấm Lam Phát Sáng', emoji: '🍄', unlockAt: 18, rarity: 'epic',      accent: '#06b6d4' },
        { id: 'lantern',     name: 'Cây Đèn Lồng',      emoji: '🏮', unlockAt: 20, rarity: 'epic',      accent: '#fb7185' },

        // 4. Huyền thoại (Legendary)
        { id: 'coral',       name: 'San Hô Đại Dương',  emoji: '🪸', unlockAt: 25, rarity: 'legendary', accent: '#f43f5e' },
        { id: 'crystal',     name: 'Tinh Thể Băng',     emoji: '💎', unlockAt: 30, rarity: 'legendary', accent: '#38bdf8' },
        { id: 'golden_peach',name: 'Đào Tiên Ánh Kim',  emoji: '🍑', unlockAt: 35, rarity: 'legendary', accent: '#fbbf24' },
        { id: 'lotus_tree',  name: 'Liên Hoa Thần Mộc', emoji: '🪷', unlockAt: 40, rarity: 'legendary', accent: '#ec4899' },

        // 5. Thần thoại (Mythic)
        { id: 'phoenix',     name: 'Phượng Hoàng Lửa',  emoji: '🔥', unlockAt: 50, rarity: 'mythic',    accent: '#f97316' },
        { id: 'star_tree',   name: 'Cây Ngân Hà',       emoji: '🌌', unlockAt: 65, rarity: 'mythic',    accent: '#a78bfa' },
        { id: 'world_tree',  name: 'Thế Giới Thụ',      emoji: '👑', unlockAt: 80, rarity: 'mythic',    accent: '#fde047' }
    ];

    /**
     * Hàm vẽ SVG bên trong (viewBox 64x64) cho từng loài cây.
     * Dùng chung các class CSS animation đã có sẵn trong anki.html:
     *   .tree-sway, .aura-pulse, .flame-flicker, .lantern-swing
     */
    function treeInnerSVG(speciesId) {
        const shadow = '<ellipse cx="32" cy="59" rx="12" ry="3.8" fill="rgba(0,0,0,0.28)"/>';

        switch (speciesId) {
            case 'pine':
                return `${shadow}<g class="tree-sway">
                    <rect x="29" y="46" width="6" height="13" rx="2" fill="#6b3e22"/>
                    <polygon points="32,8 15,31 49,31" fill="#10b981"/>
                    <polygon points="32,18 12,41 52,41" fill="#059669"/>
                    <polygon points="32,29 9,50 55,50" fill="#047857"/>
                    <polygon points="32,8 23,24 32,22" fill="#6ee7b7" opacity="0.45"/>
                </g>`;

            case 'oak':
                return `${shadow}<g class="tree-sway">
                    <path d="M29 59 V41 Q28 36 22 33 M35 59 V41 Q36 36 42 33" stroke="#78350f" stroke-width="5.5" stroke-linecap="round" fill="none"/>
                    <circle cx="22" cy="30" r="10.5" fill="#16a34a"/>
                    <circle cx="42" cy="30" r="10.5" fill="#15803d"/>
                    <circle cx="32" cy="21" r="13" fill="#22c55e"/>
                    <circle cx="27" cy="17" r="4.5" fill="#86efac" opacity="0.5"/>
                </g>`;

            case 'bamboo':
                return `${shadow}<g class="tree-sway">
                    <path d="M25 58 V16 M34 58 V10 M41 58 V24" stroke="#22c55e" stroke-width="4" stroke-linecap="round"/>
                    <path d="M23 44 H27 M23 30 H27 M32 40 H36 M32 25 H36 M39 42 H43" stroke="#14532d" stroke-width="1.4"/>
                    <ellipse cx="19" cy="24" rx="7" ry="2.8" transform="rotate(-28 19 24)" fill="#4ade80"/>
                    <ellipse cx="40" cy="15" rx="7.5" ry="2.8" transform="rotate(24 40 15)" fill="#86efac"/>
                    <ellipse cx="47" cy="30" rx="6.5" ry="2.5" transform="rotate(18 47 30)" fill="#4ade80"/>
                </g>`;

            case 'palm':
                return `${shadow}<g class="tree-sway">
                    <path d="M31 58 Q26 40 34 21" stroke="#a16207" stroke-width="5.5" stroke-linecap="round" fill="none"/>
                    <path d="M34 21 Q20 14 11 24" stroke="#22c55e" stroke-width="4.5" stroke-linecap="round" fill="none"/>
                    <path d="M34 21 Q47 13 55 24" stroke="#16a34a" stroke-width="4.5" stroke-linecap="round" fill="none"/>
                    <path d="M34 21 Q24 8 15 11" stroke="#4ade80" stroke-width="4" stroke-linecap="round" fill="none"/>
                    <path d="M34 21 Q43 8 51 11" stroke="#22c55e" stroke-width="4" stroke-linecap="round" fill="none"/>
                    <circle cx="31" cy="24" r="3" fill="#78350f"/><circle cx="36" cy="25" r="3" fill="#92400e"/>
                </g>`;

            case 'cactus':
                return `${shadow}<g class="tree-sway">
                    <rect x="27" y="18" width="10" height="41" rx="5" fill="#16a34a"/>
                    <path d="M27 38 H20 Q17 38 17 34 V26" stroke="#15803d" stroke-width="6.5" stroke-linecap="round" fill="none"/>
                    <path d="M37 32 H44 Q47 32 47 28 V21" stroke="#22c55e" stroke-width="6.5" stroke-linecap="round" fill="none"/>
                    <circle cx="32" cy="17" r="4" fill="#f472b6"/>
                    <circle cx="32" cy="17" r="1.8" fill="#fef08a"/>
                </g>`;

            case 'sakura':
                return `${shadow}<g class="tree-sway">
                    <path d="M31 59 Q30 42 32 34 M32 42 L22 33 M32 40 L43 32" stroke="#5c3324" stroke-width="5" stroke-linecap="round" fill="none"/>
                    <circle cx="21" cy="29" r="10.5" fill="#f9a8d4"/>
                    <circle cx="43" cy="29" r="10.5" fill="#f472b6"/>
                    <circle cx="32" cy="19" r="12.5" fill="#fbcfe8"/>
                    <circle cx="26" cy="22" r="2.2" fill="#ec4899"/><circle cx="38" cy="17" r="2" fill="#ec4899"/>
                    <circle cx="15" cy="44" r="1.6" fill="#fbcfe8" opacity="0.9"/><circle cx="49" cy="40" r="1.5" fill="#f9a8d4" opacity="0.9"/>
                </g>`;

            case 'maple':
                return `${shadow}<g class="tree-sway">
                    <rect x="29.5" y="40" width="5" height="19" rx="2" fill="#5c2d16"/>
                    <circle cx="21" cy="31" r="10" fill="#ea580c"/>
                    <circle cx="43" cy="31" r="10" fill="#dc2626"/>
                    <circle cx="32" cy="20" r="12.5" fill="#f97316"/>
                    <circle cx="30" cy="15" r="4" fill="#fdba74" opacity="0.65"/>
                </g>`;

            case 'ginkgo':
                return `${shadow}<g class="tree-sway">
                    <rect x="29.5" y="41" width="5" height="18" rx="2" fill="#713f12"/>
                    <ellipse cx="32" cy="26" rx="18" ry="15" fill="#eab308"/>
                    <ellipse cx="26" cy="22" rx="10" ry="9" fill="#facc15"/>
                    <ellipse cx="38" cy="25" rx="9" ry="8" fill="#ca8a04" opacity="0.45"/>
                    <circle cx="24" cy="17" r="3.5" fill="#fef08a" opacity="0.7"/>
                </g>`;

            case 'cypress':
                return `${shadow}<g class="tree-sway">
                    <rect x="30" y="48" width="4" height="11" rx="2" fill="#78350f"/>
                    <ellipse cx="32" cy="30" rx="8.5" ry="21" fill="#059669"/>
                    <ellipse cx="29" cy="28" rx="4" ry="14" fill="#34d399" opacity="0.4"/>
                </g>`;

            case 'snow_pine':
                return `${shadow}<g class="tree-sway">
                    <rect x="29" y="47" width="6" height="12" rx="2" fill="#5b3a29"/>
                    <polygon points="32,8 14,32 50,32" fill="#0284c7"/>
                    <polygon points="32,19 10,43 54,43" fill="#0369a1"/>
                    <polygon points="32,8 22,22 32,19 42,22" fill="#f0f9ff"/>
                    <polygon points="32,19 20,33 32,29 44,33" fill="#e0f2fe"/>
                    <circle cx="16" cy="18" r="1.6" fill="#fff"/><circle cx="48" cy="26" r="1.4" fill="#e0f2fe"/>
                </g>`;

            case 'willow':
                return `${shadow}<g class="tree-sway">
                    <path d="M32 59 Q30 43 32 28" stroke="#78350f" stroke-width="5.5" stroke-linecap="round"/>
                    <ellipse cx="32" cy="23" rx="18" ry="10" fill="#14b8a6"/>
                    <path d="M18 25 Q15 39 17 50 M24 27 Q22 41 24 52 M32 29 Q31 44 33 54 M40 27 Q42 41 40 52 M46 25 Q49 39 47 50" stroke="#5eead4" stroke-width="2.3" stroke-linecap="round" fill="none"/>
                </g>`;

            case 'wisteria':
                return `${shadow}<g class="tree-sway">
                    <path d="M32 59 V32 Q32 25 22 25 H44" stroke="#581c87" stroke-width="4.5" stroke-linecap="round" fill="none"/>
                    <ellipse cx="32" cy="21" rx="19" ry="9" fill="#9333ea"/>
                    <path d="M18 26 V42 M25 27 V46 M32 28 V44 M39 27 V47 M46 26 V41" stroke="#c084fc" stroke-width="3.6" stroke-linecap="round"/>
                    <path d="M21 27 V38 M35 28 V40 M43 27 V39" stroke="#e9d5ff" stroke-width="2.2" stroke-linecap="round"/>
                </g>`;

            case 'jacaranda':
                return `${shadow}<g class="tree-sway">
                    <path d="M31 59 Q33 45 31 33 M31 39 L20 31 M32 37 L44 30" stroke="#475569" stroke-width="4.8" stroke-linecap="round" fill="none"/>
                    <circle cx="20" cy="27" r="10.5" fill="#818cf8"/>
                    <circle cx="44" cy="26" r="10.5" fill="#6366f1"/>
                    <circle cx="32" cy="18" r="12.5" fill="#a5b4fc"/>
                    <circle cx="27" cy="14" r="4" fill="#e0e7ff" opacity="0.65"/>
                </g>`;

            case 'bonsai':
                return `${shadow}<g class="tree-sway">
                    <path d="M22 54 H42 L39 59 H25 Z" fill="#0f172a"/>
                    <path d="M30 54 Q23 44 32 37 Q40 31 32 24" stroke="#78350f" stroke-width="5" stroke-linecap="round" fill="none"/>
                    <ellipse cx="22" cy="36" rx="8.5" ry="4.5" fill="#10b981"/>
                    <ellipse cx="42" cy="31" rx="9" ry="4.5" fill="#059669"/>
                    <ellipse cx="32" cy="20" rx="11" ry="5.5" fill="#34d399"/>
                </g>`;

            case 'baobab':
                return `${shadow}<g class="tree-sway">
                    <path d="M23 59 Q24 44 27 32 H37 Q40 44 41 59 Z" fill="#92400e"/>
                    <path d="M27 33 L16 25 M37 33 L48 25" stroke="#78350f" stroke-width="4" stroke-linecap="round"/>
                    <ellipse cx="32" cy="21" rx="22" ry="7.5" fill="#65a30d"/>
                    <ellipse cx="32" cy="18" rx="15" ry="5" fill="#84cc16"/>
                </g>`;

            case 'mushroom':
                return `${shadow}<circle cx="32" cy="28" r="18" fill="#22d3ee" opacity="0.22" class="aura-pulse"/>
                <g class="tree-sway">
                    <path d="M27 59 Q29 44 28 33 H36 Q35 44 37 59 Z" fill="#e0f2fe"/>
                    <path d="M12 34 C12 14, 52 14, 52 34 Z" fill="#06b6d4"/>
                    <circle cx="24" cy="24" r="3.2" fill="#cffafe"/>
                    <circle cx="39" cy="23" r="2.8" fill="#cffafe"/>
                    <circle cx="32" cy="19" r="2.2" fill="#ffffff"/>
                </g>`;

            case 'lantern':
                return `${shadow}<g class="tree-sway">
                    <path d="M31 59 V30 M31 37 L18 28 M31 35 L46 28" stroke="#451a03" stroke-width="4.8" stroke-linecap="round" fill="none"/>
                    <ellipse cx="32" cy="21" rx="19" ry="10" fill="#15803d"/>
                    <g class="lantern-swing">
                        <line x1="18" y1="28" x2="18" y2="35" stroke="#fef08a" stroke-width="1.2"/>
                        <rect x="14" y="35" width="8" height="10" rx="3" fill="#fb7185"/>
                        <rect x="15.5" y="37" width="5" height="6" rx="1.5" fill="#fef08a" opacity="0.85"/>
                    </g>
                    <g class="lantern-swing" style="animation-delay:0.8s">
                        <line x1="46" y1="28" x2="46" y2="34" stroke="#fef08a" stroke-width="1.2"/>
                        <rect x="42" y="34" width="8" height="10" rx="3" fill="#fb923c"/>
                        <rect x="43.5" y="36" width="5" height="6" rx="1.5" fill="#fef08a" opacity="0.85"/>
                    </g>
                </g>`;

            case 'coral':
                return `${shadow}<circle cx="32" cy="30" r="18" fill="#fb7185" opacity="0.2" class="aura-pulse"/>
                <g class="tree-sway">
                    <path d="M32 59 V24 M32 45 L18 33 L16 21 M32 42 L47 32 L49 20 M24 38 L25 25 M40 36 L39 22" stroke="#f43f5e" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
                    <circle cx="16" cy="20" r="2.8" fill="#fecdd3"/><circle cx="32" cy="20" r="3" fill="#fde047"/><circle cx="49" cy="19" r="2.8" fill="#fecdd3"/>
                </g>`;

            case 'crystal':
                return `${shadow}<circle cx="32" cy="31" r="19" fill="#38bdf8" opacity="0.26" class="aura-pulse"/>
                <g class="tree-sway">
                    <polygon points="32,8 21,30 32,58 43,30" fill="#0ea5e9"/>
                    <polygon points="32,8 21,30 32,33" fill="#bae6fd" opacity="0.85"/>
                    <polygon points="20,25 11,40 24,54" fill="#38bdf8" opacity="0.9"/>
                    <polygon points="44,25 53,40 40,54" fill="#0284c7" opacity="0.9"/>
                </g>`;

            case 'golden_peach':
                return `${shadow}<circle cx="32" cy="25" r="20" fill="#fbbf24" opacity="0.25" class="aura-pulse"/>
                <g class="tree-sway">
                    <path d="M31 59 Q30 43 32 34 M32 41 L21 33 M32 40 L43 32" stroke="#78350f" stroke-width="5" stroke-linecap="round" fill="none"/>
                    <circle cx="21" cy="29" r="10" fill="#f59e0b"/>
                    <circle cx="43" cy="29" r="10" fill="#d97706"/>
                    <circle cx="32" cy="19" r="12.5" fill="#fde047"/>
                    <circle cx="24" cy="27" r="3" fill="#f43f5e"/><circle cx="39" cy="23" r="3" fill="#fb7185"/>
                </g>`;

            case 'lotus_tree':
                return `${shadow}<circle cx="32" cy="26" r="20" fill="#ec4899" opacity="0.24" class="aura-pulse"/>
                <g class="tree-sway">
                    <rect x="29.5" y="40" width="5" height="19" rx="2.5" fill="#6b21a8"/>
                    <ellipse cx="32" cy="27" rx="19" ry="7" fill="#db2777"/>
                    <path d="M32 10 Q42 20 32 32 Q22 20 32 10 Z" fill="#fbcfe8"/>
                    <path d="M18 16 Q30 22 30 31 Q19 28 18 16 Z" fill="#f472b6"/>
                    <path d="M46 16 Q34 22 34 31 Q45 28 46 16 Z" fill="#f472b6"/>
                    <circle cx="32" cy="22" r="3.2" fill="#fde047"/>
                </g>`;

            case 'phoenix':
                return `${shadow}<circle cx="32" cy="28" r="22" fill="#f97316" opacity="0.28" class="aura-pulse"/>
                <g class="tree-sway">
                    <path d="M29 59 Q30 43 32 35 Q34 43 35 59 Z" fill="#451a03"/>
                    <g class="flame-flicker">
                        <path d="M32 7 C47 19, 50 36, 32 42 C14 36, 17 19, 32 7 Z" fill="#ea580c"/>
                        <path d="M32 14 C41 23, 43 33, 32 38 C21 33, 23 23, 32 14 Z" fill="#facc15"/>
                        <path d="M32 21 C37 26, 37 32, 32 35 C27 32, 27 26, 32 21 Z" fill="#fef9c3"/>
                    </g>
                </g>`;

            case 'star_tree':
                return `${shadow}<circle cx="32" cy="26" r="22" fill="#8b5cf6" opacity="0.3" class="aura-pulse"/>
                <g class="tree-sway">
                    <rect x="29.5" y="40" width="5" height="19" rx="2.5" fill="#1e1b4b"/>
                    <circle cx="32" cy="25" r="16" fill="#4c1d95"/>
                    <circle cx="25" cy="21" r="9" fill="#6d28d9"/>
                    <circle cx="39" cy="27" r="8" fill="#312e81"/>
                    <circle cx="24" cy="18" r="2" fill="#fde047"/><circle cx="39" cy="19" r="1.8" fill="#ffffff"/>
                    <circle cx="31" cy="28" r="1.6" fill="#38bdf8"/><circle cx="42" cy="31" r="1.5" fill="#f472b6"/>
                    <path d="M32 8 L33.5 12 L37.5 13.5 L33.5 15 L32 19 L30.5 15 L26.5 13.5 L30.5 12 Z" fill="#fde047"/>
                </g>`;

            case 'world_tree':
            default:
                return `${shadow}<circle cx="32" cy="26" r="23" fill="#fde047" opacity="0.28" class="aura-pulse"/>
                <g class="tree-sway">
                    <path d="M26 59 Q27 42 32 36 Q37 42 38 59 Z" fill="#78350f"/>
                    <circle cx="19" cy="29" r="11" fill="#059669"/>
                    <circle cx="45" cy="29" r="11" fill="#047857"/>
                    <circle cx="32" cy="19" r="14" fill="#10b981"/>
                    <circle cx="23" cy="24" r="2.6" fill="#fde047"/><circle cx="41" cy="24" r="2.6" fill="#38bdf8"/><circle cx="32" cy="15" r="2.8" fill="#f472b6"/>
                    <polygon points="32,2 34,7 39,7 35,10 36.5,14.5 32,11.8 27.5,14.5 29,10 25,7 30,7" fill="#fde047"/>
                </g>`;
        }
    }

    /**
     * Hàm vẽ chậu ươm / mầm cây 4 giai đoạn (ratio từ 0 đến 1)
     */
    function sproutInnerSVG(ratio) {
        const soil = '<ellipse cx="32" cy="56" rx="14" ry="4.5" fill="#78350f"/><ellipse cx="32" cy="55" rx="10" ry="2.6" fill="#92400e"/>';
        if (ratio < 0.25) {
            return `${soil}<g class="sprout-pulse">
                <ellipse cx="32" cy="49" rx="6" ry="7.5" fill="#d97706"/>
                <path d="M32 42 Q35 47 32 54" stroke="#fef08a" stroke-width="1.6" fill="none" opacity="0.7"/>
            </g>`;
        }
        if (ratio < 0.5) {
            return `${soil}<g class="sprout-pulse">
                <path d="M32 54 V39" stroke="#22c55e" stroke-width="3.5" stroke-linecap="round"/>
                <ellipse cx="26" cy="41" rx="6" ry="3.4" transform="rotate(-24 26 41)" fill="#4ade80"/>
                <ellipse cx="38" cy="40" rx="6" ry="3.4" transform="rotate(24 38 40)" fill="#22c55e"/>
            </g>`;
        }
        if (ratio < 0.75) {
            return `${soil}<g class="sprout-pulse">
                <path d="M32 54 V28" stroke="#16a34a" stroke-width="4" stroke-linecap="round"/>
                <ellipse cx="23" cy="36" rx="7.5" ry="4" transform="rotate(-26 23 36)" fill="#4ade80"/>
                <ellipse cx="41" cy="34" rx="7.5" ry="4" transform="rotate(26 41 34)" fill="#22c55e"/>
                <ellipse cx="32" cy="24" rx="6" ry="7" fill="#34d399"/>
            </g>`;
        }
        return `${soil}<circle cx="32" cy="27" r="16" fill="#fde047" opacity="0.22" class="aura-pulse"/>
        <g class="sprout-pulse">
            <path d="M32 54 V26" stroke="#15803d" stroke-width="4.5" stroke-linecap="round"/>
            <ellipse cx="22" cy="35" rx="8" ry="4.2" transform="rotate(-24 22 35)" fill="#4ade80"/>
            <ellipse cx="42" cy="34" rx="8" ry="4.2" transform="rotate(24 42 34)" fill="#22c55e"/>
            <circle cx="32" cy="22" r="9.5" fill="#10b981"/>
            <circle cx="32" cy="14" r="3.2" fill="#fde047"/>
        </g>`;
    }

    // Xuất cầu nối ra window.AnkiTrees để anki.html tự động sử dụng
    window.AnkiTrees = {
        RARITY_BADGE,
        TREE_SPECIES,
        treeInnerSVG,
        sproutInnerSVG
    };
})();
