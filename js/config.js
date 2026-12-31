/**
 * ============================================================
 * 魔鏡魔鏡話語變身術 — 遊戲設定檔 (config.js)
 * ============================================================
 * 老師或開發者可以在這裡調整遊戲參數、開關語音／音效／動畫，
 * 或開啟「教師除錯模式 (DEBUG_MODE)」來檢視判定引擎的運作細節。
 *
 * 【修改說明】
 * - 將 true 改為 false 可關閉該功能；false 改為 true 可開啟。
 * - 修改後存檔，重新整理瀏覽器即可生效。
 * ============================================================
 */

(function (global) {
    'use strict';

    // 建立全域命名空間，避免污染其他變數並支援 file:// 直接雙擊開啟
    var MagicMirror = global.MagicMirror || (global.MagicMirror = {});

    MagicMirror.CONFIG = {
        // ===== 教師除錯與核心功能開關 =====
        /**
         * 教師除錯模式：
         * 設為 true 時，畫面右下角會出現可收合的「教師除錯面板」，
         * 可查看學生原始輸入、正規化文字、命中的詞彙、判定結果、對話記憶，
         * 並提供快速切換關卡與重置本關按鈕。
         * 正常學生遊玩時請維持 false。
         */
        DEBUG_MODE: false,

        /**
         * 是否啟用語音輸入功能 (Web Speech API)
         * 目前設為 false：隱藏遊戲內建語音按鈕與麥克風偵測提示，改以乾淨的直接文字輸入為主
         * （學生仍可直接打字，或使用手機／平板／電腦系統內建的鍵盤語音轉文字功能輸入）。
         * 若日後想重新開啟遊戲內建語音按鈕，改回 true 即可。
         */
        ENABLE_VOICE: false,

        /**
         * 是否啟用操作提示音效 (使用瀏覽器原生 Web Audio API 合成，不需額外音檔)
         * 預設不自動播放背景音樂，僅在互動時播放輕快提示音。
         */
        ENABLE_SOUND: true,

        /**
         * 是否啟用介面與角色動畫效果
         * 即使設為 true，系統仍會自動尊重使用者的 prefers-reduced-motion 系統設定。
         */
        ENABLE_ANIMATION: true,

        // ===== 學習鷹架與提示設定 =====
        /**
         * 同一關連續幾次有效回答仍未通關後，自動開啟「魔鏡提示」視窗
         * （無效輸入不計入次數）
         */
        AUTO_HINT_AFTER: 2,

        // ===== 魔鏡能量機制 =====
        /** 遊戲開始時的初始能量 */
        INITIAL_ENERGY: 40,
        /** 能量最大值 */
        MAX_ENERGY: 100,
        /** 能量最小值（即使降至 0 也不會阻止學生繼續練習） */
        MIN_ENERGY: 0,
        /** 通關（完整我訊息 / 情緒＋需求）獲得的能量 */
        SUCCESS_ENERGY: 20,
        /** 只有需求、缺少情緒時扣除的能量（同一關最多只扣一次） */
        NEED_ONLY_PENALTY: 5,

        // ===== 操作防呆與動畫參數 =====
        /** 送出後按鈕鎖定時間（毫秒），避免連點重複送出 */
        SUBMIT_LOCK_MS: 1000,
        /** 學生單次輸入最大字數 */
        MAX_INPUT_LENGTH: 180,
        /** 對話框文字逐字顯示速度（毫秒/字） */
        TYPEWRITER_SPEED_MS: 32,
        /** 語音辨識最長等待逾時時間（毫秒） */
        SPEECH_TIMEOUT_MS: 12000,
        /** 語音辨識語言代碼 */
        SPEECH_LANG: 'zh-TW',

        // ===== 預留圖片素材路徑對照表 =====
        // 日後只要將對應檔名的圖片放進 images/ 資料夾，就會自動替換內建 SVG！
        IMAGE_PATHS: {
            backgrounds: {
                home: 'images/backgrounds/bg_home.jpg',
                corridor: 'images/backgrounds/bg_corridor.jpg',
                classroom: 'images/backgrounds/bg_classroom.jpg',
                poster: 'images/backgrounds/bg_poster.jpg'
            },
            characters: {
                xiang: {
                    angry: 'images/characters/xiang_angry.png',
                    defensive: 'images/characters/xiang_defensive.png',
                    calm: 'images/characters/xiang_calm.png',
                    happy: 'images/characters/xiang_happy.png'
                },
                qing: {
                    angry: 'images/characters/qing_angry.png',
                    defensive: 'images/characters/qing_defensive.png',
                    calm: 'images/characters/qing_calm.png',
                    happy: 'images/characters/qing_happy.png'
                },
                yu: {
                    angry: 'images/characters/yu_angry.png',
                    defensive: 'images/characters/yu_defensive.png',
                    calm: 'images/characters/yu_calm.png',
                    happy: 'images/characters/yu_happy.png'
                }
            },
            mirror: {
                default: 'images/mirror/mirror_default.png',
                thinking: 'images/mirror/mirror_thinking.png',
                warning: 'images/mirror/mirror_warning.png',
                happy: 'images/mirror/mirror_happy.png'
            }
        }
    };
})(window);
