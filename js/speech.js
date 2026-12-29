/**
 * ============================================================
 * 魔鏡魔鏡話語變身術 — 語音輸入與麥克風偵測模組 (speech.js)
 * ============================================================
 * 使用瀏覽器原生 Web Speech API (zh-TW)，不保存任何錄音檔案。
 *
 * 【主要功能】
 * 1. 初始化時自動偵測瀏覽器支援度與是否有可用麥克風（不自動跳出權限視窗）。
 * 2. 針對「無麥克風」「瀏覽器不支援」「權限被拒」「無法取得裝置清單」分別提供正確說明。
 * 3. 學生點擊語音按鈕時才啟動辨識；第一次使用時顯示隱私提醒。
 * 4. 處理 not-allowed、no-speech、audio-capture、network、aborted、timeout 等所有錯誤。
 * 5. 切換場景或關卡時自動停止語音辨識。
 * ============================================================
 */

(function (global) {
    'use strict';

    var MagicMirror = global.MagicMirror || (global.MagicMirror = {});

    var recognition = null;
    var isListening = false;
    var timeoutTimer = null;
    var hasConfirmedPrivacy = false;
    var currentStatus = 'checking'; // ready | disabled | unsupported | no_microphone | permission_denied | cannot_enumerate
    var statusMessage = '';

    var handlers = {
        onStatusChange: function () {},
        onListeningChange: function () {},
        onResult: function () {},
        onNotice: function () {}
    };

    /**
     * 取得瀏覽器原生 SpeechRecognition 建構函式
     */
    function getSpeechRecognitionCtor() {
        return global.SpeechRecognition || global.webkitSpeechRecognition || null;
    }

    /**
     * 清除語音逾時計時器
     */
    function clearTimeoutTimer() {
        if (timeoutTimer) {
            clearTimeout(timeoutTimer);
            timeoutTimer = null;
        }
    }

    /**
     * 初始化語音狀態偵測（載入網頁時不會主動請求麥克風權限）
     */
    function init(callbacks) {
        if (callbacks) {
            handlers.onStatusChange = callbacks.onStatusChange || handlers.onStatusChange;
            handlers.onListeningChange = callbacks.onListeningChange || handlers.onListeningChange;
            handlers.onResult = callbacks.onResult || handlers.onResult;
            handlers.onNotice = callbacks.onNotice || handlers.onNotice;
        }

        var CONFIG = MagicMirror.CONFIG;

        // 1. 檢查 config.js 是否關閉語音功能
        if (!CONFIG.ENABLE_VOICE) {
            setStatus('disabled', '', false);
            return Promise.resolve(getState());
        }

        // 2. 檢查瀏覽器是否支援 Web Speech API
        var SpeechCtor = getSpeechRecognitionCtor();
        if (!SpeechCtor) {
            setStatus(
                'unsupported',
                '目前使用的瀏覽器不支援語音輸入，請改用打字或點選魔鏡提示喔！',
                false
            );
            return Promise.resolve(getState());
        }

        // 3. 檢查 navigator.mediaDevices 與 enumerateDevices 是否可用
        if (!navigator.mediaDevices || typeof navigator.mediaDevices.enumerateDevices !== 'function') {
            setStatus(
                'cannot_enumerate',
                '目前瀏覽環境無法取得麥克風裝置清單，請改用打字或點選提示填空喔！',
                false
            );
            return Promise.resolve(getState());
        }

        // 4. 查詢裝置清單，確認是否有 audioinput（不觸發權限請求）
        return navigator.mediaDevices.enumerateDevices().then(function (devices) {
            var hasAudioInput = false;
            for (var i = 0; i < devices.length; i++) {
                if (devices[i] && devices[i].kind === 'audioinput') {
                    hasAudioInput = true;
                    break;
                }
            }

            if (!hasAudioInput) {
                setStatus(
                    'no_microphone',
                    '目前裝置沒有可用的麥克風，請改用打字或點選提示填空。',
                    false
                );
                return getState();
            }

            // 5. 若瀏覽器支援 Permissions API，檢查目前麥克風權限狀態
            if (navigator.permissions && typeof navigator.permissions.query === 'function') {
                return navigator.permissions.query({ name: 'microphone' }).then(function (perm) {
                    if (perm && perm.state === 'denied') {
                        setStatus(
                            'permission_denied',
                            '麥克風權限目前被關閉了，請在瀏覽器網址列允許權限，或改用打字與魔鏡提示繼續遊戲喔！',
                            true
                        );
                    } else {
                        setStatus('ready', '', true);
                    }
                    return getState();
                }).catch(function () {
                    // 部分瀏覽器不支援 query('microphone')，仍視為可用
                    setStatus('ready', '', true);
                    return getState();
                });
            }

            setStatus('ready', '', true);
            return getState();
        }).catch(function () {
            setStatus(
                'cannot_enumerate',
                '無法取得麥克風裝置清單，請先改用打字或點選提示填空喔！',
                false
            );
            return getState();
        });
    }

    /**
     * 更新內部狀態並通知 UI
     */
    function setStatus(status, message, showButton) {
        currentStatus = status;
        statusMessage = message || '';
        handlers.onStatusChange({
            status: currentStatus,
            message: statusMessage,
            showButton: !!showButton
        });
    }

    /**
     * 取得目前語音狀態資訊
     */
    function getState() {
        return {
            status: currentStatus,
            message: statusMessage,
            isListening: isListening,
            hasConfirmedPrivacy: hasConfirmedPrivacy
        };
    }

    /**
     * 標記使用者已閱讀過語音隱私小提醒
     */
    function confirmPrivacy() {
        hasConfirmedPrivacy = true;
    }

    /**
     * 開始進行語音辨識
     */
    function start() {
        var CONFIG = MagicMirror.CONFIG;

        if (!CONFIG.ENABLE_VOICE) {
            return;
        }

        if (isListening) {
            stop();
            return;
        }

        var SpeechCtor = getSpeechRecognitionCtor();
        if (!SpeechCtor) {
            setStatus(
                'unsupported',
                '目前使用的瀏覽器不支援語音輸入，請改用打字或點選魔鏡提示喔！',
                false
            );
            return;
        }

        try {
            recognition = new SpeechCtor();
            recognition.lang = CONFIG.SPEECH_LANG || 'zh-TW';
            recognition.interimResults = false;
            recognition.continuous = false;
            recognition.maxAlternatives = 1;

            var receivedResult = false;
            var endedByError = false;

            recognition.onstart = function () {
                isListening = true;
                handlers.onListeningChange(true);
                handlers.onNotice('正在聽你說話……說完會自動填入文字框喔！', 'listening');

                // 設定辨識逾時保護，避免長時間卡在錄音狀態
                clearTimeoutTimer();
                timeoutTimer = setTimeout(function () {
                    if (isListening) {
                        endedByError = true;
                        stop();
                        handlers.onNotice('等待說話的時間到了，可以再按一次語音輸入，或改用打字喔！', 'warning');
                    }
                }, CONFIG.SPEECH_TIMEOUT_MS || 12000);
            };

            recognition.onresult = function (event) {
                receivedResult = true;
                clearTimeoutTimer();

                var transcript = '';
                if (event.results && event.results.length > 0) {
                    for (var i = 0; i < event.results.length; i++) {
                        if (event.results[i][0] && event.results[i][0].transcript) {
                            transcript += event.results[i][0].transcript;
                        }
                    }
                }

                transcript = transcript.trim();
                if (transcript) {
                    handlers.onResult(transcript);
                    handlers.onNotice('看一下文字對不對，再按送出喔！', 'success');
                } else {
                    handlers.onNotice('剛剛沒有辨識到文字，可以再說一次或改用打字喔！', 'warning');
                }
            };

            recognition.onerror = function (event) {
                endedByError = true;
                clearTimeoutTimer();
                isListening = false;
                handlers.onListeningChange(false);

                var errCode = event && event.error ? event.error : 'unknown';
                switch (errCode) {
                    case 'not-allowed':
                    case 'service-not-allowed':
                        setStatus(
                            'permission_denied',
                            '麥克風權限目前未開啟，請點選網址列旁的圖示允許麥克風，或改用打字與魔鏡提示繼續玩喔！',
                            true
                        );
                        handlers.onNotice('麥克風權限被拒絕了，別擔心，直接用打字或魔鏡提示也可以完整破關喔！', 'warning');
                        break;
                    case 'no-speech':
                        handlers.onNotice('剛剛沒有聽到聲音喔！可以靠近麥克風再試一次，或改用打字。', 'warning');
                        break;
                    case 'audio-capture':
                        setStatus(
                            'no_microphone',
                            '目前裝置沒有可用的麥克風，請改用打字或點選提示填空。',
                            false
                        );
                        handlers.onNotice('找不到可用的麥克風裝置，請改用打字或點選魔鏡提示喔！', 'warning');
                        break;
                    case 'network':
                        handlers.onNotice('語音辨識需要網路連線，目前網路不太穩，請先改用打字或魔鏡提示喔！', 'warning');
                        break;
                    case 'aborted':
                        handlers.onNotice('已停止語音輸入，你可以修改文字或再試一次。', 'info');
                        break;
                    default:
                        handlers.onNotice('語音輸入暫時無法使用，請改用打字或魔鏡提示繼續挑戰喔！', 'warning');
                        break;
                }
            };

            recognition.onend = function () {
                clearTimeoutTimer();
                var wasListening = isListening;
                isListening = false;
                handlers.onListeningChange(false);

                if (wasListening && !receivedResult && !endedByError) {
                    handlers.onNotice('語音輸入已結束，你可以繼續打字或再按一次麥克風。', 'info');
                }
            };

            recognition.start();
        } catch (err) {
            clearTimeoutTimer();
            isListening = false;
            handlers.onListeningChange(false);
            handlers.onNotice('無法啟動語音輸入，請改用打字或點選魔鏡提示喔！', 'warning');
        }
    }

    /**
     * 停止語音辨識（切換場景／關卡或手動停止時呼叫）
     */
    function stop() {
        clearTimeoutTimer();
        if (recognition && isListening) {
            try {
                recognition.stop();
            } catch (e) {
                try {
                    recognition.abort();
                } catch (e2) {
                    // 忽略已停止的例外
                }
            }
        }
        isListening = false;
        handlers.onListeningChange(false);
    }

    MagicMirror.Speech = {
        init: init,
        start: start,
        stop: stop,
        confirmPrivacy: confirmPrivacy,
        getState: getState
    };
})(window);
