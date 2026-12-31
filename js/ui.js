/**
 * ============================================================
 * 魔鏡魔鏡話語變身術 — 畫面渲染、原創 SVG 美術與音效模組 (ui.js)
 * ============================================================
 * 本檔案負責：
 * 1. 原創韓漫熱血校園風 SVG 場景、人物立繪（4 種表情）與魔鏡精靈。
 * 2. 圖片自動替換與 Fallback 機制：
 *    當 images/ 資料夾放進對應檔名圖片時自動切換顯示；若無圖片則無縫顯示原創 SVG，絕不破圖。
 * 3. Web Audio API 原創操作音效（預設不自動播放背景音樂）。
 * 4. 逐字對話框、能量條動畫、尖刺警告、魔法發光與星星粒子。
 * 5. 魔鏡提示鷹架視窗、教師除錯面板、手機虛擬鍵盤 RWD 適配。
 * ============================================================
 */

(function (global) {
    'use strict';

    var MagicMirror = global.MagicMirror || (global.MagicMirror = {});

    // ================================================================
    // 一、Web Audio API 簡易原創音效合成器
    // ================================================================
    var audioCtx = null;
    var soundEnabled = true;

    function getAudioCtx() {
        if (!soundEnabled) return null;
        var Ctx = global.AudioContext || global.webkitAudioContext;
        if (!Ctx) return null;
        if (!audioCtx) {
            try {
                audioCtx = new Ctx();
            } catch (e) {
                return null;
            }
        }
        if (audioCtx.state === 'suspended') {
            audioCtx.resume().catch(function () {});
        }
        return audioCtx;
    }

    function playTone(freq, duration, type, volume, delay) {
        var ctx = getAudioCtx();
        if (!ctx) return;
        try {
            var now = ctx.currentTime + (delay || 0);
            var osc = ctx.createOscillator();
            var gain = ctx.createGain();
            osc.type = type || 'sine';
            osc.frequency.setValueAtTime(freq, now);
            gain.gain.setValueAtTime(volume || 0.08, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(now);
            osc.stop(now + duration + 0.02);
        } catch (e) {
            // 忽略音效播放錯誤，不影響遊戲
        }
    }

    var SoundFX = {
        setEnabled: function (enabled) {
            soundEnabled = !!enabled;
        },
        isEnabled: function () {
            return soundEnabled;
        },
        click: function () {
            playTone(540, 0.07, 'triangle', 0.08, 0);
            playTone(720, 0.06, 'triangle', 0.06, 0.04);
        },
        hint: function () {
            playTone(523.25, 0.12, 'sine', 0.08, 0);
            playTone(659.25, 0.12, 'sine', 0.08, 0.09);
            playTone(783.99, 0.18, 'sine', 0.08, 0.18);
        },
        warning: function () {
            playTone(210, 0.16, 'sawtooth', 0.07, 0);
            playTone(165, 0.22, 'sawtooth', 0.07, 0.12);
        },
        success: function () {
            playTone(523.25, 0.14, 'triangle', 0.09, 0);
            playTone(659.25, 0.14, 'triangle', 0.09, 0.1);
            playTone(783.99, 0.14, 'triangle', 0.09, 0.2);
            playTone(1046.5, 0.34, 'triangle', 0.1, 0.3);
        },
        unlock: function () {
            playTone(587.33, 0.12, 'sine', 0.08, 0);
            playTone(880, 0.22, 'sine', 0.09, 0.12);
        }
    };

    // ================================================================
    // 二、圖片自動探測與 Fallback 機制（快取結果，絕不顯示破圖）
    // ================================================================
    var imageProbeCache = {}; // path -> 'ok' | 'fail' | 'pending'

    /**
     * 依序探測主圖片與備援圖片，載入成功才掛載 <img>，失敗則保留原本原創 SVG（絕不出現破圖）
     */
    function applyAssetWithFallbackChain(containerEl, pathList, altText, className) {
        if (!containerEl) return;

        var oldImg = containerEl.querySelector('.custom-asset-img');
        if (oldImg) oldImg.remove();
        containerEl.classList.remove('has-custom-image');

        var candidates = [];
        for (var i = 0; i < pathList.length; i++) {
            if (pathList[i]) candidates.push(pathList[i]);
        }
        if (candidates.length === 0) return;

        var token = candidates.join('|');
        containerEl.setAttribute('data-asset-path', token);

        function attachImg(validPath) {
            if (containerEl.getAttribute('data-asset-path') !== token) return;
            var prev = containerEl.querySelector('.custom-asset-img');
            if (prev) prev.remove();
            var img = document.createElement('img');
            img.src = validPath;
            img.alt = altText || '';
            img.className = 'custom-asset-img ' + (className || '');
            img.draggable = false;
            containerEl.appendChild(img);
            containerEl.classList.add('has-custom-image');
        }

        function tryNext(idx) {
            if (idx >= candidates.length) return;
            if (containerEl.getAttribute('data-asset-path') !== token) return;

            var p = candidates[idx];
            var cached = imageProbeCache[p];
            if (cached === 'ok') {
                attachImg(p);
                return;
            }
            if (cached === 'fail') {
                tryNext(idx + 1);
                return;
            }

            var probe = new Image();
            probe.onload = function () {
                if (probe.naturalWidth > 0) {
                    imageProbeCache[p] = 'ok';
                    attachImg(p);
                } else {
                    imageProbeCache[p] = 'fail';
                    tryNext(idx + 1);
                }
            };
            probe.onerror = function () {
                imageProbeCache[p] = 'fail';
                tryNext(idx + 1);
            };
            probe.src = p;
        }

        tryNext(0);
    }

    function applyCustomImageWithFallback(containerEl, imgPath, altText, className) {
        applyAssetWithFallbackChain(containerEl, [imgPath], altText, className);
    }

    // ================================================================
    // 三、原創韓漫校園風 SVG 素材工廠（無中文字畫死在圖片內）
    // ================================================================

    /**
     * 產生校園背景 SVG (home / corridor / classroom / poster)
     */
    function createBackgroundSVG(sceneKey) {
        switch (sceneKey) {
            case 'corridor':
                return (
                    '<svg class="svg-art svg-bg" viewBox="0 0 960 540" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' +
                    '<defs>' +
                    '  <linearGradient id="corrSky" x1="0" y1="0" x2="0" y2="1">' +
                    '    <stop offset="0%" stop-color="#48B8FF"/>' +
                    '    <stop offset="100%" stop-color="#C7EDFF"/>' +
                    '  </linearGradient>' +
                    '  <linearGradient id="corrWall" x1="0" y1="0" x2="0" y2="1">' +
                    '    <stop offset="0%" stop-color="#FFF9EB"/>' +
                    '    <stop offset="100%" stop-color="#FDE9B8"/>' +
                    '  </linearGradient>' +
                    '  <linearGradient id="corrFloor" x1="0" y1="0" x2="0" y2="1">' +
                    '    <stop offset="0%" stop-color="#E2ECFF"/>' +
                    '    <stop offset="100%" stop-color="#B8D2FF"/>' +
                    '  </linearGradient>' +
                    '</defs>' +
                    '<!-- 天花板與牆面透視 -->' +
                    '<rect width="960" height="540" fill="url(#corrWall)"/>' +
                    '<polygon points="0,0 960,0 760,110 200,110" fill="#DDE8FF" stroke="#172039" stroke-width="4"/>' +
                    '<!-- 左側窗戶看出去的藍天白雲 -->' +
                    '<polygon points="0,65 200,110 200,320 0,385" fill="url(#corrSky)" stroke="#172039" stroke-width="4"/>' +
                    '<circle cx="70" cy="155" r="28" fill="#FFFFFF" opacity="0.9"/>' +
                    '<circle cx="100" cy="162" r="22" fill="#FFFFFF" opacity="0.9"/>' +
                    '<line x1="0" y1="225" x2="200" y2="215" stroke="#172039" stroke-width="5"/>' +
                    '<line x1="95" y1="86" x2="95" y2="352" stroke="#172039" stroke-width="5"/>' +
                    '<!-- 走廊盡頭牆面與教室門 -->' +
                    '<rect x="200" y="110" width="560" height="230" fill="#FFFDF5" stroke="#172039" stroke-width="4"/>' +
                    '<rect x="255" y="145" width="130" height="195" rx="4" fill="#A5D8FF" stroke="#172039" stroke-width="4"/>' +
                    '<rect x="275" y="168" width="90" height="75" fill="#E8F6FF" stroke="#172039" stroke-width="3"/>' +
                    '<circle cx="368" cy="258" r="6" fill="#FFD93D" stroke="#172039" stroke-width="3"/>' +
                    '<!-- 佈告欄 -->' +
                    '<rect x="430" y="150" width="210" height="115" rx="6" fill="#43C99A" stroke="#172039" stroke-width="4"/>' +
                    '<rect x="448" y="168" width="52" height="65" fill="#FFFFFF" stroke="#172039" stroke-width="3" transform="rotate(-3 474 200)"/>' +
                    '<rect x="515" y="172" width="52" height="62" fill="#FFD93D" stroke="#172039" stroke-width="3" transform="rotate(2 541 203)"/>' +
                    '<rect x="578" y="166" width="46" height="58" fill="#FF9EB5" stroke="#172039" stroke-width="3"/>' +
                    '<!-- 右側置物櫃 -->' +
                    '<polygon points="760,110 960,60 960,395 760,340" fill="#48B8FF" stroke="#172039" stroke-width="4"/>' +
                    '<line x1="840" y1="90" x2="840" y2="362" stroke="#172039" stroke-width="4"/>' +
                    '<line x1="910" y1="73" x2="910" y2="381" stroke="#172039" stroke-width="4"/>' +
                    '<line x1="760" y1="225" x2="960" y2="225" stroke="#172039" stroke-width="4"/>' +
                    '<!-- 透視地板磁磚 -->' +
                    '<polygon points="0,385 200,340 760,340 960,395 960,540 0,540" fill="url(#corrFloor)" stroke="#172039" stroke-width="4"/>' +
                    '<line x1="200" y1="340" x2="40" y2="540" stroke="#2563EB" stroke-width="2.5" opacity="0.45"/>' +
                    '<line x1="380" y1="340" x2="320" y2="540" stroke="#2563EB" stroke-width="2.5" opacity="0.45"/>' +
                    '<line x1="580" y1="340" x2="640" y2="540" stroke="#2563EB" stroke-width="2.5" opacity="0.45"/>' +
                    '<line x1="760" y1="340" x2="920" y2="540" stroke="#2563EB" stroke-width="2.5" opacity="0.45"/>' +
                    '<line x1="110" y1="415" x2="850" y2="415" stroke="#2563EB" stroke-width="2.5" opacity="0.4"/>' +
                    '<line x1="30" y1="480" x2="930" y2="480" stroke="#2563EB" stroke-width="2.5" opacity="0.4"/>' +
                    '<!-- 掉落的課本（呼應走廊擦撞） -->' +
                    '<g transform="translate(650,435) rotate(-14)">' +
                    '  <rect x="0" y="0" width="76" height="52" rx="4" fill="#FFD93D" stroke="#172039" stroke-width="4"/>' +
                    '  <line x1="12" y1="14" x2="62" y2="14" stroke="#172039" stroke-width="3"/>' +
                    '  <line x1="12" y1="26" x2="50" y2="26" stroke="#172039" stroke-width="3"/>' +
                    '</g>' +
                    '<g transform="translate(740,460) rotate(18)">' +
                    '  <rect x="0" y="0" width="68" height="46" rx="4" fill="#FF5252" stroke="#172039" stroke-width="4"/>' +
                    '  <rect x="8" y="8" width="52" height="12" fill="#FFFFFF" stroke="#172039" stroke-width="2"/>' +
                    '</g>' +
                    '<!-- 陽光斜射光束 -->' +
                    '<polygon points="0,120 200,150 420,540 80,540" fill="#FFD93D" opacity="0.14"/>' +
                    '</svg>'
                );

            case 'classroom':
                return (
                    '<svg class="svg-art svg-bg" viewBox="0 0 960 540" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' +
                    '<defs>' +
                    '  <linearGradient id="clsWall" x1="0" y1="0" x2="0" y2="1">' +
                    '    <stop offset="0%" stop-color="#FFFDF5"/>' +
                    '    <stop offset="100%" stop-color="#EBF5FF"/>' +
                    '  </linearGradient>' +
                    '</defs>' +
                    '<rect width="960" height="540" fill="url(#clsWall)"/>' +
                    '<!-- 教室黑板 -->' +
                    '<rect x="190" y="68" width="540" height="215" rx="8" fill="#1F6F54" stroke="#172039" stroke-width="5"/>' +
                    '<rect x="180" y="280" width="560" height="18" rx="4" fill="#D99B52" stroke="#172039" stroke-width="4"/>' +
                    '<!-- 黑板上的幾何粉筆插畫 -->' +
                    '<circle cx="290" cy="155" r="36" fill="none" stroke="#FFFFFF" stroke-width="3" stroke-dasharray="7 5" opacity="0.8"/>' +
                    '<polygon points="365,190 410,115 455,190" fill="none" stroke="#FFD93D" stroke-width="3" opacity="0.85"/>' +
                    '<path d="M510,145 Q555,105 600,145 T680,145" fill="none" stroke="#A5D8FF" stroke-width="3" opacity="0.85"/>' +
                    '<!-- 牆上時鐘 -->' +
                    '<circle cx="835" cy="115" r="40" fill="#FFFFFF" stroke="#172039" stroke-width="4"/>' +
                    '<circle cx="835" cy="115" r="5" fill="#172039"/>' +
                    '<line x1="835" y1="115" x2="835" y2="90" stroke="#172039" stroke-width="4" stroke-linecap="round"/>' +
                    '<line x1="835" y1="115" x2="858" y2="122" stroke="#FF5252" stroke-width="3" stroke-linecap="round"/>' +
                    '<!-- 左側窗戶 -->' +
                    '<rect x="20" y="75" width="130" height="225" rx="6" fill="#70D0FF" stroke="#172039" stroke-width="4"/>' +
                    '<circle cx="72" cy="135" r="24" fill="#FFFFFF" opacity="0.9"/>' +
                    '<circle cx="105" cy="145" r="18" fill="#FFFFFF" opacity="0.9"/>' +
                    '<line x1="85" y1="75" x2="85" y2="300" stroke="#172039" stroke-width="4"/>' +
                    '<line x1="20" y1="185" x2="150" y2="185" stroke="#172039" stroke-width="4"/>' +
                    '<!-- 教室地板 -->' +
                    '<rect x="0" y="365" width="960" height="175" fill="#FDE6B8" stroke="#172039" stroke-width="4"/>' +
                    '<!-- 課桌椅與文具 -->' +
                    '<rect x="115" y="385" width="235" height="28" rx="6" fill="#E6A962" stroke="#172039" stroke-width="4"/>' +
                    '<rect x="145" y="413" width="18" height="110" fill="#5D6F8E" stroke="#172039" stroke-width="3"/>' +
                    '<rect x="305" y="413" width="18" height="110" fill="#5D6F8E" stroke="#172039" stroke-width="3"/>' +
                    '<rect x="610" y="385" width="245" height="28" rx="6" fill="#E6A962" stroke="#172039" stroke-width="4"/>' +
                    '<rect x="640" y="413" width="18" height="110" fill="#5D6F8E" stroke="#172039" stroke-width="3"/>' +
                    '<rect x="808" y="413" width="18" height="110" fill="#5D6F8E" stroke="#172039" stroke-width="3"/>' +
                    '<!-- 桌上筆記本與鉛筆 -->' +
                    '<rect x="665" y="360" width="95" height="24" rx="3" fill="#FFFFFF" stroke="#172039" stroke-width="3"/>' +
                    '<rect x="775" y="369" width="58" height="12" rx="3" fill="#FFD93D" stroke="#172039" stroke-width="3"/>' +
                    '</svg>'
                );

            case 'poster':
                return (
                    '<svg class="svg-art svg-bg" viewBox="0 0 960 540" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' +
                    '<defs>' +
                    '  <linearGradient id="postWall" x1="0" y1="0" x2="0" y2="1">' +
                    '    <stop offset="0%" stop-color="#F2EEFF"/>' +
                    '    <stop offset="100%" stop-color="#DCEBFF"/>' +
                    '  </linearGradient>' +
                    '</defs>' +
                    '<rect width="960" height="540" fill="url(#postWall)"/>' +
                    '<!-- 教室彩色三角旗 -->' +
                    '<path d="M0,45 Q240,95 480,55 T960,50" fill="none" stroke="#172039" stroke-width="3"/>' +
                    '<polygon points="90,62 135,68 110,108" fill="#FFD93D" stroke="#172039" stroke-width="3"/>' +
                    '<polygon points="210,72 255,73 232,115" fill="#FF5252" stroke="#172039" stroke-width="3"/>' +
                    '<polygon points="340,68 385,63 364,106" fill="#43C99A" stroke="#172039" stroke-width="3"/>' +
                    '<polygon points="620,62 665,67 642,108" fill="#48B8FF" stroke="#172039" stroke-width="3"/>' +
                    '<polygon points="760,64 805,58 784,102" fill="#8157E6" stroke="#172039" stroke-width="3"/>' +
                    '<!-- 背景正在聊天的組員剪影與聊天氣泡 -->' +
                    '<g opacity="0.88">' +
                    '  <circle cx="755" cy="215" r="32" fill="#7D8FB3" stroke="#172039" stroke-width="4"/>' +
                    '  <path d="M710,320 Q755,248 800,320 Z" fill="#5D74A3" stroke="#172039" stroke-width="4"/>' +
                    '  <circle cx="850" cy="222" r="30" fill="#8D9EC2" stroke="#172039" stroke-width="4"/>' +
                    '  <path d="M808,320 Q850,255 892,320 Z" fill="#6F86B5" stroke="#172039" stroke-width="4"/>' +
                    '  <!-- 聊天泡泡圖示（純符號） -->' +
                    '  <rect x="750" y="130" width="96" height="44" rx="18" fill="#FFFFFF" stroke="#172039" stroke-width="3.5"/>' +
                    '  <circle cx="778" cy="152" r="5" fill="#8157E6"/>' +
                    '  <circle cx="798" cy="152" r="5" fill="#48B8FF"/>' +
                    '  <circle cx="818" cy="152" r="5" fill="#FF5252"/>' +
                    '</g>' +
                    '<!-- 大分組桌面 -->' +
                    '<polygon points="40,335 920,335 960,540 0,540" fill="#F6C97E" stroke="#172039" stroke-width="5"/>' +
                    '<!-- 畫到一半的大型海報紙 -->' +
                    '<polygon points="150,362 810,362 855,515 105,515" fill="#FFFFFF" stroke="#172039" stroke-width="4"/>' +
                    '<!-- 海報上畫了一半的星星與彩帶 -->' +
                    '<polygon points="265,400 278,428 308,430 285,448 293,478 265,462 238,478 245,448 222,430 252,428" fill="#FFD93D" stroke="#172039" stroke-width="3"/>' +
                    '<rect x="335" y="405" width="160" height="22" rx="6" fill="#48B8FF" stroke="#172039" stroke-width="3"/>' +
                    '<rect x="335" y="445" width="110" height="16" rx="5" fill="#43C99A" opacity="0.6" stroke="#172039" stroke-width="2.5"/>' +
                    '<!-- 空白虛線區（代表還沒畫完） -->' +
                    '<rect x="545" y="395" width="215" height="92" rx="8" fill="#F3F7FF" stroke="#8157E6" stroke-width="3" stroke-dasharray="10 7"/>' +
                    '<!-- 彩色簽字筆 -->' +
                    '<rect x="64" y="420" width="70" height="16" rx="5" fill="#FF5252" stroke="#172039" stroke-width="3" transform="rotate(-22 99 428)"/>' +
                    '<rect x="835" y="410" width="74" height="16" rx="5" fill="#43C99A" stroke="#172039" stroke-width="3" transform="rotate(24 872 418)"/>' +
                    '</svg>'
                );

            case 'home':
            default:
                return (
                    '<svg class="svg-art svg-bg" viewBox="0 0 1200 680" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' +
                    '<defs>' +
                    '  <linearGradient id="homeSky" x1="0" y1="0" x2="0" y2="1">' +
                    '    <stop offset="0%" stop-color="#2563EB"/>' +
                    '    <stop offset="52%" stop-color="#48B8FF"/>' +
                    '    <stop offset="100%" stop-color="#BCE9FF"/>' +
                    '  </linearGradient>' +
                    '</defs>' +
                    '<rect width="1200" height="680" fill="url(#homeSky)"/>' +
                    '<!-- 漫畫熱血放射速度線 -->' +
                    '<g opacity="0.16" stroke="#FFFFFF" stroke-width="10">' +
                    '  <line x1="600" y1="260" x2="0" y2="0"/>' +
                    '  <line x1="600" y1="260" x2="260" y2="0"/>' +
                    '  <line x1="600" y1="260" x2="600" y2="0"/>' +
                    '  <line x1="600" y1="260" x2="940" y2="0"/>' +
                    '  <line x1="600" y1="260" x2="1200" y2="0"/>' +
                    '  <line x1="600" y1="260" x2="1200" y2="280"/>' +
                    '  <line x1="600" y1="260" x2="0" y2="280"/>' +
                    '</g>' +
                    '<!-- 漫畫大朵白雲 -->' +
                    '<g fill="#FFFFFF" stroke="#172039" stroke-width="4">' +
                    '  <path d="M90,190 Q110,140 165,152 Q195,118 245,145 Q285,148 290,190 Z"/>' +
                    '  <path d="M880,165 Q905,115 960,128 Q1000,98 1050,130 Q1098,132 1105,165 Z"/>' +
                    '</g>' +
                    '<!-- 遠景綠山與校舍建築 -->' +
                    '<path d="M0,520 Q300,415 620,490 T1200,470 L1200,680 L0,680 Z" fill="#43C99A" stroke="#172039" stroke-width="5"/>' +
                    '<!-- 校園校舍主體 -->' +
                    '<g transform="translate(150,335)">' +
                    '  <rect x="0" y="60" width="900" height="175" rx="8" fill="#FFF8E8" stroke="#172039" stroke-width="5"/>' +
                    '  <rect x="365" y="5" width="170" height="230" rx="8" fill="#FFFFFF" stroke="#172039" stroke-width="5"/>' +
                    '  <polygon points="350,10 450,-48 550,10" fill="#FF5252" stroke="#172039" stroke-width="5"/>' +
                    '  <circle cx="450" cy="64" r="30" fill="#FFD93D" stroke="#172039" stroke-width="4"/>' +
                    '  <line x1="450" y1="64" x2="450" y2="46" stroke="#172039" stroke-width="4" stroke-linecap="round"/>' +
                    '  <line x1="450" y1="64" x2="466" y2="68" stroke="#172039" stroke-width="3.5" stroke-linecap="round"/>' +
                    '  <!-- 校舍窗戶 -->' +
                    '  <g fill="#70D0FF" stroke="#172039" stroke-width="3.5">' +
                    '    <rect x="45" y="95" width="60" height="46" rx="4"/>' +
                    '    <rect x="135" y="95" width="60" height="46" rx="4"/>' +
                    '    <rect x="225" y="95" width="60" height="46" rx="4"/>' +
                    '    <rect x="615" y="95" width="60" height="46" rx="4"/>' +
                    '    <rect x="705" y="95" width="60" height="46" rx="4"/>' +
                    '    <rect x="795" y="95" width="60" height="46" rx="4"/>' +
                    '  </g>' +
                    '  <!-- 大門 -->' +
                    '  <rect x="415" y="155" width="70" height="80" rx="6" fill="#2563EB" stroke="#172039" stroke-width="4"/>' +
                    '</g>' +
                    '<!-- 前景校園操場與樹木 -->' +
                    '<rect x="0" y="560" width="1200" height="120" fill="#FDE6B8" stroke="#172039" stroke-width="5"/>' +
                    '<g stroke="#172039" stroke-width="4">' +
                    '  <rect x="75" y="495" width="24" height="75" fill="#9A6238"/>' +
                    '  <circle cx="87" cy="465" r="50" fill="#43C99A"/>' +
                    '  <rect x="1090" y="495" width="24" height="75" fill="#9A6238"/>' +
                    '  <circle cx="1102" cy="465" r="50" fill="#43C99A"/>' +
                    '</g>' +
                    '</svg>'
                );
        }
    }

    /**
     * 產生人物臉部表情 SVG 片段（共用：angry / defensive / calm / happy）
     */
    function buildFaceExpressionSVG(mood) {
        if (mood === 'angry') {
            return (
                '<!-- 生氣表情：緊皺眉＋怒吼嘴＋怒氣符號 -->' +
                '<path d="M98,125 L126,136" stroke="#172039" stroke-width="5.5" stroke-linecap="round"/>' +
                '<path d="M182,125 L154,136" stroke="#172039" stroke-width="5.5" stroke-linecap="round"/>' +
                '<ellipse cx="114" cy="147" rx="10" ry="9" fill="#172039"/>' +
                '<circle cx="111" cy="144" r="3" fill="#FFFFFF"/>' +
                '<ellipse cx="166" cy="147" rx="10" ry="9" fill="#172039"/>' +
                '<circle cx="163" cy="144" r="3" fill="#FFFFFF"/>' +
                '<ellipse cx="96" cy="162" rx="10" ry="5" fill="#FF5252" opacity="0.55"/>' +
                '<ellipse cx="184" cy="162" rx="10" ry="5" fill="#FF5252" opacity="0.55"/>' +
                '<path d="M122,184 Q140,165 158,184 Q140,198 122,184 Z" fill="#FF5252" stroke="#172039" stroke-width="4"/>' +
                '<path d="M129,179 L151,179" stroke="#FFFFFF" stroke-width="3.5" stroke-linecap="round"/>' +
                '<!-- 漫畫怒氣青筋符號 -->' +
                '<g class="fx-anger-mark" transform="translate(205,72)">' +
                '  <path d="M0,12 Q10,12 10,0 M18,0 Q18,12 28,12 M0,20 Q10,20 10,32 M18,32 Q18,20 28,20" fill="none" stroke="#FF5252" stroke-width="5" stroke-linecap="round"/>' +
                '</g>'
            );
        }
        if (mood === 'defensive') {
            return (
                '<!-- 防備／疑惑表情：斜眼、皺眉、緊抿嘴、汗滴 -->' +
                '<path d="M98,131 Q113,124 126,133" fill="none" stroke="#172039" stroke-width="4.5" stroke-linecap="round"/>' +
                '<path d="M154,130 Q168,122 182,129" fill="none" stroke="#172039" stroke-width="4.5" stroke-linecap="round"/>' +
                '<ellipse cx="115" cy="148" rx="11" ry="10" fill="#FFFFFF" stroke="#172039" stroke-width="3.5"/>' +
                '<circle cx="119" cy="148" r="5" fill="#172039"/>' +
                '<ellipse cx="165" cy="148" rx="11" ry="10" fill="#FFFFFF" stroke="#172039" stroke-width="3.5"/>' +
                '<circle cx="169" cy="148" r="5" fill="#172039"/>' +
                '<path d="M126,178 Q140,172 154,179" fill="none" stroke="#172039" stroke-width="4.5" stroke-linecap="round"/>' +
                '<!-- 漫畫汗滴符號 -->' +
                '<g class="fx-sweat-drop" transform="translate(204,102)">' +
                '  <path d="M10,0 Q20,16 10,26 Q0,16 10,0 Z" fill="#48B8FF" stroke="#172039" stroke-width="3"/>' +
                '  <circle cx="8" cy="15" r="2.5" fill="#FFFFFF"/>' +
                '</g>'
            );
        }
        if (mood === 'happy') {
            return (
                '<!-- 開心／和解表情：彎彎笑眼＋燦爛笑容＋閃亮星星 -->' +
                '<path d="M98,126 Q113,118 126,126" fill="none" stroke="#172039" stroke-width="4" stroke-linecap="round"/>' +
                '<path d="M154,126 Q168,118 182,126" fill="none" stroke="#172039" stroke-width="4" stroke-linecap="round"/>' +
                '<path d="M102,148 Q114,134 126,148" fill="none" stroke="#172039" stroke-width="5" stroke-linecap="round"/>' +
                '<path d="M154,148 Q166,134 178,148" fill="none" stroke="#172039" stroke-width="5" stroke-linecap="round"/>' +
                '<ellipse cx="95" cy="162" rx="11" ry="6" fill="#FF8DA1" opacity="0.65"/>' +
                '<ellipse cx="185" cy="162" rx="11" ry="6" fill="#FF8DA1" opacity="0.65"/>' +
                '<path d="M122,172 Q140,196 158,172 Z" fill="#FF7B89" stroke="#172039" stroke-width="4"/>' +
                '<!-- 閃亮星星符號 -->' +
                '<g class="fx-happy-sparkle" transform="translate(208,68)">' +
                '  <path d="M14,0 L18,10 L28,14 L18,18 L14,28 L10,18 L0,14 L10,10 Z" fill="#FFD93D" stroke="#172039" stroke-width="2.5"/>' +
                '</g>'
            );
        }
        // calm（平靜傾聽）
        return (
            '<!-- 平靜表情：放鬆眉毛＋專注眼神＋柔和微笑 -->' +
            '<path d="M99,129 Q113,124 126,129" fill="none" stroke="#172039" stroke-width="4" stroke-linecap="round"/>' +
            '<path d="M154,129 Q168,124 181,129" fill="none" stroke="#172039" stroke-width="4" stroke-linecap="round"/>' +
            '<ellipse cx="114" cy="148" rx="9" ry="10" fill="#172039"/>' +
            '<circle cx="111" cy="144" r="3.5" fill="#FFFFFF"/>' +
            '<ellipse cx="166" cy="148" rx="9" ry="10" fill="#172039"/>' +
            '<circle cx="163" cy="144" r="3.5" fill="#FFFFFF"/>' +
            '<ellipse cx="98" cy="163" rx="8" ry="4" fill="#FFA6B8" opacity="0.45"/>' +
            '<ellipse cx="182" cy="163" rx="8" ry="4" fill="#FFA6B8" opacity="0.45"/>' +
            '<path d="M128,176 Q140,184 152,176" fill="none" stroke="#172039" stroke-width="4" stroke-linecap="round"/>'
        );
    }

    /**
     * 產生三位原創 NPC 半身立繪 SVG (xiang / qing / yu)
     */
    function createCharacterSVG(npcId, mood) {
        var face = buildFaceExpressionSVG(mood);

        if (npcId === 'axiang' || npcId === 'xiang') {
            // 第一關：阿翔（黃色上衣、熱血刺刺頭、抱著一疊書）
            return (
                '<svg class="svg-art svg-character" viewBox="0 0 280 320" aria-hidden="true">' +
                '<!-- 身體與黃色運動風上衣 -->' +
                '<path d="M58,318 L72,228 Q140,206 208,228 L222,318 Z" fill="#FFD93D" stroke="#172039" stroke-width="5"/>' +
                '<path d="M112,216 L140,244 L168,216" fill="#2563EB" stroke="#172039" stroke-width="4"/>' +
                '<rect x="124" y="196" width="32" height="28" rx="10" fill="#FFE0C2" stroke="#172039" stroke-width="4"/>' +
                '<!-- 頭部與耳朵 -->' +
                '<circle cx="77" cy="152" r="14" fill="#FFE0C2" stroke="#172039" stroke-width="4"/>' +
                '<circle cx="203" cy="152" r="14" fill="#FFE0C2" stroke="#172039" stroke-width="4"/>' +
                '<ellipse cx="140" cy="144" rx="64" ry="64" fill="#FFE0C2" stroke="#172039" stroke-width="5"/>' +
                '<!-- 少年漫畫刺刺頭短髮 -->' +
                '<path d="M72,140 Q66,80 105,65 L120,42 L145,62 L172,44 L182,70 Q216,84 208,142 Q194,108 175,112 L160,94 L142,115 L122,94 L104,114 Q86,108 72,140 Z" fill="#3A2D28" stroke="#172039" stroke-width="5" stroke-linejoin="round"/>' +
                face +
                '<!-- 手上抱著的一疊課本 -->' +
                '<g transform="translate(68,242)">' +
                '  <rect x="0" y="34" width="144" height="26" rx="4" fill="#2563EB" stroke="#172039" stroke-width="4"/>' +
                '  <rect x="10" y="16" width="132" height="22" rx="4" fill="#43C99A" stroke="#172039" stroke-width="4"/>' +
                '  <rect x="18" y="0" width="120" height="20" rx="4" fill="#FF5252" stroke="#172039" stroke-width="4"/>' +
                '  <line x1="12" y1="47" x2="132" y2="47" stroke="#FFFFFF" stroke-width="3"/>' +
                '  <!-- 雙手扶書 -->' +
                '  <circle cx="14" cy="40" r="15" fill="#FFE0C2" stroke="#172039" stroke-width="4"/>' +
                '  <circle cx="130" cy="40" r="15" fill="#FFE0C2" stroke="#172039" stroke-width="4"/>' +
                '</g>' +
                '</svg>'
            );
        }

        if (npcId === 'teammate' || npcId === 'qing') {
            // 第二關：小晴（可愛鮑伯短髮＋髮夾、水藍色校服襯衫、拿著橡皮擦）
            return (
                '<svg class="svg-art svg-character" viewBox="0 0 280 320" aria-hidden="true">' +
                '<!-- 後方長鮑伯頭髮輪廓 -->' +
                '<path d="M62,150 Q58,64 140,62 Q222,64 218,150 L224,225 Q140,242 56,225 Z" fill="#4A3548" stroke="#172039" stroke-width="5"/>' +
                '<!-- 身體與水藍襯衫＋領結 -->' +
                '<path d="M64,318 L80,228 Q140,208 200,228 L216,318 Z" fill="#48B8FF" stroke="#172039" stroke-width="5"/>' +
                '<polygon points="108,218 140,256 172,218" fill="#FFFFFF" stroke="#172039" stroke-width="4"/>' +
                '<polygon points="130,244 150,244 140,264" fill="#FF5252" stroke="#172039" stroke-width="3"/>' +
                '<rect x="125" y="196" width="30" height="28" rx="10" fill="#FFE4CC" stroke="#172039" stroke-width="4"/>' +
                '<!-- 臉部 -->' +
                '<ellipse cx="140" cy="146" rx="60" ry="62" fill="#FFE4CC" stroke="#172039" stroke-width="5"/>' +
                '<!-- 瀏海與黃色星星髮夾 -->' +
                '<path d="M78,136 Q84,78 140,76 Q196,78 202,136 Q180,104 162,118 L145,98 L128,120 Q105,102 78,136 Z" fill="#4A3548" stroke="#172039" stroke-width="4.5" stroke-linejoin="round"/>' +
                '<rect x="172" y="96" width="24" height="10" rx="4" fill="#FFD93D" stroke="#172039" stroke-width="3" transform="rotate(18 184 101)"/>' +
                face +
                '<!-- 手上拿著的藍白橡皮擦 -->' +
                '<g transform="translate(174,238) rotate(-12)">' +
                '  <rect x="0" y="0" width="46" height="30" rx="5" fill="#FFFFFF" stroke="#172039" stroke-width="4"/>' +
                '  <rect x="14" y="0" width="32" height="30" rx="4" fill="#2563EB" stroke="#172039" stroke-width="4"/>' +
                '  <line x1="22" y1="15" x2="38" y2="15" stroke="#FFD93D" stroke-width="4" stroke-linecap="round"/>' +
                '  <circle cx="10" cy="30" r="14" fill="#FFE4CC" stroke="#172039" stroke-width="4"/>' +
                '</g>' +
                '</svg>'
            );
        }

        // 第三關：小宇（微亂黑髮、綠白運動外套、拿著海報簽字筆）
        return (
            '<svg class="svg-art svg-character" viewBox="0 0 280 320" aria-hidden="true">' +
            '<!-- 身體與綠白運動外套 -->' +
            '<path d="M56,318 L72,226 Q140,204 208,226 L224,318 Z" fill="#43C99A" stroke="#172039" stroke-width="5"/>' +
            '<rect x="116" y="218" width="48" height="100" fill="#FFFFFF" stroke="#172039" stroke-width="4"/>' +
            '<line x1="140" y1="218" x2="140" y2="318" stroke="#172039" stroke-width="3.5"/>' +
            '<rect x="124" y="196" width="32" height="28" rx="10" fill="#FFDEC0" stroke="#172039" stroke-width="4"/>' +
            '<!-- 頭部與耳朵 -->' +
            '<circle cx="77" cy="152" r="13" fill="#FFDEC0" stroke="#172039" stroke-width="4"/>' +
            '<circle cx="203" cy="152" r="13" fill="#FFDEC0" stroke="#172039" stroke-width="4"/>' +
            '<ellipse cx="140" cy="144" rx="63" ry="63" fill="#FFDEC0" stroke="#172039" stroke-width="5"/>' +
            '<!-- 率性黑髮與呆毛 -->' +
            '<path d="M74,144 Q68,78 138,68 Q210,76 206,144 Q188,106 164,114 L148,96 L124,118 Q98,102 74,144 Z" fill="#1F2A44" stroke="#172039" stroke-width="5" stroke-linejoin="round"/>' +
            '<path d="M138,68 Q150,42 168,54" fill="none" stroke="#172039" stroke-width="5" stroke-linecap="round"/>' +
            face +
            '<!-- 手拿彩色海報筆 -->' +
            '<g transform="translate(182,232) rotate(22)">' +
            '  <rect x="6" y="-12" width="16" height="58" rx="4" fill="#8157E6" stroke="#172039" stroke-width="4"/>' +
            '  <polygon points="6,-12 22,-12 14,-28" fill="#FFD93D" stroke="#172039" stroke-width="3.5"/>' +
            '  <circle cx="14" cy="36" r="15" fill="#FFDEC0" stroke="#172039" stroke-width="4"/>' +
            '</g>' +
            '</svg>'
        );
    }

    /**
     * 產生魔鏡精靈 SVG (default / thinking / warning / happy)
     */
    function createMirrorSVG(mood) {
        var faceMarkup = '';
        var auraColor = '#48B8FF';

        if (mood === 'warning') {
            auraColor = '#FF5252';
            faceMarkup =
                '<path d="M84,96 L102,102" stroke="#172039" stroke-width="4.5" stroke-linecap="round"/>' +
                '<path d="M136,96 L118,102" stroke="#172039" stroke-width="4.5" stroke-linecap="round"/>' +
                '<circle cx="94" cy="112" r="7" fill="#172039"/><circle cx="92" cy="110" r="2.5" fill="#FFFFFF"/>' +
                '<circle cx="126" cy="112" r="7" fill="#172039"/><circle cx="124" cy="110" r="2.5" fill="#FFFFFF"/>' +
                '<ellipse cx="110" cy="134" rx="10" ry="8" fill="#FF5252" stroke="#172039" stroke-width="3.5"/>' +
                '<!-- 警告驚嘆號 -->' +
                '<g transform="translate(166,40)">' +
                '  <rect x="6" y="0" width="8" height="22" rx="4" fill="#FF5252" stroke="#172039" stroke-width="2.5"/>' +
                '  <circle cx="10" cy="30" r="4.5" fill="#FF5252" stroke="#172039" stroke-width="2.5"/>' +
                '</g>';
        } else if (mood === 'thinking') {
            auraColor = '#8157E6';
            faceMarkup =
                '<path d="M84,98 Q94,92 104,98" fill="none" stroke="#172039" stroke-width="4" stroke-linecap="round"/>' +
                '<path d="M116,96 Q126,90 136,96" fill="none" stroke="#172039" stroke-width="4" stroke-linecap="round"/>' +
                '<circle cx="96" cy="112" r="7" fill="#172039"/><circle cx="98" cy="109" r="2.5" fill="#FFFFFF"/>' +
                '<circle cx="128" cy="112" r="7" fill="#172039"/><circle cx="130" cy="109" r="2.5" fill="#FFFFFF"/>' +
                '<path d="M103,133 Q110,129 117,133" fill="none" stroke="#172039" stroke-width="4" stroke-linecap="round"/>' +
                '<circle cx="176" cy="54" r="14" fill="#FFD93D" stroke="#172039" stroke-width="3"/>' +
                '<path d="M172,50 Q176,44 180,50 Q180,54 176,56 M176,61 L176,62" fill="none" stroke="#172039" stroke-width="3" stroke-linecap="round"/>';
        } else if (mood === 'happy') {
            auraColor = '#FFD93D';
            faceMarkup =
                '<path d="M84,112 Q94,98 104,112" fill="none" stroke="#172039" stroke-width="4.5" stroke-linecap="round"/>' +
                '<path d="M116,112 Q126,98 136,112" fill="none" stroke="#172039" stroke-width="4.5" stroke-linecap="round"/>' +
                '<ellipse cx="82" cy="122" rx="8" ry="4.5" fill="#FF8DA1" opacity="0.75"/>' +
                '<ellipse cx="138" cy="122" rx="8" ry="4.5" fill="#FF8DA1" opacity="0.75"/>' +
                '<path d="M96,128 Q110,146 124,128 Z" fill="#FF6B8B" stroke="#172039" stroke-width="3.5"/>' +
                '<path d="M172,38 L176,48 L186,52 L176,56 L172,66 L168,56 L158,52 L168,48 Z" fill="#FFD93D" stroke="#172039" stroke-width="2.5"/>';
        } else {
            // default
            faceMarkup =
                '<circle cx="94" cy="112" r="8" fill="#172039"/><circle cx="91" cy="109" r="3" fill="#FFFFFF"/>' +
                '<circle cx="126" cy="112" r="8" fill="#172039"/><circle cx="123" cy="109" r="3" fill="#FFFFFF"/>' +
                '<ellipse cx="82" cy="124" rx="8" ry="4.5" fill="#FF9EB5" opacity="0.65"/>' +
                '<ellipse cx="138" cy="124" rx="8" ry="4.5" fill="#FF9EB5" opacity="0.65"/>' +
                '<path d="M99,130 Q110,141 121,130" fill="none" stroke="#172039" stroke-width="4" stroke-linecap="round"/>';
        }

        return (
            '<svg class="svg-art svg-mirror" viewBox="0 0 220 240" aria-hidden="true">' +
            '<defs>' +
            '  <linearGradient id="mirGlass" x1="0" y1="0" x2="1" y2="1">' +
            '    <stop offset="0%" stop-color="#E6F8FF"/>' +
            '    <stop offset="55%" stop-color="#A8E2FF"/>' +
            '    <stop offset="100%" stop-color="#D7C7FF"/>' +
            '  </linearGradient>' +
            '</defs>' +
            '<!-- 魔法發光光環 -->' +
            '<ellipse cx="110" cy="116" rx="88" ry="88" fill="' + auraColor + '" opacity="0.18"/>' +
            '<!-- 魔法翅膀小飾片 -->' +
            '<path d="M36,112 Q8,86 24,72 Q42,84 48,100 Z" fill="#FFD93D" stroke="#172039" stroke-width="4"/>' +
            '<path d="M184,112 Q212,86 196,72 Q178,84 172,100 Z" fill="#FFD93D" stroke="#172039" stroke-width="4"/>' +
            '<!-- 魔鏡握把 -->' +
            '<rect x="97" y="182" width="26" height="46" rx="12" fill="#8157E6" stroke="#172039" stroke-width="4.5"/>' +
            '<circle cx="110" cy="218" r="10" fill="#FFD93D" stroke="#172039" stroke-width="3.5"/>' +
            '<!-- 華麗魔法紫金鏡框 -->' +
            '<ellipse cx="110" cy="116" rx="70" ry="76" fill="#8157E6" stroke="#172039" stroke-width="5"/>' +
            '<ellipse cx="110" cy="116" rx="58" ry="64" fill="#FFD93D" stroke="#172039" stroke-width="3.5"/>' +
            '<!-- 鏡面玻璃與高光 -->' +
            '<ellipse cx="110" cy="116" rx="50" ry="56" fill="url(#mirGlass)" stroke="#172039" stroke-width="3.5"/>' +
            '<path d="M78,86 Q90,72 104,76" fill="none" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round" opacity="0.85"/>' +
            '<!-- 頂部皇冠寶石 -->' +
            '<polygon points="110,16 122,36 110,50 98,36" fill="#48B8FF" stroke="#172039" stroke-width="4"/>' +
            '<circle cx="88" cy="40" r="7" fill="#FFD93D" stroke="#172039" stroke-width="3"/>' +
            '<circle cx="132" cy="40" r="7" fill="#FFD93D" stroke="#172039" stroke-width="3"/>' +
            faceMarkup +
            '<!-- 飄浮小星星 -->' +
            '<path d="M36,44 L39,52 L47,55 L39,58 L36,66 L33,58 L25,55 L33,52 Z" fill="#FFD93D" stroke="#172039" stroke-width="2"/>' +
            '</svg>'
        );
    }

    // ================================================================
    // 四、逐字顯示動畫管理器
    // ================================================================
    var typewriterTimer = null;
    var activeTypewriterTarget = null;
    var activeTypewriterFullText = '';
    var activeTypewriterDoneCb = null;

    function prefersReducedMotion() {
        return !MagicMirror.CONFIG.ENABLE_ANIMATION ||
            (global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
    }

    function stopTypewriter(completeImmediately) {
        if (typewriterTimer) {
            clearInterval(typewriterTimer);
            typewriterTimer = null;
        }
        if (completeImmediately && activeTypewriterTarget) {
            activeTypewriterTarget.textContent = activeTypewriterFullText;
            var cb = activeTypewriterDoneCb;
            activeTypewriterTarget = null;
            activeTypewriterFullText = '';
            activeTypewriterDoneCb = null;
            if (cb) cb();
        } else {
            activeTypewriterTarget = null;
            activeTypewriterFullText = '';
            activeTypewriterDoneCb = null;
        }
    }

    function isTyping() {
        return typewriterTimer !== null;
    }

    function startTypewriter(el, text, onDone) {
        stopTypewriter(false);
        if (!el) return;

        var full = text || '';
        if (prefersReducedMotion() || full.length === 0) {
            el.textContent = full;
            if (onDone) onDone();
            return;
        }

        activeTypewriterTarget = el;
        activeTypewriterFullText = full;
        activeTypewriterDoneCb = onDone || null;
        el.textContent = '';

        var index = 0;
        var speed = MagicMirror.CONFIG.TYPEWRITER_SPEED_MS || 32;

        typewriterTimer = setInterval(function () {
            index++;
            el.textContent = full.slice(0, index);
            if (index >= full.length) {
                stopTypewriter(true);
            }
        }, speed);
    }

    // ================================================================
    // 五、畫面元件渲染與互動更新
    // ================================================================
    var els = {};

    function cacheElements() {
        els = {
            body: document.body,
            // 五個主要畫面
            screens: {
                home: document.getElementById('screen-home'),
                intro: document.getElementById('screen-intro'),
                stages: document.getElementById('screen-stages'),
                game: document.getElementById('screen-game'),
                complete: document.getElementById('screen-complete')
            },
            // 首頁元素
            homeBg: document.getElementById('home-bg-slot'),
            homeMirror: document.getElementById('home-mirror-slot'),
            // 故事引導元素
            introBg: document.getElementById('intro-bg-slot'),
            introMirror: document.getElementById('intro-mirror-slot'),
            introSpeaker: document.getElementById('intro-speaker'),
            introText: document.getElementById('intro-dialogue-text'),
            introProgress: document.getElementById('intro-step-dots'),
            introNextBtn: document.getElementById('btn-intro-next'),
            // 關卡選擇元素
            stageGrid: document.getElementById('stage-cards-grid'),
            stagesEnergyText: document.getElementById('stages-energy-text'),
            btnViewComplete: document.getElementById('btn-view-complete'),
            // RPG 遊戲畫面：狀態列
            hudStageIndex: document.getElementById('hud-stage-index'),
            hudStageTitle: document.getElementById('hud-stage-title'),
            energyFill: document.getElementById('energy-bar-fill'),
            energyValue: document.getElementById('energy-value'),
            energyFloat: document.getElementById('energy-float-badge'),
            btnSoundToggle: document.getElementById('btn-sound-toggle'),
            // RPG 遊戲畫面：中央舞台
            gameStageWrap: document.getElementById('game-stage-area'),
            gameBg: document.getElementById('game-bg-slot'),
            gameNpc: document.getElementById('game-npc-slot'),
            npcNameTag: document.getElementById('npc-name-tag'),
            npcRoleTag: document.getElementById('npc-role-tag'),
            npcMoodBadge: document.getElementById('npc-mood-badge'),
            npcDialogueBubble: document.getElementById('npc-dialogue-bubble'),
            npcDialogueText: document.getElementById('npc-dialogue-text'),
            stageNarration: document.getElementById('stage-narration-text'),
            spikeOverlay: document.getElementById('spike-warning-overlay'),
            magicGlowOverlay: document.getElementById('magic-glow-overlay'),
            sparkleLayer: document.getElementById('sparkle-particle-layer'),
            // RPG 遊戲畫面：玩家對話區
            memoryChipEmotion: document.getElementById('mem-chip-emotion'),
            memoryChipEvent: document.getElementById('mem-chip-event'),
            memoryChipNeed: document.getElementById('mem-chip-need'),
            mirrorMiniSlot: document.getElementById('mirror-mini-slot'),
            mirrorFeedbackText: document.getElementById('mirror-feedback-text'),
            playerLastReplyBox: document.getElementById('player-last-reply'),
            playerLastReplyText: document.getElementById('player-last-reply-text'),
            playerInputRow: document.getElementById('player-input-row'),
            playerInput: document.getElementById('player-input'),
            charCount: document.getElementById('char-count'),
            voiceStatusBanner: document.getElementById('voice-status-banner'),
            btnVoice: document.getElementById('btn-voice'),
            btnVoiceText: document.getElementById('btn-voice-text'),
            btnHint: document.getElementById('btn-hint'),
            btnSubmit: document.getElementById('btn-submit'),
            nextStageBar: document.getElementById('next-stage-bar'),
            nextStageBadgeText: document.getElementById('next-stage-badge-text'),
            btnNextStage: document.getElementById('btn-next-stage'),
            // 通關成果畫面
            completeBg: document.getElementById('complete-bg-slot'),
            completeMirror: document.getElementById('complete-mirror-slot'),
            completeBadges: document.getElementById('complete-badges-grid'),
            completeEnergy: document.getElementById('complete-energy-value'),
            completeTitle: document.getElementById('complete-title'),
            completeSummary: document.getElementById('complete-summary'),
            completeSubNote: document.getElementById('complete-subnote'),
            completeReflection: document.getElementById('complete-reflection-question'),
            // 各種彈出視窗
            modalHelp: document.getElementById('modal-help'),
            modalHint: document.getElementById('modal-hint'),
            modalVoicePrivacy: document.getElementById('modal-voice-privacy'),
            modalRestart: document.getElementById('modal-restart'),
            // 魔鏡提示視窗內部
            hintMirrorSlot: document.getElementById('hint-mirror-slot'),
            hintEmotions: document.getElementById('hint-emotions-group'),
            hintEvents: document.getElementById('hint-events-group'),
            hintNeeds: document.getElementById('hint-needs-group'),
            hintPreviewText: document.getElementById('hint-preview-text'),
            // 教師除錯面板
            debugPanel: document.getElementById('teacher-debug-panel'),
            debugBody: document.getElementById('debug-panel-body'),
            debugContent: document.getElementById('debug-panel-content')
        };
    }

    /**
     * 切換五大主要畫面
     */
    function showScreen(screenName) {
        stopTypewriter(false);
        var keys = Object.keys(els.screens);
        for (var i = 0; i < keys.length; i++) {
            var k = keys[i];
            var node = els.screens[k];
            if (!node) continue;
            if (k === screenName) {
                node.classList.add('is-active');
                node.setAttribute('aria-hidden', 'false');
            } else {
                node.classList.remove('is-active');
                node.setAttribute('aria-hidden', 'true');
            }
        }
        // 切換畫面時捲回頂部
        global.scrollTo(0, 0);
    }

    /**
     * 渲染背景（含自動圖片替換）
     */
    function renderBackground(containerEl, sceneKey) {
        if (!containerEl) return;
        containerEl.innerHTML = createBackgroundSVG(sceneKey);
        var imgPath = MagicMirror.CONFIG.IMAGE_PATHS.backgrounds[sceneKey];
        applyCustomImageWithFallback(containerEl, imgPath, '校園場景背景', 'custom-bg-img');
    }

    /**
     * 渲染魔鏡道具圖示（優先使用 assets/ui_magic_mirror.png，失敗則自動顯示內建 SVG）
     */
    function renderMirror(containerEl, mood) {
        if (!containerEl) return;
        var m = mood || 'default';
        containerEl.innerHTML = createMirrorSVG(m);
        containerEl.setAttribute('data-mood', m);
        var uiPaths = MagicMirror.CONFIG.IMAGE_PATHS.ui || {};
        applyCustomImageWithFallback(containerEl, uiPaths.mirror, '魔法手持鏡', 'custom-mirror-img');
    }

    /**
     * 渲染引導角色：小花老師（優先使用 assets/char_hana_guide.png，失敗則自動顯示內建 SVG）
     */
    function renderGuide(containerEl, mood) {
        if (!containerEl) return;
        var m = mood || 'default';
        containerEl.innerHTML = createMirrorSVG(m);
        containerEl.setAttribute('data-mood', m);
        var guidePaths = MagicMirror.CONFIG.IMAGE_PATHS.guide || {};
        applyCustomImageWithFallback(containerEl, guidePaths.hana, '小花老師', 'custom-guide-img');
    }

    /**
     * 取得角色立繪主路徑與同角色平滑備援路徑
     */
    function getNpcAssetChain(npcId, mood) {
        var chars = MagicMirror.CONFIG.IMAGE_PATHS.characters || {};
        var fallbacks = MagicMirror.CONFIG.IMAGE_PATHS.characterFallbacks || {};
        var primary = chars[npcId] ? chars[npcId][mood] : null;
        var backup = fallbacks[npcId] ? fallbacks[npcId][mood] : null;
        return [primary, backup];
    }

    /**
     * 渲染 NPC 立繪（含動態表情切換與防破圖備援）
     */
    var MOOD_LABELS = {
        angry: '生氣中',
        defensive: '有點防衛',
        calm: '冷靜傾聽',
        happy: '開心和解'
    };

    function renderNpc(npcId, mood) {
        if (!els.gameNpc) return;
        var m = mood || 'defensive';
        els.gameNpc.innerHTML = createCharacterSVG(npcId, m);
        els.gameNpc.setAttribute('data-mood', m);

        // 切換表情彈跳微動畫
        els.gameNpc.classList.remove('anim-pop');
        void els.gameNpc.offsetWidth;
        els.gameNpc.classList.add('anim-pop');

        if (els.npcMoodBadge) {
            els.npcMoodBadge.textContent = MOOD_LABELS[m] || '';
            els.npcMoodBadge.className = 'npc-mood-badge mood-' + m;
        }

        applyAssetWithFallbackChain(els.gameNpc, getNpcAssetChain(npcId, m), '關卡角色立繪', 'custom-npc-img');
    }

    /**
     * 更新 NPC 對話氣泡（含逐字動畫）
     */
    function setNpcDialogue(text, instant) {
        if (!els.npcDialogueText) return;
        if (els.npcDialogueBubble) {
            els.npcDialogueBubble.classList.remove('anim-bubble-pop');
            void els.npcDialogueBubble.offsetWidth;
            els.npcDialogueBubble.classList.add('anim-bubble-pop');
        }
        if (instant) {
            stopTypewriter(false);
            els.npcDialogueText.textContent = text || '';
        } else {
            startTypewriter(els.npcDialogueText, text || '');
        }
    }

    /**
     * 更新魔鏡精靈即時回饋（使用 textContent 安全渲染）
     */
    function setMirrorFeedback(mood, text, toneClass) {
        renderMirror(els.mirrorMiniSlot, mood || 'default');
        if (els.mirrorFeedbackText) {
            els.mirrorFeedbackText.textContent = text || '';
            els.mirrorFeedbackText.className = 'mirror-feedback-text ' + (toneClass ? 'tone-' + toneClass : '');
        }
    }

    /**
     * 顯示學生上一句原始輸入（純 textContent，防止任何 XSS）
     */
    function setPlayerLastReply(rawText) {
        if (!els.playerLastReplyBox || !els.playerLastReplyText) return;
        if (rawText && rawText.trim()) {
            els.playerLastReplyText.textContent = rawText;
            els.playerLastReplyBox.hidden = false;
        } else {
            els.playerLastReplyText.textContent = '';
            els.playerLastReplyBox.hidden = true;
        }
    }

    /**
     * 更新三要素收集指示膠囊（心情 / 事件 / 希望）
     */
    function updateMemoryChips(mem) {
        var toggleChip = function (el, active) {
            if (!el) return;
            if (active) {
                el.classList.add('is-collected');
            } else {
                el.classList.remove('is-collected');
            }
        };
        toggleChip(els.memoryChipEmotion, mem && mem.hasEmotion);
        toggleChip(els.memoryChipEvent, mem && mem.hasEvent);
        toggleChip(els.memoryChipNeed, mem && mem.hasNeed);
    }

    /**
     * 更新魔鏡能量條與 +20 / -5 浮動特效
     */
    function updateEnergy(energy, delta) {
        var max = MagicMirror.CONFIG.MAX_ENERGY || 100;
        var pct = Math.max(0, Math.min(100, Math.round((energy / max) * 100)));

        if (els.energyFill) {
            els.energyFill.style.width = pct + '%';
        }
        if (els.energyValue) {
            els.energyValue.textContent = energy + ' / ' + max;
        }
        if (els.stagesEnergyText) {
            els.stagesEnergyText.textContent = energy + ' / ' + max;
        }
        if (els.completeEnergy) {
            els.completeEnergy.textContent = energy + ' / ' + max;
        }

        if (delta && delta !== 0 && els.energyFloat) {
            els.energyFloat.textContent = delta > 0 ? '+' + delta : String(delta);
            els.energyFloat.className = 'energy-float-badge ' + (delta > 0 ? 'is-gain' : 'is-loss');
            void els.energyFloat.offsetWidth;
            els.energyFloat.classList.add('anim-float-up');
        } else if (els.energyFloat) {
            els.energyFloat.textContent = '';
            els.energyFloat.className = 'energy-float-badge';
        }
    }

    /**
     * 觸發尖刺警告特效（震動 + 紅色漫畫速度線）
     */
    function triggerSpikeWarning() {
        SoundFX.warning();
        if (prefersReducedMotion()) return;

        if (els.gameStageWrap) {
            els.gameStageWrap.classList.remove('anim-shake');
            void els.gameStageWrap.offsetWidth;
            els.gameStageWrap.classList.add('anim-shake');
        }
        if (els.spikeOverlay) {
            els.spikeOverlay.classList.remove('is-active');
            void els.spikeOverlay.offsetWidth;
            els.spikeOverlay.classList.add('is-active');
            setTimeout(function () {
                if (els.spikeOverlay) els.spikeOverlay.classList.remove('is-active');
            }, 950);
        }
    }

    /**
     * 觸發通關魔法發光與星星粒子特效
     */
    function triggerMagicSuccess() {
        SoundFX.success();
        if (prefersReducedMotion()) return;

        if (els.magicGlowOverlay) {
            els.magicGlowOverlay.classList.remove('is-active');
            void els.magicGlowOverlay.offsetWidth;
            els.magicGlowOverlay.classList.add('is-active');
            setTimeout(function () {
                if (els.magicGlowOverlay) els.magicGlowOverlay.classList.remove('is-active');
            }, 1400);
        }

        if (els.sparkleLayer) {
            els.sparkleLayer.innerHTML = '';
            var colors = ['#FFD93D', '#48B8FF', '#43C99A', '#8157E6', '#FF8DA1'];
            for (var i = 0; i < 16; i++) {
                var star = document.createElement('span');
                star.className = 'sparkle-star';
                star.textContent = i % 2 === 0 ? '★' : '✦';
                star.style.left = (10 + Math.random() * 80) + '%';
                star.style.top = (15 + Math.random() * 65) + '%';
                star.style.color = colors[i % colors.length];
                star.style.animationDelay = (Math.random() * 0.35).toFixed(2) + 's';
                els.sparkleLayer.appendChild(star);
            }
            setTimeout(function () {
                if (els.sparkleLayer) els.sparkleLayer.innerHTML = '';
            }, 1800);
        }
    }

    /**
     * 渲染關卡選擇畫面（含解鎖狀態、新解鎖動畫、已完成徽章）
     */
    function renderStageSelect(stages, progress, newlyUnlockedId, onSelectStage) {
        if (!els.stageGrid) return;
        els.stageGrid.innerHTML = '';

        for (var i = 0; i < stages.length; i++) {
            (function (stage) {
                var isUnlocked = stage.id <= progress.unlockedStage;
                var isCompleted = progress.completedStages.indexOf(stage.id) !== -1;
                var isFullBadge = progress.fullBadgeStages.indexOf(stage.id) !== -1;

                var card = document.createElement('button');
                card.type = 'button';
                card.className = 'stage-card' +
                    (isUnlocked ? ' is-unlocked' : ' is-locked') +
                    (isCompleted ? ' is-completed' : '') +
                    (newlyUnlockedId === stage.id ? ' anim-stage-unlock' : '');
                card.disabled = !isUnlocked;

                // 卡片上方預覽場景＋角色縮圖
                var preview = document.createElement('div');
                preview.className = 'stage-card-preview';

                var bgWrap = document.createElement('div');
                bgWrap.className = 'stage-card-bg';
                renderBackground(bgWrap, stage.sceneKey);
                preview.appendChild(bgWrap);

                var npcWrap = document.createElement('div');
                npcWrap.className = 'stage-card-npc';
                var cardMood = isCompleted ? 'happy' : stage.npc.initialMood;
                npcWrap.innerHTML = createCharacterSVG(stage.npc.id, cardMood);
                applyAssetWithFallbackChain(npcWrap, getNpcAssetChain(stage.npc.id, cardMood), stage.npc.name, 'custom-npc-img');
                preview.appendChild(npcWrap);

                var chapterTag = document.createElement('span');
                chapterTag.className = 'stage-chapter-tag';
                chapterTag.textContent = stage.chapterLabel;
                preview.appendChild(chapterTag);

                var statusTag = document.createElement('span');
                statusTag.className = 'stage-status-tag';
                if (isCompleted) {
                    statusTag.textContent = isFullBadge ? '★ 完整變身' : '✓ 已通關';
                } else if (isUnlocked) {
                    statusTag.textContent = '▶ 挑戰中';
                } else {
                    statusTag.textContent = '🔒 尚未解鎖';
                }
                preview.appendChild(statusTag);

                // 卡片下方文字資訊
                var info = document.createElement('div');
                info.className = 'stage-card-info';

                var titleEl = document.createElement('h3');
                titleEl.className = 'stage-card-title';
                titleEl.textContent = stage.title;

                var descEl = document.createElement('p');
                descEl.className = 'stage-card-desc';
                descEl.textContent = isUnlocked ? stage.shortDesc : '完成前一關即可解鎖這個校園任務！';

                var ctaEl = document.createElement('span');
                ctaEl.className = 'stage-card-cta';
                ctaEl.textContent = isCompleted ? '再次挑戰' : (isUnlocked ? '開始這關' : '等待解鎖');

                info.appendChild(titleEl);
                info.appendChild(descEl);
                info.appendChild(ctaEl);

                card.appendChild(preview);
                card.appendChild(info);

                if (isUnlocked) {
                    card.addEventListener('click', function () {
                        SoundFX.click();
                        onSelectStage(stage.id);
                    });
                }

                els.stageGrid.appendChild(card);
            })(stages[i]);
        }

        // 若三關都已完成，顯示可直接前往「通關成果」的按鈕
        if (els.btnViewComplete) {
            els.btnViewComplete.hidden = progress.completedStages.length < stages.length;
        }
    }

    /**
     * 渲染通關成果畫面（三關徽章＋正向鼓勵＋反思問題）
     */
    function renderCompleteScreen(stages, progress, energy) {
        var content = MagicMirror.COMPLETE_CONTENT;
        renderBackground(els.completeBg, 'ending');
        renderGuide(els.completeMirror, 'happy');
        updateEnergy(energy, 0);

        if (els.completeTitle) els.completeTitle.textContent = content.title;
        if (els.completeSummary) els.completeSummary.textContent = content.summary;
        if (els.completeSubNote) els.completeSubNote.textContent = content.subNote;
        if (els.completeReflection) els.completeReflection.textContent = content.reflectionQuestion;

        if (els.completeBadges) {
            els.completeBadges.innerHTML = '';
            for (var i = 0; i < stages.length; i++) {
                var st = stages[i];
                var isFull = progress.fullBadgeStages.indexOf(st.id) !== -1;

                var badge = document.createElement('div');
                badge.className = 'complete-badge-card';

                var icon = document.createElement('div');
                icon.className = 'complete-badge-icon';
                icon.textContent = i === 0 ? '🛡️' : (i === 1 ? '✨' : '🤝');

                var name = document.createElement('div');
                name.className = 'complete-badge-name';
                name.textContent = st.badgeName;

                var stageName = document.createElement('div');
                stageName.className = 'complete-badge-stage';
                stageName.textContent = st.chapterLabel + '・' + st.title;

                var ribbon = document.createElement('div');
                ribbon.className = 'complete-badge-ribbon';
                ribbon.textContent = isFull ? '★ 完整我訊息' : '✓ 好好說話完成';

                badge.appendChild(icon);
                badge.appendChild(name);
                badge.appendChild(stageName);
                badge.appendChild(ribbon);
                els.completeBadges.appendChild(badge);
            }
        }
    }

    /**
     * 語音按鈕與提示狀態更新
     */
    function updateVoiceUI(voiceInfo) {
        if (!els.btnVoice || !els.playerInputRow) return;

        if (voiceInfo.showButton) {
            els.btnVoice.hidden = false;
            els.playerInputRow.classList.remove('no-voice-btn');
        } else {
            els.btnVoice.hidden = true;
            els.playerInputRow.classList.add('no-voice-btn');
        }

        if (els.voiceStatusBanner) {
            if (voiceInfo.message) {
                els.voiceStatusBanner.textContent = voiceInfo.message;
                els.voiceStatusBanner.className = 'voice-status-banner is-visible tone-info';
            } else {
                els.voiceStatusBanner.textContent = '';
                els.voiceStatusBanner.className = 'voice-status-banner';
            }
        }
    }

    function setVoiceListening(listening) {
        if (!els.btnVoice || !els.btnVoiceText) return;
        if (listening) {
            els.btnVoice.classList.add('is-recording');
            els.btnVoiceText.textContent = '停止錄音';
            els.btnVoice.setAttribute('aria-pressed', 'true');
        } else {
            els.btnVoice.classList.remove('is-recording');
            els.btnVoiceText.textContent = '語音輸入';
            els.btnVoice.setAttribute('aria-pressed', 'false');
        }
    }

    function showVoiceNotice(message, tone) {
        if (!els.voiceStatusBanner) return;
        if (!message) {
            els.voiceStatusBanner.textContent = '';
            els.voiceStatusBanner.className = 'voice-status-banner';
            return;
        }
        els.voiceStatusBanner.textContent = message;
        els.voiceStatusBanner.className = 'voice-status-banner is-visible tone-' + (tone || 'info');
    }

    /**
     * 通用彈窗開關
     */
    function openModal(modalEl) {
        if (!modalEl) return;
        modalEl.classList.add('is-open');
        modalEl.setAttribute('aria-hidden', 'false');
    }

    function closeModal(modalEl) {
        if (!modalEl) return;
        modalEl.classList.remove('is-open');
        modalEl.setAttribute('aria-hidden', 'true');
    }

    // ================================================================
    // 六、魔鏡提示（學習鷹架）視窗控制
    // ================================================================
    var hintSelection = {
        emotion: '',
        event: '',
        need: ''
    };

    function buildHintSentence() {
        var e = hintSelection.emotion || '＿＿';
        var ev = hintSelection.event || '＿＿';
        var n = hintSelection.need || '＿＿';
        return '我覺得' + e + '，因為' + ev + '，我希望' + n + '。';
    }

    function updateHintPreview() {
        if (els.hintPreviewText) {
            els.hintPreviewText.textContent = buildHintSentence();
        }
    }

    function renderHintChips(container, options, fieldKey) {
        if (!container) return;
        container.innerHTML = '';

        for (var i = 0; i < options.length; i++) {
            (function (optText) {
                var btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'hint-chip' + (hintSelection[fieldKey] === optText ? ' is-selected' : '');
                btn.textContent = optText;

                btn.addEventListener('click', function () {
                    SoundFX.click();
                    if (hintSelection[fieldKey] === optText) {
                        hintSelection[fieldKey] = '';
                    } else {
                        hintSelection[fieldKey] = optText;
                    }
                    // 重新更新該區按鈕選中樣式
                    var siblings = container.querySelectorAll('.hint-chip');
                    for (var s = 0; s < siblings.length; s++) {
                        siblings[s].classList.toggle('is-selected', siblings[s].textContent === hintSelection[fieldKey]);
                    }
                    updateHintPreview();
                });

                container.appendChild(btn);
            })(options[i]);
        }
    }

    /**
     * 開啟魔鏡提示視窗，並依本關已偵測到的情緒／事件／需求自動預填
     */
    function openHintModal(stage, memoryState) {
        if (!stage) return;
        renderMirror(els.hintMirrorSlot, 'thinking');

        hintSelection = { emotion: '', event: '', need: '' };

        // 若學生前面回合已經說出情緒或需求，貼心預填到提示欄位（仍可更改）
        if (memoryState) {
            if (memoryState.hasEmotion && memoryState.detectedEmotion) {
                hintSelection.emotion = memoryState.detectedEmotion;
            }
            if (memoryState.hasEvent && memoryState.detectedEvent) {
                // 若有完全對應本關選項則直接套用，否則保留空讓學生可選更完整句
                for (var ei = 0; ei < stage.hints.events.length; ei++) {
                    if (stage.hints.events[ei].indexOf(memoryState.detectedEvent) !== -1) {
                        hintSelection.event = stage.hints.events[ei];
                        break;
                    }
                }
            }
            if (memoryState.hasNeed && memoryState.detectedNeed) {
                for (var ni = 0; ni < stage.hints.needs.length; ni++) {
                    if (stage.hints.needs[ni].indexOf(memoryState.detectedNeed) !== -1) {
                        hintSelection.need = stage.hints.needs[ni];
                        break;
                    }
                }
            }
        }

        renderHintChips(els.hintEmotions, stage.hints.emotions, 'emotion');
        renderHintChips(els.hintEvents, stage.hints.events, 'event');
        renderHintChips(els.hintNeeds, stage.hints.needs, 'need');
        updateHintPreview();

        SoundFX.hint();
        openModal(els.modalHint);
    }

    function resetHintSelections(stage) {
        hintSelection = { emotion: '', event: '', need: '' };
        if (stage) {
            renderHintChips(els.hintEmotions, stage.hints.emotions, 'emotion');
            renderHintChips(els.hintEvents, stage.hints.events, 'event');
            renderHintChips(els.hintNeeds, stage.hints.needs, 'need');
        }
        updateHintPreview();
    }

    // ================================================================
    // 七、教師除錯面板（僅 DEBUG_MODE === true 時顯示）
    // ================================================================
    function initDebugPanel(stages, callbacks) {
        if (!els.debugPanel) return;
        if (!MagicMirror.CONFIG.DEBUG_MODE) {
            els.debugPanel.hidden = true;
            return;
        }

        els.debugPanel.hidden = false;

        var toggleBtn = document.getElementById('btn-debug-toggle');
        if (toggleBtn && els.debugBody) {
            toggleBtn.addEventListener('click', function () {
                var isCollapsed = els.debugBody.hidden;
                els.debugBody.hidden = !isCollapsed;
                toggleBtn.textContent = isCollapsed ? '收合除錯面板 ▼' : '展開除錯面板 ▲';
            });
        }

        // 快速切換關卡按鈕
        var stageBtnsWrap = document.getElementById('debug-stage-buttons');
        if (stageBtnsWrap) {
            stageBtnsWrap.innerHTML = '';
            for (var i = 0; i < stages.length; i++) {
                (function (st) {
                    var b = document.createElement('button');
                    b.type = 'button';
                    b.className = 'debug-mini-btn';
                    b.textContent = '跳至第' + st.id + '關';
                    b.addEventListener('click', function () {
                        if (callbacks.onJumpStage) callbacks.onJumpStage(st.id);
                    });
                    stageBtnsWrap.appendChild(b);
                })(stages[i]);
            }
        }

        var resetBtn = document.getElementById('btn-debug-reset-stage');
        if (resetBtn) {
            resetBtn.addEventListener('click', function () {
                if (callbacks.onResetStage) callbacks.onResetStage();
            });
        }
    }

    function updateDebugPanel(gameState, lastEval) {
        if (!MagicMirror.CONFIG.DEBUG_MODE || !els.debugContent) return;

        var rows = [
            ['目前關卡', '第 ' + gameState.currentStage + ' 關'],
            ['目前能量', gameState.energy + ' / ' + MagicMirror.CONFIG.MAX_ENERGY],
            ['嘗試次數 / 連續未通關', gameState.attemptCount + ' 次 ／ 連續未通關 ' + gameState.consecutiveFailures + ' 次'],
            ['學生原始輸入', lastEval ? lastEval.rawText : '（尚無）'],
            ['正規化後文字', lastEval ? lastEval.normalizedText : '（尚無）'],
            ['命中的情緒詞', lastEval && lastEval.matchedEmotions.length ? lastEval.matchedEmotions.join('、') : '（無）'],
            ['命中的事件詞', lastEval && lastEval.matchedEvents.length ? lastEval.matchedEvents.join('、') : '（無）'],
            ['命中的需求詞', lastEval && lastEval.matchedNeeds.length ? lastEval.matchedNeeds.join('、') : '（無）'],
            ['命中的指責詞', lastEval && lastEval.matchedBlame.length ? lastEval.matchedBlame.join('、') : '（無）'],
            ['最終判定結果', lastEval ? lastEval.resultLabel : '（尚未判定）'],
            [
                '當前對話記憶',
                '情緒:' + (gameState.hasEmotion ? '✓(' + gameState.detectedEmotion + ')' : '✗') +
                ' | 事件:' + (gameState.hasEvent ? '✓(' + gameState.detectedEvent + ')' : '✗') +
                ' | 需求:' + (gameState.hasNeed ? '✓(' + gameState.detectedNeed + ')' : '✗')
            ]
        ];

        els.debugContent.innerHTML = '';
        for (var i = 0; i < rows.length; i++) {
            var dt = document.createElement('div');
            dt.className = 'debug-row';
            var label = document.createElement('span');
            label.className = 'debug-label';
            label.textContent = rows[i][0] + '：';
            var val = document.createElement('span');
            val.className = 'debug-val';
            val.textContent = rows[i][1];
            dt.appendChild(label);
            dt.appendChild(val);
            els.debugContent.appendChild(dt);
        }
    }

    // ================================================================
    // 八、行動裝置虛擬鍵盤 RWD 適配 (visualViewport API)
    // ================================================================
    function initVirtualKeyboardHandler() {
        var baselineHeight = global.innerHeight;

        function checkKeyboardState() {
            var vv = global.visualViewport;
            var currentHeight = vv ? vv.height : global.innerHeight;
            var activeEl = document.activeElement;
            var isInputFocused = activeEl && (activeEl.tagName === 'TEXTAREA' || activeEl.tagName === 'INPUT');

            // 當螢幕高度明顯縮減（超過 140px 或超過 22%）且輸入框聚焦時，判定為虛擬鍵盤彈出
            var heightDrop = baselineHeight - currentHeight;
            var keyboardOpen = isInputFocused && (heightDrop > 140 || currentHeight < baselineHeight * 0.78);

            if (keyboardOpen) {
                document.body.classList.add('keyboard-open');
                document.documentElement.style.setProperty('--vvh', currentHeight + 'px');
                if (els.playerInput) {
                    setTimeout(function () {
                        try {
                            els.playerInput.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                        } catch (e) {
                            els.playerInput.scrollIntoView();
                        }
                    }, 80);
                }
            } else {
                document.body.classList.remove('keyboard-open');
                document.documentElement.style.removeProperty('--vvh');
                if (!isInputFocused && currentHeight > baselineHeight) {
                    baselineHeight = currentHeight;
                }
            }
        }

        if (global.visualViewport) {
            global.visualViewport.addEventListener('resize', checkKeyboardState);
        }
        global.addEventListener('resize', function () {
            if (!document.body.classList.contains('keyboard-open')) {
                baselineHeight = global.innerHeight;
            }
            checkKeyboardState();
        });
        if (els.playerInput) {
            els.playerInput.addEventListener('focus', function () {
                setTimeout(checkKeyboardState, 180);
            });
            els.playerInput.addEventListener('blur', function () {
                setTimeout(checkKeyboardState, 120);
            });
        }
    }

    MagicMirror.UI = {
        SoundFX: SoundFX,
        cacheElements: cacheElements,
        getElements: function () { return els; },
        showScreen: showScreen,
        renderBackground: renderBackground,
        renderMirror: renderMirror,
        renderGuide: renderGuide,
        renderNpc: renderNpc,
        setNpcDialogue: setNpcDialogue,
        setMirrorFeedback: setMirrorFeedback,
        setPlayerLastReply: setPlayerLastReply,
        updateMemoryChips: updateMemoryChips,
        updateEnergy: updateEnergy,
        triggerSpikeWarning: triggerSpikeWarning,
        triggerMagicSuccess: triggerMagicSuccess,
        renderStageSelect: renderStageSelect,
        renderCompleteScreen: renderCompleteScreen,
        updateVoiceUI: updateVoiceUI,
        setVoiceListening: setVoiceListening,
        showVoiceNotice: showVoiceNotice,
        openModal: openModal,
        closeModal: closeModal,
        openHintModal: openHintModal,
        resetHintSelections: resetHintSelections,
        buildHintSentence: buildHintSentence,
        startTypewriter: startTypewriter,
        stopTypewriter: stopTypewriter,
        isTyping: isTyping,
        initDebugPanel: initDebugPanel,
        updateDebugPanel: updateDebugPanel,
        initVirtualKeyboardHandler: initVirtualKeyboardHandler
    };
})(window);
