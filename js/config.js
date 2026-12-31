/**
 * ============================================================
 * 魔鏡魔鏡話語變身術 — 遊戲設定檔 (config.js)
 * ============================================================
 * 老師或開發者可以在這裡調整遊戲參數、開關語音／音效／動畫，
 * 或開啟「教師除錯模式 (DEBUG_MODE)」來檢視判定引擎的運作細節。
 *
 * 【圖片素材路徑說明】
 * 所有圖片皆採相對路徑 assets/檔名.png，部署至 GitHub Pages 後可直接讀取。
 * 若某張表情圖片尚未補齊，系統會自動降級使用同角色既有立繪或內建 SVG，絕不出現破圖。
 * ============================================================
 */

(function (global) {
    'use strict';

    var MagicMirror = global.MagicMirror || (global.MagicMirror = {});

    MagicMirror.CONFIG = {
        // ===== 教師除錯與核心功能開關 =====
        /** 設為 true 可顯示右下角「教師除錯面板」，正常學生遊玩請維持 false */
        DEBUG_MODE: false,

        /**
         * 是否啟用遊戲內建語音輸入按鈕 (Web Speech API)
         * 目前設為 false：隱藏內建語音鈕，保留乾淨直接打字／系統鍵盤語音轉文字體驗。
         * 若需要開啟瀏覽器內建語音輸入，改回 true 即可（無麥克風時會自動優雅降級）。
         */
        ENABLE_VOICE: false,

        /** 是否啟用 Web Audio API 輕快操作提示音效 */
        ENABLE_SOUND: true,

        /** 是否啟用介面與角色動畫效果（自動尊重系統 prefers-reduced-motion） */
        ENABLE_ANIMATION: true,

        // ===== 學習鷹架與提示設定 =====
        /** 連續幾次有效回答仍未通關後，自動開啟「魔鏡提示」視窗 */
        AUTO_HINT_AFTER: 2,

        // ===== 魔鏡能量機制 =====
        INITIAL_ENERGY: 40,
        MAX_ENERGY: 100,
        MIN_ENERGY: 0,
        SUCCESS_ENERGY: 20,
        NEED_ONLY_PENALTY: 5,

        // ===== 操作防呆與動畫參數 =====
        /** 送出後按鈕鎖定時間（毫秒），防止連點跳過回饋或重複計分 */
        SUBMIT_LOCK_MS: 1000,
        /** 學生單次輸入最大字數 */
        MAX_INPUT_LENGTH: 180,
        /** 對話框逐字顯示速度（毫秒/字） */
        TYPEWRITER_SPEED_MS: 32,
        /** 語音辨識逾時保護（毫秒） */
        SPEECH_TIMEOUT_MS: 12000,
        SPEECH_LANG: 'zh-TW',

        // ===== 正式視覺素材相對路徑（統一存入 assets/） =====
        IMAGE_PATHS: {
            backgrounds: {
                home: 'assets/bg_cover.png',
                corridor: 'assets/bg_corridor.png',
                classroom: 'assets/bg_classroom_desk.png',
                poster: 'assets/bg_group_table.png',
                ending: 'assets/bg_ending.png'
            },
            characters: {
                // 第 1 關：同學阿翔
                axiang: {
                    angry: 'assets/char_axiang_angry.png',
                    defensive: 'assets/char_axiang_angry.png',
                    calm: 'assets/char_axiang_calm.png',
                    happy: 'assets/char_axiang_sorry.png'
                },
                // 第 2 關：借橡皮擦的同學
                classmate: {
                    angry: 'assets/char_classmate_evasive.png',
                    defensive: 'assets/char_classmate_evasive.png',
                    calm: 'assets/char_classmate_thinking.png',
                    happy: 'assets/char_classmate_happy.png'
                },
                // 第 3 關：分組組員
                teammate: {
                    angry: 'assets/char_teammate_slacking.png',
                    defensive: 'assets/char_teammate_slacking.png',
                    calm: 'assets/char_teammate_surprised.png',
                    happy: 'assets/char_teammate_engaged.png'
                }
            },
            // 若個別表情圖尚未補齊時的同角色平滑備援（補圖後會自動優先載入上方主路徑）
            characterFallbacks: {
                axiang: {
                    calm: 'assets/char_axiang_sorry.png'
                },
                classmate: {
                    happy: 'assets/char_classmate_thinking.png'
                },
                teammate: {
                    happy: 'assets/char_teammate_surprised.png'
                }
            },
            // 引導角色與共用 UI 圖示
            guide: {
                hana: 'assets/char_hana_guide.png'
            },
            ui: {
                mirror: 'assets/ui_magic_mirror.png',
                star: 'assets/ui_star_energy.png',
                bulb: 'assets/ui_hint_bulb.png'
            }
        }
    };
})(window);
