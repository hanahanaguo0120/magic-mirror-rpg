/**
 * ============================================================
 * 魔鏡魔鏡話語變身術 — 遊戲主流程與狀態管理 (main.js)
 * ============================================================
 * 本檔案負責串接所有模組：
 * - 五大畫面切換（首頁 → 故事引導 → 關卡選擇 → RPG 對話 → 通關成果）
 * - 每關獨立的跨回合對話記憶 (gameState)
 * - 魔鏡能量計算、防重複計分與通關解鎖
 * - 操作防呆（1 秒送出鎖定、中文輸入法 IME 選字防誤送、180 字上限）
 * - 魔鏡提示鷹架、語音輸入與教師除錯面板
 * ============================================================
 */

(function (global) {
    'use strict';

    var MagicMirror = global.MagicMirror || (global.MagicMirror = {});

    // ================================================================
    // 一、記憶體遊戲進度與關卡狀態（不建立外部資料庫）
    // ================================================================
    var progress = {
        unlockedStage: 1,       // 初始只開放第一關
        completedStages: [],    // 已完成的關卡 ID
        fullBadgeStages: [],    // 達成「完整我訊息」的關卡 ID
        rewardedStages: [],     // 已領取過通關能量的關卡 ID（防止重複領取）
        newlyUnlockedId: null   // 用於關卡選擇畫面播放解鎖動畫
    };

    // 單關核心對話狀態（換關時重置對話記憶，保留能量與已完成關卡）
    var gameState = createInitialStageState(1, MagicMirror.CONFIG.INITIAL_ENERGY);

    var introStepIndex = 0;
    var lastEvalResult = null;
    var isImeComposing = false;
    var submitLockTimer = null;

    function createInitialStageState(stageId, energyValue) {
        return {
            currentStage: stageId,
            energy: energyValue,
            attemptCount: 0,
            consecutiveFailures: 0,
            hasEmotion: false,
            hasEvent: false,
            hasNeed: false,
            detectedEmotion: '',
            detectedEvent: '',
            detectedNeed: '',
            needOnlyPenalized: false, // 同一關「只有需求」最多扣一次能量
            conversationHistory: [],
            isCompleted: false,
            isProcessing: false
        };
    }

    function getStageById(stageId) {
        var stages = MagicMirror.STAGES || [];
        for (var i = 0; i < stages.length; i++) {
            if (stages[i].id === stageId) return stages[i];
        }
        return stages[0];
    }

    // ================================================================
    // 二、畫面切換與流程控制
    // ================================================================
    function goToScreen(screenName) {
        // 切換場景時一律停止語音辨識
        MagicMirror.Speech.stop();
        MagicMirror.UI.showScreen(screenName);
    }

    /**
     * 進入故事引導畫面
     */
    function startIntro() {
        introStepIndex = 0;
        goToScreen('intro');
        renderIntroStep();
    }

    function renderIntroStep() {
        var UI = MagicMirror.UI;
        var els = UI.getElements();
        var script = MagicMirror.INTRO_SCRIPT;
        var line = script[introStepIndex];

        if (!line) {
            openStageSelect();
            return;
        }

        UI.renderGuide(els.introMirror, line.mirrorMood);
        if (els.introSpeaker) els.introSpeaker.textContent = line.speaker;

        // 更新進度圓點
        if (els.introProgress) {
            els.introProgress.innerHTML = '';
            for (var i = 0; i < script.length; i++) {
                var dot = document.createElement('span');
                dot.className = 'step-dot' +
                    (i < introStepIndex ? ' is-done' : '') +
                    (i === introStepIndex ? ' is-current' : '');
                els.introProgress.appendChild(dot);
            }
        }

        if (els.introNextBtn) {
            els.introNextBtn.textContent = (introStepIndex === script.length - 1)
                ? '開始挑戰！ ▶'
                : '點擊繼續 ▼';
        }

        UI.startTypewriter(els.introText, line.text);
    }

    function advanceIntro() {
        var UI = MagicMirror.UI;
        // 若仍在逐字顯示中，再次點擊立即顯示完整句子
        if (UI.isTyping()) {
            UI.stopTypewriter(true);
            return;
        }
        UI.SoundFX.click();
        introStepIndex++;
        if (introStepIndex >= MagicMirror.INTRO_SCRIPT.length) {
            openStageSelect();
        } else {
            renderIntroStep();
        }
    }

    /**
     * 進入關卡選擇畫面
     */
    function openStageSelect() {
        var UI = MagicMirror.UI;
        goToScreen('stages');
        UI.updateEnergy(gameState.energy, 0);
        UI.renderStageSelect(
            MagicMirror.STAGES,
            progress,
            progress.newlyUnlockedId,
            function (stageId) {
                startStage(stageId);
            }
        );
        if (progress.newlyUnlockedId) {
            UI.SoundFX.unlock();
            progress.newlyUnlockedId = null;
        }
    }

    /**
     * 進入指定關卡並重置本關對話記憶
     */
    function startStage(stageId) {
        var UI = MagicMirror.UI;
        var els = UI.getElements();
        var stage = getStageById(stageId);

        if (submitLockTimer) {
            clearTimeout(submitLockTimer);
            submitLockTimer = null;
        }

        // 換關清除本關對話記憶，保留目前魔鏡能量與已完成關卡
        gameState = createInitialStageState(stage.id, gameState.energy);
        lastEvalResult = null;

        goToScreen('game');

        // 更新上方狀態列
        if (els.hudStageIndex) {
            els.hudStageIndex.textContent = stage.id + '/' + MagicMirror.STAGES.length;
        }
        if (els.hudStageTitle) {
            els.hudStageTitle.textContent = stage.title;
        }
        UI.updateEnergy(gameState.energy, 0);

        // 渲染場景背景、角色立繪與初始台詞
        UI.renderBackground(els.gameBg, stage.sceneKey);
        UI.renderNpc(stage.npc.id, stage.npc.initialMood);
        if (els.npcNameTag) els.npcNameTag.textContent = stage.npc.name;
        if (els.npcRoleTag) els.npcRoleTag.textContent = stage.npc.roleTag;
        if (els.stageNarration) els.stageNarration.textContent = stage.narration;

        UI.setNpcDialogue(stage.initialLine, false);
        UI.setPlayerLastReply('');
        UI.updateMemoryChips(gameState);
        UI.setMirrorFeedback(
            'default',
            '試著說出你的心情、發生的事情，還有你希望' + stage.npc.name + '怎麼做喔！',
            ''
        );

        // 重置玩家輸入區並恢復可操作狀態
        if (els.playerInput) {
            els.playerInput.value = '';
            els.playerInput.disabled = false;
            updateCharCounter();
        }
        if (els.btnSubmit) els.btnSubmit.disabled = false;
        if (els.btnHint) els.btnHint.disabled = false;
        if (els.btnVoice) els.btnVoice.disabled = false;
        if (els.nextStageBar) els.nextStageBar.hidden = true;

        // 恢復語音狀態顯示（若有無法使用麥克風之提醒則維持顯示）
        var speechState = MagicMirror.Speech.getState();
        if (speechState.message && speechState.status !== 'ready') {
            UI.showVoiceNotice(speechState.message, 'info');
        } else {
            UI.showVoiceNotice('', 'info');
        }

        UI.updateDebugPanel(gameState, lastEvalResult);
    }

    /**
     * 進入通關成果畫面
     */
    function openCompleteScreen() {
        var UI = MagicMirror.UI;
        goToScreen('complete');
        UI.SoundFX.success();
        UI.renderCompleteScreen(MagicMirror.STAGES, progress, gameState.energy);
    }

    /**
     * 重設整場遊戲並回到第一關
     */
    function resetEntireGame() {
        progress = {
            unlockedStage: 1,
            completedStages: [],
            fullBadgeStages: [],
            rewardedStages: [],
            newlyUnlockedId: null
        };
        gameState = createInitialStageState(1, MagicMirror.CONFIG.INITIAL_ENERGY);
        lastEvalResult = null;
        openStageSelect();
    }

    // ================================================================
    // 三、玩家送出回答與核心判定處理
    // ================================================================
    function updateCharCounter() {
        var els = MagicMirror.UI.getElements();
        if (!els.playerInput || !els.charCount) return;
        var max = MagicMirror.CONFIG.MAX_INPUT_LENGTH || 180;
        if (els.playerInput.value.length > max) {
            els.playerInput.value = els.playerInput.value.slice(0, max);
        }
        els.charCount.textContent = els.playerInput.value.length + ' / ' + max;
    }

    function applyEnergyDelta(delta) {
        if (!delta) return 0;
        var CONFIG = MagicMirror.CONFIG;
        var prev = gameState.energy;
        var next = Math.max(CONFIG.MIN_ENERGY, Math.min(CONFIG.MAX_ENERGY, prev + delta));
        gameState.energy = next;
        MagicMirror.UI.updateEnergy(gameState.energy, delta);
        return next - prev;
    }

    function handlePlayerSubmit() {
        var UI = MagicMirror.UI;
        var els = UI.getElements();
        var CONFIG = MagicMirror.CONFIG;
        var Engine = MagicMirror.DialogueEngine;
        var T = Engine.RESULT_TYPES;

        // 防呆：正在鎖定中或本關已通關時不重複判定
        if (gameState.isProcessing || gameState.isCompleted) {
            return;
        }

        // 若正在錄音，先停止語音辨識
        MagicMirror.Speech.stop();

        var rawText = els.playerInput ? els.playerInput.value : '';
        if (rawText.length > CONFIG.MAX_INPUT_LENGTH) {
            rawText = rawText.slice(0, CONFIG.MAX_INPUT_LENGTH);
        }

        // 鎖定送出按鈕 1 秒（防連點重複計分）
        gameState.isProcessing = true;
        if (els.btnSubmit) els.btnSubmit.disabled = true;

        var stage = getStageById(gameState.currentStage);
        var result = Engine.evaluate(rawText, stage, gameState);
        lastEvalResult = result;

        // ---------- 類型 H：無效輸入（不扣分、不計入失敗次數、不改變關卡狀態） ----------
        if (result.resultType === T.TYPE_H) {
            UI.SoundFX.click();
            UI.setMirrorFeedback('thinking', result.mirrorFeedback, 'warning');
            UI.updateDebugPanel(gameState, lastEvalResult);
            scheduleUnlockSubmit();
            return;
        }

        // 有效嘗試：記錄次數與對話歷程
        gameState.attemptCount++;
        gameState.conversationHistory.push({
            turn: gameState.attemptCount,
            input: rawText,
            resultType: result.resultType
        });

        // 安全顯示學生原始輸入（純 textContent）
        UI.setPlayerLastReply(rawText);

        // 送出有效回答後自動清空輸入框（上方「你剛剛說」氣泡仍保留原句供參考，方便直接打下一句）
        if (els.playerInput) {
            els.playerInput.value = '';
            updateCharCounter();
        }

        // ---------- 類型 E：指責與攻擊（尖刺警告、禁止直接通關） ----------
        if (result.resultType === T.TYPE_E) {
            gameState.consecutiveFailures++;
            UI.triggerSpikeWarning();
            UI.renderNpc(stage.npc.id, result.npcMood);
            UI.setNpcDialogue(result.npcLine, false);
            UI.setMirrorFeedback(result.mirrorMood, result.mirrorFeedback, 'warning');
            UI.updateDebugPanel(gameState, lastEvalResult);

            checkAutoHintTrigger(stage);
            scheduleUnlockSubmit();
            return;
        }

        // ---------- 明顯情境不符（溫和導回本關，不扣分） ----------
        if (result.resultType === T.TYPE_MISMATCH) {
            gameState.consecutiveFailures++;
            UI.SoundFX.click();
            UI.renderNpc(stage.npc.id, result.npcMood);
            UI.setNpcDialogue(result.npcLine, false);
            UI.setMirrorFeedback(result.mirrorMood, result.mirrorFeedback, 'warning');
            UI.updateDebugPanel(gameState, lastEvalResult);

            checkAutoHintTrigger(stage);
            scheduleUnlockSubmit();
            return;
        }

        // 更新本關跨回合對話記憶
        gameState.hasEmotion = result.combinedHasEmotion;
        gameState.hasEvent = result.combinedHasEvent;
        gameState.hasNeed = result.combinedHasNeed;
        gameState.detectedEmotion = result.detectedEmotion;
        gameState.detectedEvent = result.detectedEvent;
        gameState.detectedNeed = result.detectedNeed;
        UI.updateMemoryChips(gameState);

        // ---------- 類型 A 或 B：通關！ ----------
        if (result.isPass) {
            gameState.isCompleted = true;
            gameState.consecutiveFailures = 0;

            UI.renderNpc(stage.npc.id, result.npcMood);
            UI.setNpcDialogue(result.npcLine, false);
            UI.setMirrorFeedback(result.mirrorMood, result.mirrorFeedback, 'success');
            UI.triggerMagicSuccess();

            // 記錄已完成關卡與徽章；同一關不可重複領取通關能量
            var alreadyRewarded = progress.rewardedStages.indexOf(stage.id) !== -1;
            if (!alreadyRewarded) {
                progress.rewardedStages.push(stage.id);
                applyEnergyDelta(CONFIG.SUCCESS_ENERGY);
            }
            if (progress.completedStages.indexOf(stage.id) === -1) {
                progress.completedStages.push(stage.id);
            }
            if (result.isFullIMessage && progress.fullBadgeStages.indexOf(stage.id) === -1) {
                progress.fullBadgeStages.push(stage.id);
            }

            // 解鎖下一關
            var totalStages = MagicMirror.STAGES.length;
            if (stage.id < totalStages && progress.unlockedStage <= stage.id) {
                progress.unlockedStage = stage.id + 1;
                progress.newlyUnlockedId = stage.id + 1;
            }

            // 過關後停用送出、語音與輸入框，顯示「前往下一關／查看成果」按鈕
            if (els.playerInput) els.playerInput.disabled = true;
            if (els.btnSubmit) els.btnSubmit.disabled = true;
            if (els.btnHint) els.btnHint.disabled = true;
            if (els.btnVoice) els.btnVoice.disabled = true;

            if (els.nextStageBadgeText) {
                els.nextStageBadgeText.textContent = result.isFullIMessage
                    ? '話語變身成功！獲得「' + stage.badgeName + '（完整我訊息）」！'
                    : '話語變身成功！獲得「' + stage.badgeName + '」！';
            }
            if (els.btnNextStage) {
                els.btnNextStage.textContent = stage.id < totalStages
                    ? '前往第 ' + (stage.id + 1) + ' 關 ▶'
                    : '查看通關成果 🏆';
            }
            if (els.nextStageBar) {
                els.nextStageBar.hidden = false;
            }

            gameState.isProcessing = false;
            UI.updateDebugPanel(gameState, lastEvalResult);
            return;
        }

        // ---------- 類型 C / D / F / G：尚未通關，繼續跨回合引導 ----------
        gameState.consecutiveFailures++;

        // 類型 D（只有需求）：微扣 5 點能量，同一關最多扣一次
        if (result.resultType === T.TYPE_D && !gameState.needOnlyPenalized) {
            gameState.needOnlyPenalized = true;
            applyEnergyDelta(-CONFIG.NEED_ONLY_PENALTY);
        }

        UI.SoundFX.click();
        UI.renderNpc(stage.npc.id, result.npcMood);
        UI.setNpcDialogue(result.npcLine, false);
        UI.setMirrorFeedback(result.mirrorMood, result.mirrorFeedback, '');

        UI.updateDebugPanel(gameState, lastEvalResult);
        checkAutoHintTrigger(stage);
        scheduleUnlockSubmit();
    }

    /**
     * 1 秒後解鎖送出按鈕（若尚未過關）
     */
    function scheduleUnlockSubmit() {
        var els = MagicMirror.UI.getElements();
        if (submitLockTimer) clearTimeout(submitLockTimer);
        submitLockTimer = setTimeout(function () {
            gameState.isProcessing = false;
            if (!gameState.isCompleted && els.btnSubmit) {
                els.btnSubmit.disabled = false;
            }
        }, MagicMirror.CONFIG.SUBMIT_LOCK_MS || 1000);
    }

    /**
     * 連續兩次有效回答仍未通關時，自動開啟魔鏡提示
     */
    function checkAutoHintTrigger(stage) {
        var threshold = MagicMirror.CONFIG.AUTO_HINT_AFTER || 2;
        if (gameState.consecutiveFailures > 0 && gameState.consecutiveFailures % threshold === 0) {
            setTimeout(function () {
                if (!gameState.isCompleted) {
                    MagicMirror.UI.openHintModal(stage, gameState);
                }
            }, 650);
        }
    }

    // ================================================================
    // 四、綁定所有按鈕、鍵盤、彈窗與語音事件
    // ================================================================
    function bindEvents() {
        var UI = MagicMirror.UI;
        var els = UI.getElements();

        // ----- 首頁按鈕 -----
        var btnStart = document.getElementById('btn-start-adventure');
        if (btnStart) {
            btnStart.addEventListener('click', function () {
                UI.SoundFX.click();
                startIntro();
            });
        }

        var btnHelp = document.getElementById('btn-open-help');
        if (btnHelp) {
            btnHelp.addEventListener('click', function () {
                UI.SoundFX.click();
                UI.openModal(els.modalHelp);
            });
        }

        // ----- 故事引導 -----
        var introBox = document.getElementById('intro-dialogue-box');
        if (introBox) {
            introBox.addEventListener('click', function (e) {
                // 避免點擊內部按鈕時重複觸發兩次
                if (e.target && e.target.closest('#btn-intro-next')) return;
                advanceIntro();
            });
            introBox.addEventListener('keydown', function (e) {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    advanceIntro();
                }
            });
        }
        if (els.introNextBtn) {
            els.introNextBtn.addEventListener('click', function (e) {
                e.stopPropagation();
                advanceIntro();
            });
        }
        var btnIntroSkip = document.getElementById('btn-intro-skip');
        if (btnIntroSkip) {
            btnIntroSkip.addEventListener('click', function () {
                UI.SoundFX.click();
                openStageSelect();
            });
        }

        // ----- 關卡選擇 -----
        var btnStagesHome = document.getElementById('btn-stages-home');
        if (btnStagesHome) {
            btnStagesHome.addEventListener('click', function () {
                UI.SoundFX.click();
                goToScreen('home');
            });
        }
        if (els.btnViewComplete) {
            els.btnViewComplete.addEventListener('click', function () {
                UI.SoundFX.click();
                openCompleteScreen();
            });
        }

        // ----- RPG 遊戲畫面頂部與對話框 -----
        var btnBackStages = document.getElementById('btn-back-stages');
        if (btnBackStages) {
            btnBackStages.addEventListener('click', function () {
                UI.SoundFX.click();
                openStageSelect();
            });
        }

        if (els.btnSoundToggle) {
            els.btnSoundToggle.addEventListener('click', function () {
                var nextState = !UI.SoundFX.isEnabled();
                UI.SoundFX.setEnabled(nextState);
                els.btnSoundToggle.textContent = nextState ? '🔊' : '🔇';
                els.btnSoundToggle.setAttribute('aria-pressed', nextState ? 'true' : 'false');
                if (nextState) UI.SoundFX.click();
            });
        }

        if (els.npcDialogueBubble) {
            els.npcDialogueBubble.addEventListener('click', function () {
                if (UI.isTyping()) {
                    UI.stopTypewriter(true);
                }
            });
        }

        // ----- 玩家輸入框（含中文輸入法選字防呆 + Enter送出 / Shift+Enter換行） -----
        if (els.playerInput) {
            els.playerInput.addEventListener('compositionstart', function () {
                isImeComposing = true;
            });
            els.playerInput.addEventListener('compositionend', function () {
                isImeComposing = false;
            });
            els.playerInput.addEventListener('input', updateCharCounter);
            els.playerInput.addEventListener('keydown', function (e) {
                if (e.key === 'Enter' && !e.shiftKey) {
                    // 避免中文輸入法（注音／倉頡等）選字按 Enter 誤送出
                    if (isImeComposing || e.isComposing || e.keyCode === 229) {
                        return;
                    }
                    e.preventDefault();
                    handlePlayerSubmit();
                }
            });
        }

        if (els.btnSubmit) {
            els.btnSubmit.addEventListener('click', handlePlayerSubmit);
        }

        // ----- 魔鏡提示按鈕與視窗 -----
        if (els.btnHint) {
            els.btnHint.addEventListener('click', function () {
                if (gameState.isCompleted) return;
                MagicMirror.Speech.stop();
                // 玩家主動使用提示思考時，讓對手微微緩和並進入傾聽／思考表情
                var stage = getStageById(gameState.currentStage);
                UI.renderNpc(stage.npc.id, 'calm');
                UI.openHintModal(stage, gameState);
            });
        }

        var btnHintApply = document.getElementById('btn-hint-apply');
        if (btnHintApply) {
            btnHintApply.addEventListener('click', function () {
                UI.SoundFX.click();
                var composed = UI.buildHintSentence();
                if (els.playerInput) {
                    els.playerInput.value = composed;
                    updateCharCounter();
                    els.playerInput.focus();
                }
                UI.closeModal(els.modalHint);
                UI.setMirrorFeedback('default', '已經幫你把句子帶入輸入框了！你可以再自由修改，確認後再按送出喔！', '');
            });
        }

        var btnHintTemplate = document.getElementById('btn-hint-template');
        if (btnHintTemplate) {
            btnHintTemplate.addEventListener('click', function () {
                UI.SoundFX.click();
                if (els.playerInput) {
                    els.playerInput.value = '我覺得＿＿，因為＿＿，我希望＿＿。';
                    updateCharCounter();
                    els.playerInput.focus();
                }
                UI.closeModal(els.modalHint);
                UI.setMirrorFeedback('default', '已套用空白句型！記得把「＿＿」換成你想說的話喔！', '');
            });
        }

        var btnHintReset = document.getElementById('btn-hint-reset');
        if (btnHintReset) {
            btnHintReset.addEventListener('click', function () {
                UI.SoundFX.click();
                UI.resetHintSelections(getStageById(gameState.currentStage));
            });
        }

        var closeHintKeepDraft = function () {
            UI.SoundFX.click();
            UI.closeModal(els.modalHint);
            // 保留原始草稿，不清除輸入框
            if (els.playerInput && !els.playerInput.disabled) {
                els.playerInput.focus();
            }
        };

        var btnHintSelf = document.getElementById('btn-hint-self');
        var btnHintClose = document.getElementById('btn-hint-close');
        if (btnHintSelf) btnHintSelf.addEventListener('click', closeHintKeepDraft);
        if (btnHintClose) btnHintClose.addEventListener('click', closeHintKeepDraft);

        // ----- 語音輸入按鈕與首次隱私提醒 -----
        if (els.btnVoice) {
            els.btnVoice.addEventListener('click', function () {
                if (gameState.isCompleted) return;
                var speechState = MagicMirror.Speech.getState();

                if (speechState.isListening) {
                    MagicMirror.Speech.stop();
                    return;
                }

                // 第一次啟動語音時先顯示簡短兒童隱私提醒
                if (!speechState.hasConfirmedPrivacy) {
                    UI.SoundFX.click();
                    UI.openModal(els.modalVoicePrivacy);
                } else {
                    MagicMirror.Speech.start();
                }
            });
        }

        var btnVoicePrivacyConfirm = document.getElementById('btn-voice-privacy-confirm');
        if (btnVoicePrivacyConfirm) {
            btnVoicePrivacyConfirm.addEventListener('click', function () {
                UI.SoundFX.click();
                MagicMirror.Speech.confirmPrivacy();
                UI.closeModal(els.modalVoicePrivacy);
                MagicMirror.Speech.start();
            });
        }

        var closeVoicePrivacy = function () {
            UI.SoundFX.click();
            UI.closeModal(els.modalVoicePrivacy);
        };
        var btnVoicePrivacyCancel = document.getElementById('btn-voice-privacy-cancel');
        var btnVoicePrivacyClose = document.getElementById('btn-voice-privacy-close');
        if (btnVoicePrivacyCancel) btnVoicePrivacyCancel.addEventListener('click', closeVoicePrivacy);
        if (btnVoicePrivacyClose) btnVoicePrivacyClose.addEventListener('click', closeVoicePrivacy);

        // ----- 通關後前往下一關／成果畫面 -----
        if (els.btnNextStage) {
            els.btnNextStage.addEventListener('click', function () {
                UI.SoundFX.click();
                var total = MagicMirror.STAGES.length;
                if (gameState.currentStage < total) {
                    startStage(gameState.currentStage + 1);
                } else {
                    openCompleteScreen();
                }
            });
        }

        // ----- 通關成果畫面按鈕 -----
        var btnPlayAgain = document.getElementById('btn-play-again');
        if (btnPlayAgain) {
            btnPlayAgain.addEventListener('click', function () {
                UI.SoundFX.click();
                UI.openModal(els.modalRestart);
            });
        }

        var btnCompleteStages = document.getElementById('btn-complete-stages');
        if (btnCompleteStages) {
            btnCompleteStages.addEventListener('click', function () {
                UI.SoundFX.click();
                openStageSelect();
            });
        }

        // 重新開始確認彈窗
        var btnRestartConfirm = document.getElementById('btn-restart-confirm');
        if (btnRestartConfirm) {
            btnRestartConfirm.addEventListener('click', function () {
                UI.SoundFX.click();
                UI.closeModal(els.modalRestart);
                resetEntireGame();
            });
        }

        var closeRestartModal = function () {
            UI.SoundFX.click();
            UI.closeModal(els.modalRestart);
        };
        var btnRestartCancel = document.getElementById('btn-restart-cancel');
        var btnRestartClose = document.getElementById('btn-restart-close');
        if (btnRestartCancel) btnRestartCancel.addEventListener('click', closeRestartModal);
        if (btnRestartClose) btnRestartClose.addEventListener('click', closeRestartModal);

        // ----- 通用關閉彈窗按鈕 (data-close-modal) -----
        var closeBtns = document.querySelectorAll('[data-close-modal]');
        for (var i = 0; i < closeBtns.length; i++) {
            closeBtns[i].addEventListener('click', function () {
                UI.SoundFX.click();
                var targetId = this.getAttribute('data-close-modal');
                UI.closeModal(document.getElementById(targetId));
            });
        }

        // 點擊彈窗背景遮罩可安全關閉（保留草稿）
        var backdrops = document.querySelectorAll('.modal-backdrop');
        for (var b = 0; b < backdrops.length; b++) {
            backdrops[b].addEventListener('click', function (e) {
                if (e.target === this) {
                    UI.closeModal(this);
                }
            });
        }
    }

    // ================================================================
    // 五、應用程式初始化
    // ================================================================
    function initApp() {
        var CONFIG = MagicMirror.CONFIG;
        var UI = MagicMirror.UI;

        UI.cacheElements();
        var els = UI.getElements();

        // 套用 config.js 的動畫與音效開關
        if (!CONFIG.ENABLE_ANIMATION) {
            document.body.classList.add('no-animations');
        }
        UI.SoundFX.setEnabled(CONFIG.ENABLE_SOUND);
        if (els.btnSoundToggle) {
            els.btnSoundToggle.textContent = CONFIG.ENABLE_SOUND ? '🔊' : '🔇';
            els.btnSoundToggle.setAttribute('aria-pressed', CONFIG.ENABLE_SOUND ? 'true' : 'false');
        }

        // 渲染首頁與引導頁的校園背景與小花老師引導立繪
        UI.renderBackground(els.homeBg, 'home');
        UI.renderGuide(els.homeMirror, 'happy');
        UI.renderBackground(els.introBg, 'home');

        // 初始化語音偵測（不主動要求權限）
        MagicMirror.Speech.init({
            onStatusChange: function (info) {
                UI.updateVoiceUI(info);
            },
            onListeningChange: function (listening) {
                UI.setVoiceListening(listening);
            },
            onResult: function (transcript) {
                if (!els.playerInput || els.playerInput.disabled) return;
                // 填入輸入框但不自動送出，讓學生可以自行檢查修改
                var current = els.playerInput.value.trim();
                var nextVal = current ? (current + '，' + transcript) : transcript;
                els.playerInput.value = nextVal.slice(0, CONFIG.MAX_INPUT_LENGTH || 180);
                updateCharCounter();
                els.playerInput.focus();
            },
            onNotice: function (msg, tone) {
                UI.showVoiceNotice(msg, tone);
            }
        });

        // 初始化手機虛擬鍵盤適配
        UI.initVirtualKeyboardHandler();

        // 初始化教師除錯面板（僅 DEBUG_MODE === true 時顯示）
        UI.initDebugPanel(MagicMirror.STAGES, {
            onJumpStage: function (stageId) {
                if (stageId > progress.unlockedStage) {
                    progress.unlockedStage = stageId;
                }
                startStage(stageId);
            },
            onResetStage: function () {
                startStage(gameState.currentStage);
            }
        });

        bindEvents();
        UI.showScreen('home');

        // 開放內部除錯／測試介面（不影響一般遊玩）
        MagicMirror.App = {
            getState: function () { return gameState; },
            getProgress: function () { return progress; },
            startStage: startStage,
            openStageSelect: openStageSelect,
            openCompleteScreen: openCompleteScreen,
            handlePlayerSubmit: handlePlayerSubmit
        };
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initApp);
    } else {
        initApp();
    }
})(window);
