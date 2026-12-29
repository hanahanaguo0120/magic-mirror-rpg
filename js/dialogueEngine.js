/**
 * ============================================================
 * 魔鏡魔鏡話語變身術 — 本地端對話判定引擎 (dialogueEngine.js)
 * ============================================================
 * 全部在瀏覽器本地端執行，不依賴任何 AI API 或外部伺服器。
 *
 * 【判定優先順序】
 * 1. 無效輸入 (TYPE_H)：空白、亂碼、純數字、尚未填完的底線模板。
 * 2. 指責與攻擊 (TYPE_E)：尖刺警告，禁止直接通關（會先排除「描述被罵／保護界線」句型）。
 * 2.5 情境不符 (TYPE_MISMATCH)：出現其他關卡專屬詞彙且未提及本關情境，溫和引導。
 * 3. 完整我訊息 (TYPE_A)：情緒 ＋ 事件 ＋ 具體需求（可跨回合累積）。
 * 4. 情緒＋需求 (TYPE_B)：情緒 ＋ 具體需求（允許過關，不強迫固定句型）。
 * 5. 只有情緒 (TYPE_C)：記錄情緒，NPC 追問希望。
 * 6. 只有需求 (TYPE_D)：記錄需求，NPC 追問心情。
 * 7. 只有事件 (TYPE_F)：記錄事件，引導說出心情與希望。
 * 8. 無法辨識 (TYPE_G)：溫和請學生再說一次，並提示可使用魔鏡提示。
 * ============================================================
 */

(function (global) {
    'use strict';

    var MagicMirror = global.MagicMirror || (global.MagicMirror = {});

    /**
     * 判定類型常數
     */
    var RESULT_TYPES = {
        TYPE_A: 'TYPE_A',                 // 完整我訊息（情緒 + 事件 + 需求）
        TYPE_B: 'TYPE_B',                 // 情緒 + 需求（可過關）
        TYPE_C: 'TYPE_C',                 // 只有情緒
        TYPE_D: 'TYPE_D',                 // 只有需求
        TYPE_E: 'TYPE_E',                 // 指責與攻擊（尖刺警告）
        TYPE_F: 'TYPE_F',                 // 只有事件描述
        TYPE_G: 'TYPE_G',                 // 無法辨識
        TYPE_MISMATCH: 'TYPE_MISMATCH',   // 明顯情境不符（溫和提醒）
        TYPE_H: 'TYPE_H'                  // 無效輸入（不扣分、不計入失敗次數）
    };

    /**
     * 判定類型中文名稱（用於教師除錯面板顯示）
     */
    var RESULT_LABELS = {
        TYPE_A: 'Type A：完整我訊息（通關）',
        TYPE_B: 'Type B：情緒＋需求（通關）',
        TYPE_C: 'Type C：只有情緒（追問需求）',
        TYPE_D: 'Type D：只有需求（追問情緒）',
        TYPE_E: 'Type E：指責與攻擊（尖刺警告）',
        TYPE_F: 'Type F：只有事件描述（引導情緒與需求）',
        TYPE_G: 'Type G：無法辨識（中性引導）',
        TYPE_MISMATCH: '情境不符（溫和導回本關）',
        TYPE_H: 'Type H：無效輸入（未填完或亂碼）'
    };

    /**
     * 工具：跳脫正規表達式特殊字元
     */
    function escapeRegex(str) {
        return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }

    /**
     * 工具：依字串長度由長到短排序（避免短詞先命中造成截斷）
     */
    function sortByLengthDesc(list) {
        return list.slice().sort(function (a, b) {
            return b.length - a.length;
        });
    }

    /**
     * 工具：陣列去重
     */
    function uniqueList(list) {
        var result = [];
        for (var i = 0; i < list.length; i++) {
            if (list[i] && result.indexOf(list[i]) === -1) {
                result.push(list[i]);
            }
        }
        return result;
    }

    /**
     * 1. 文字前處理（正規化）
     * 保留原始文字給畫面顯示，這裡回傳分析用的正規化字串與去標點字串。
     */
    function normalizeText(rawText) {
        var KW = MagicMirror.KEYWORDS;
        var text = typeof rawText === 'string' ? rawText : '';

        // 去除前後空白
        text = text.trim();

        // 全形英數與全形空白轉半形
        text = text.replace(/[\uFF01-\uFF5E]/g, function (ch) {
            return String.fromCharCode(ch.charCodeAt(0) - 0xFEE0);
        });
        text = text.replace(/\u3000/g, ' ');

        // 統一將中文句點、頓號、分號等整理，並移除語音辨識常產生的字間空白
        text = text.replace(/\s+/g, '');

        // 常見簡體字轉繁體字
        var s2t = KW.SIMPLIFIED_TO_TRADITIONAL || {};
        var converted = '';
        for (var i = 0; i < text.length; i++) {
            var c = text.charAt(i);
            converted += s2t[c] ? s2t[c] : c;
        }
        text = converted;

        // 修正語音辨識常見錯字與同音字
        var typoMap = KW.SPEECH_TYPO_MAP || [];
        for (var t = 0; t < typoMap.length; t++) {
            var wrong = typoMap[t][0];
            var right = typoMap[t][1];
            if (text.indexOf(wrong) !== -1) {
                text = text.split(wrong).join(right);
            }
        }

        // 建立移除標點符號的版本，方便關鍵字比對
        var cleanText = text.replace(/[，。！？、；：「」『』（）()\[\]【】,.!?;:~～…—\-'"`]/g, '');

        return {
            normalized: text,
            clean: cleanText
        };
    }

    /**
     * 2. 無效輸入判定 (Priority 1 - Type H)
     * 檢查是否為空白、未填完模板、純標點、純數字或隨機亂碼。
     */
    function checkInvalidInput(rawText, normalized, clean) {
        // 空白
        if (!rawText || !rawText.trim()) {
            return {
                isInvalid: true,
                reason: '空白輸入',
                message: '還沒寫下想說的話喔！試著輸入你想對他說的話吧。'
            };
        }

        // 含有未填完的底線或空格模板（如「我覺得＿＿，因為＿＿，我希望＿＿。」）
        if (/[＿_]{1,}|（\s*）|\(\s*\)|「\s*」|【\s*】/.test(rawText) || /_/.test(normalized)) {
            return {
                isInvalid: true,
                reason: '含有未填完的空白底線模板',
                message: '還有空格沒填好喔！試著把想說的話補完整吧。'
            };
        }

        // 只有「我覺得因為我希望」這類空白骨架
        if (/^(我覺得)?(因為)?(我希望)?$/.test(clean)) {
            return {
                isInvalid: true,
                reason: '僅有空白句型骨架',
                message: '還有空格沒填好喔！試著把想說的話補完整吧。'
            };
        }

        // 移除標點後沒有任何文字
        if (!clean || clean.length === 0) {
            return {
                isInvalid: true,
                reason: '只有標點或符號',
                message: '還有空格沒填好喔！試著把想說的話補完整吧。'
            };
        }

        // 純數字或純英數亂碼（沒有任何中文字）
        var chineseChars = clean.match(/[\u4e00-\u9fff]/g);
        if (!chineseChars || chineseChars.length === 0) {
            return {
                isInvalid: true,
                reason: '純數字或無中文亂碼',
                message: '還有空格沒填好喔！請用中文試著說出你想表達的話吧。'
            };
        }

        // 單一字元重複亂打（例如「啊啊啊啊」「哈哈哈」不含實際意義）
        if (chineseChars.length >= 3 && /^([\u4e00-\u9fff])\1+$/.test(clean)) {
            return {
                isInvalid: true,
                reason: '重複單一字元亂碼',
                message: '還有空格沒填好喔！試著把想說的話補完整吧。'
            };
        }

        return { isInvalid: false };
    }

    /**
     * 3. 保護界線／引述被罵事件抽取器
     * 避免把「因為你一直叫我笨蛋」「請不要再罵我白目」「不要再對我大吼」
     * 誤判成學生在罵人，同時將這些片段正確歸類為「事件描述」與「需求界線」。
     */
    function extractProtectiveFrames(normalizedText) {
        var KW = MagicMirror.KEYWORDS;
        var insults = sortByLengthDesc(KW.DIRECT_INSULTS || []);
        var insultGroup = insults.map(escapeRegex).join('|');

        var maskedText = normalizedText;
        var reportedEvents = [];
        var boundaryNeeds = [];

        if (!insultGroup) {
            return {
                maskedText: maskedText,
                reportedEvents: reportedEvents,
                boundaryNeeds: boundaryNeeds
            };
        }

        // (A) 保護界線需求句型：例如「請不要再叫我笨蛋」「我希望你不要再罵我白目」「我不喜歡你罵我白目」
        var boundaryRegex = new RegExp(
            '(?:希望你|希望你們|請|可不可以|能不能|我可以)?' +
            '(?:不要再|別再|請不要|不要|別|不喜歡你|討厭你|不想要你)' +
            '(?:這樣|一直|老是|總是)?' +
            '(?:叫我|罵我|說我|喊我|嫌我|對我叫|對我罵|對我說|對我喊)' +
            '(?:是|什麼|很|好)?(?:' + insultGroup + ')',
            'g'
        );

        maskedText = maskedText.replace(boundaryRegex, function (match) {
            boundaryNeeds.push(match);
            reportedEvents.push(match);
            return '【界線描述】';
        });

        // (B) 引述被罵事件句型：例如「你一直叫我笨蛋」「你剛剛罵我白目」「你說我不長眼」
        var reportRegex = new RegExp(
            '(?:你|你們|他|大家)?' +
            '(?:一直|總是|老是|剛剛|剛才|剛|又|還|都|常|常常|居然|竟然)?' +
            '(?:叫我|罵我|說我|喊我|嫌我|對我叫|對我罵|對我說|對我喊)' +
            '(?:是|什麼|走路|很|好)?(?:' + insultGroup + ')',
            'g'
        );

        maskedText = maskedText.replace(reportRegex, function (match) {
            reportedEvents.push(match);
            return '【被罵事件】';
        });

        // (C) 對自己說不要再被大吼/罵的界線句型（即使沒帶髒話，例如「我希望你不要再這樣叫我」）
        var genericBoundaryRegex = /(?:不要再|別再|請不要|不要|別)(?:這樣|一直)?(?:叫我|罵我|對我大吼|吼我|兇我)/g;
        var m;
        while ((m = genericBoundaryRegex.exec(maskedText)) !== null) {
            boundaryNeeds.push(m[0]);
        }

        return {
            maskedText: maskedText,
            reportedEvents: uniqueList(reportedEvents),
            boundaryNeeds: uniqueList(boundaryNeeds)
        };
    }

    /**
     * 4. 檢查指責與攻擊性語言 (Priority 2 - Type E)
     * 在已遮罩保護界線句型的文本上執行，確保不誤傷正當表達。
     */
    function detectBlame(maskedText) {
        var KW = MagicMirror.KEYWORDS;
        var cleanMasked = maskedText.replace(/[，。！？、；：「」『』（）()\[\]【】,.!?;:~～…—\-'"`]/g, '');
        var matched = [];

        // 檢查指責句型
        var phrases = sortByLengthDesc(KW.BLAME_PHRASES || []);
        for (var i = 0; i < phrases.length; i++) {
            if (cleanMasked.indexOf(phrases[i]) !== -1) {
                matched.push(phrases[i]);
            }
        }

        // 檢查直接罵人詞彙
        var insults = sortByLengthDesc(KW.DIRECT_INSULTS || []);
        for (var j = 0; j < insults.length; j++) {
            if (cleanMasked.indexOf(insults[j]) !== -1) {
                matched.push(insults[j]);
            }
        }

        return uniqueList(matched);
    }

    /**
     * 5. 檢查情緒詞 (Emotion)
     * 「我覺得」單獨出現不算情緒；區分「我覺得很煩」(情緒) 與「我覺得你很煩」(已在前面判定為指責)。
     */
    function detectEmotions(cleanText, maskedText) {
        var KW = MagicMirror.KEYWORDS;
        var emotions = sortByLengthDesc(KW.EMOTIONS || []);
        var matched = [];

        // 掃描情緒詞庫（為避免「不開心」同時命中「開心」等子詞，只保留精準詞彙）
        var working = cleanText;
        for (var i = 0; i < emotions.length; i++) {
            var word = emotions[i];
            if (working.indexOf(word) !== -1) {
                matched.push(word);
            }
        }

        // 檢查自我指向的「很煩／好煩／心煩」情緒（不含「你很煩」）
        var selfPatterns = KW.SELF_ANNOYED_PATTERNS || [];
        for (var p = 0; p < selfPatterns.length; p++) {
            var m = maskedText.match(selfPatterns[p]);
            if (m && !/你(?:有點|很|好|超|真|最)煩/.test(maskedText)) {
                matched.push(m[0]);
            }
        }

        return uniqueList(matched);
    }

    /**
     * 6. 檢查事件描述 (Event)
     */
    function detectEvents(cleanText, stage, reportedEvents) {
        var KW = MagicMirror.KEYWORDS;
        var matched = reportedEvents ? reportedEvents.slice() : [];

        // 先比對本關專屬事件關鍵字
        var stageEvents = sortByLengthDesc((stage && stage.stageEventKeywords) || []);
        for (var i = 0; i < stageEvents.length; i++) {
            if (cleanText.indexOf(stageEvents[i]) !== -1) {
                matched.push(stageEvents[i]);
            }
        }

        // 再比對通用事件詞彙
        var generalEvents = sortByLengthDesc(KW.GENERAL_EVENTS || []);
        for (var j = 0; j < generalEvents.length; j++) {
            // 「剛剛」「剛才」「發生」「因為你」等詞必須搭配完整敘述（總字數 >= 5）才視為事件描述
            var gw = generalEvents[j];
            if ((gw === '剛剛' || gw === '剛才' || gw === '發生' || gw === '因為你' || gw === '因為我' || gw === '因為剛剛' || gw === '因為大家' || gw === '因為你們') && cleanText.length < 6) {
                continue;
            }
            if (cleanText.indexOf(gw) !== -1) {
                matched.push(gw);
            }
        }

        return uniqueList(matched);
    }

    /**
     * 7. 檢查具體需求與期待 (Need)
     * 防止只輸入「我希望」「難過希望你」「生氣希望」就誤判通關！
     */
    function detectNeeds(normalizedText, cleanText, stage, boundaryNeeds, matchedEmotions) {
        var KW = MagicMirror.KEYWORDS;
        var matched = boundaryNeeds ? boundaryNeeds.slice() : [];

        // (1) 比對本關專屬具體需求詞
        var stageNeeds = sortByLengthDesc((stage && stage.stageNeedKeywords) || []);
        for (var i = 0; i < stageNeeds.length; i++) {
            if (cleanText.indexOf(stageNeeds[i]) !== -1) {
                matched.push(stageNeeds[i]);
            }
        }

        // (2) 比對通用具體行動詞庫
        var concreteActions = sortByLengthDesc(KW.CONCRETE_ACTIONS || []);
        for (var j = 0; j < concreteActions.length; j++) {
            if (cleanText.indexOf(concreteActions[j]) !== -1) {
                matched.push(concreteActions[j]);
            }
        }

        // (3) 若尚無直接命中具體行動詞，檢查「需求引導詞 ＋ 具體實質行動」的自由口語句型
        // 例如：「你可以把書拿好嗎？」「希望你以後走的時候注意一下」
        if (matched.length === 0) {
            var cues = sortByLengthDesc(KW.REQUEST_CUES || []);
            var clauses = normalizedText.split(/[，。！？、；;,.!?]+/);

            for (var c = 0; c < clauses.length; c++) {
                var clause = clauses[c];
                if (!clause) continue;

                for (var k = 0; k < cues.length; k++) {
                    var cue = cues[k];
                    var idx = clause.indexOf(cue);
                    if (idx === -1) continue;

                    // 取得引導詞之後的內容
                    var afterCue = clause.slice(idx + cue.length);
                    // 去除常見代名詞、空泛助詞與重複引導詞，檢查是否真有具體行動內容
                    var substantive = afterCue
                        .replace(/^(你|你們|大家|我們|他|可以|能夠|能|會|要|一下|一點|先|再|就|也|都|的)+/g, '')
                        .replace(/(嗎|呢|喔|哦|啦|呀|啊|吧|耶|欸|捏|的)+$/g, '')
                        .replace(/(希望|覺得|想要|需要)/g, '');

                    // 至少要有 2 個實質中文字，且不能只是單純的情緒詞
                    var chineseInSub = substantive.match(/[\u4e00-\u9fff]/g) || [];
                    var isPureEmotion = matchedEmotions.indexOf(substantive) !== -1;

                    if (chineseInSub.length >= 2 && !isPureEmotion) {
                        matched.push(cue + afterCue);
                        break;
                    }
                }
            }
        }

        return uniqueList(matched);
    }

    /**
     * 8. 檢查是否明顯情境不符（Rule 7 & 測試案例 16）
     * 例如在第一關「走廊擦撞」卻輸入「希望你還我橡皮擦」。
     */
    function detectContextMismatch(cleanText, stage) {
        if (!stage || !stage.offTopicKeywords || stage.offTopicKeywords.length === 0) {
            return null;
        }

        var hitOffTopic = null;
        for (var i = 0; i < stage.offTopicKeywords.length; i++) {
            var item = stage.offTopicKeywords[i];
            if (cleanText.indexOf(item.word) !== -1) {
                hitOffTopic = item;
                break;
            }
        }

        if (!hitOffTopic) {
            return null;
        }

        // 如果學生同時有提到本關自己的核心事件或需求詞，就不算走題
        var stageEvents = stage.stageEventKeywords || [];
        var stageNeeds = stage.stageNeedKeywords || [];
        for (var e = 0; e < stageEvents.length; e++) {
            if (cleanText.indexOf(stageEvents[e]) !== -1) {
                return null;
            }
        }
        for (var n = 0; n < stageNeeds.length; n++) {
            if (cleanText.indexOf(stageNeeds[n]) !== -1) {
                return null;
            }
        }

        return hitOffTopic;
    }

    /**
     * 主分析函式：evaluate(rawText, stage, memoryState)
     *
     * @param {string} rawText      學生原始輸入文字
     * @param {object} stage        目前關卡物件（來自 scenarios.js）
     * @param {object} memoryState  本關跨回合對話記憶 { hasEmotion, hasEvent, hasNeed, detectedEmotion, detectedEvent, detectedNeed }
     * @returns {object}            完整判定結果與除錯資訊
     */
    function evaluate(rawText, stage, memoryState) {
        var mem = memoryState || {
            hasEmotion: false,
            hasEvent: false,
            hasNeed: false,
            detectedEmotion: '',
            detectedEvent: '',
            detectedNeed: ''
        };

        // 步驟 1：文字正規化
        var normObj = normalizeText(rawText);
        var normalized = normObj.normalized;
        var clean = normObj.clean;

        // 基本回傳骨架（方便教師除錯面板與 UI 使用）
        var baseResult = {
            rawText: rawText,
            normalizedText: normalized,
            resultType: RESULT_TYPES.TYPE_G,
            resultLabel: RESULT_LABELS.TYPE_G,
            isPass: false,
            isFullIMessage: false,
            isInvalid: false,
            isBlame: false,
            isContextMismatch: false,
            countAsFailure: false,
            matchedEmotions: [],
            matchedEvents: [],
            matchedNeeds: [],
            matchedBlame: [],
            offTopicHit: null,
            // 本回合新偵測到的狀態
            turnHasEmotion: false,
            turnHasEvent: false,
            turnHasNeed: false,
            // 結合跨回合記憶後的累積狀態
            combinedHasEmotion: !!mem.hasEmotion,
            combinedHasEvent: !!mem.hasEvent,
            combinedHasNeed: !!mem.hasNeed,
            detectedEmotion: mem.detectedEmotion || '',
            detectedEvent: mem.detectedEvent || '',
            detectedNeed: mem.detectedNeed || '',
            // 回應資料（NPC 表情／台詞、魔鏡表情／回饋）
            npcMood: stage && stage.npc ? stage.npc.initialMood : 'defensive',
            npcLine: '',
            mirrorMood: 'default',
            mirrorFeedback: ''
        };

        // ============================================================
        // 第一優先：無效輸入 (Type H)
        // ============================================================
        var invalidCheck = checkInvalidInput(rawText, normalized, clean);
        if (invalidCheck.isInvalid) {
            baseResult.resultType = RESULT_TYPES.TYPE_H;
            baseResult.resultLabel = RESULT_LABELS.TYPE_H + '（' + invalidCheck.reason + '）';
            baseResult.isInvalid = true;
            baseResult.countAsFailure = false;
            baseResult.mirrorMood = 'thinking';
            baseResult.mirrorFeedback = invalidCheck.message;
            return baseResult;
        }

        // 抽取保護界線與引述被罵句型（避免誤判成學生罵人）
        var protective = extractProtectiveFrames(normalized);

        // ============================================================
        // 第二優先：指責與攻擊性語言 (Type E)
        // ============================================================
        var matchedBlame = detectBlame(protective.maskedText);
        baseResult.matchedBlame = matchedBlame;

        if (matchedBlame.length > 0) {
            var blameResp = stage.responses.blame;
            baseResult.resultType = RESULT_TYPES.TYPE_E;
            baseResult.resultLabel = RESULT_LABELS.TYPE_E;
            baseResult.isBlame = true;
            baseResult.isPass = false;
            baseResult.countAsFailure = true;
            baseResult.npcMood = blameResp.mood;
            baseResult.npcLine = blameResp.npcLine;
            baseResult.mirrorMood = blameResp.mirrorMood;
            baseResult.mirrorFeedback = blameResp.mirrorFeedback;
            return baseResult;
        }

        // ============================================================
        // 第二優先半：明顯情境不符檢查（避免張冠李戴直接通關）
        // ============================================================
        var offTopicHit = detectContextMismatch(clean, stage);
        if (offTopicHit) {
            var mismatchResp = stage.responses.contextMismatch;
            baseResult.resultType = RESULT_TYPES.TYPE_MISMATCH;
            baseResult.resultLabel = RESULT_LABELS.TYPE_MISMATCH + '（偵測到：' + offTopicHit.word + '）';
            baseResult.isContextMismatch = true;
            baseResult.offTopicHit = offTopicHit;
            baseResult.isPass = false;
            baseResult.countAsFailure = true;
            baseResult.npcMood = mismatchResp.mood;
            baseResult.npcLine = mismatchResp.npcLine;
            baseResult.mirrorMood = mismatchResp.mirrorMood;
            baseResult.mirrorFeedback = mismatchResp.mirrorFeedback;
            return baseResult;
        }

        // ============================================================
        // 抽取本回合之 情緒、事件、需求
        // ============================================================
        var matchedEmotions = detectEmotions(clean, protective.maskedText);
        var matchedEvents = detectEvents(clean, stage, protective.reportedEvents);
        var matchedNeeds = detectNeeds(normalized, clean, stage, protective.boundaryNeeds, matchedEmotions);

        baseResult.matchedEmotions = matchedEmotions;
        baseResult.matchedEvents = matchedEvents;
        baseResult.matchedNeeds = matchedNeeds;

        baseResult.turnHasEmotion = matchedEmotions.length > 0;
        baseResult.turnHasEvent = matchedEvents.length > 0;
        baseResult.turnHasNeed = matchedNeeds.length > 0;

        // 與跨回合記憶整合
        baseResult.combinedHasEmotion = baseResult.combinedHasEmotion || baseResult.turnHasEmotion;
        baseResult.combinedHasEvent = baseResult.combinedHasEvent || baseResult.turnHasEvent;
        baseResult.combinedHasNeed = baseResult.combinedHasNeed || baseResult.turnHasNeed;

        if (baseResult.turnHasEmotion) {
            baseResult.detectedEmotion = matchedEmotions[0];
        }
        if (baseResult.turnHasEvent) {
            baseResult.detectedEvent = matchedEvents[0];
        }
        if (baseResult.turnHasNeed) {
            baseResult.detectedNeed = matchedNeeds[0];
        }

        // ============================================================
        // 第三優先：完整我訊息 (Type A) — 情緒 + 事件 + 需求
        // ============================================================
        if (baseResult.combinedHasEmotion && baseResult.combinedHasEvent && baseResult.combinedHasNeed) {
            var fullResp = stage.responses.successFull;
            baseResult.resultType = RESULT_TYPES.TYPE_A;
            baseResult.resultLabel = RESULT_LABELS.TYPE_A;
            baseResult.isPass = true;
            baseResult.isFullIMessage = true;
            baseResult.countAsFailure = false;
            baseResult.npcMood = fullResp.mood;
            baseResult.npcLine = fullResp.npcLine;
            baseResult.mirrorMood = fullResp.mirrorMood;
            baseResult.mirrorFeedback = fullResp.mirrorFeedback;
            return baseResult;
        }

        // ============================================================
        // 第四優先：情緒＋需求 (Type B) — 允許過關
        // ============================================================
        if (baseResult.combinedHasEmotion && baseResult.combinedHasNeed) {
            var enResp = stage.responses.successEmotionNeed;
            baseResult.resultType = RESULT_TYPES.TYPE_B;
            baseResult.resultLabel = RESULT_LABELS.TYPE_B;
            baseResult.isPass = true;
            baseResult.isFullIMessage = false;
            baseResult.countAsFailure = false;
            baseResult.npcMood = enResp.mood;
            baseResult.npcLine = enResp.npcLine;
            baseResult.mirrorMood = enResp.mirrorMood;
            baseResult.mirrorFeedback = enResp.mirrorFeedback;
            return baseResult;
        }

        // ============================================================
        // 第五優先：只有情緒 (Type C)
        // ============================================================
        if (baseResult.combinedHasEmotion && !baseResult.combinedHasNeed) {
            var emoResp = stage.responses.onlyEmotion;
            baseResult.resultType = RESULT_TYPES.TYPE_C;
            baseResult.resultLabel = RESULT_LABELS.TYPE_C;
            baseResult.countAsFailure = true;
            baseResult.npcMood = emoResp.mood;
            baseResult.npcLine = emoResp.npcLine;
            baseResult.mirrorMood = emoResp.mirrorMood;
            baseResult.mirrorFeedback = emoResp.mirrorFeedback;
            return baseResult;
        }

        // ============================================================
        // 第六優先：只有需求 (Type D)
        // ============================================================
        if (baseResult.combinedHasNeed && !baseResult.combinedHasEmotion) {
            var needResp = stage.responses.onlyNeed;
            baseResult.resultType = RESULT_TYPES.TYPE_D;
            baseResult.resultLabel = RESULT_LABELS.TYPE_D;
            baseResult.countAsFailure = true;
            baseResult.npcMood = needResp.mood;
            baseResult.npcLine = needResp.npcLine;
            baseResult.mirrorMood = needResp.mirrorMood;
            baseResult.mirrorFeedback = needResp.mirrorFeedback;
            return baseResult;
        }

        // ============================================================
        // 第七優先：只有事件描述 (Type F)
        // ============================================================
        if (baseResult.combinedHasEvent && !baseResult.combinedHasEmotion && !baseResult.combinedHasNeed) {
            var evtResp = stage.responses.onlyEvent;
            baseResult.resultType = RESULT_TYPES.TYPE_F;
            baseResult.resultLabel = RESULT_LABELS.TYPE_F;
            baseResult.countAsFailure = true;
            baseResult.npcMood = evtResp.mood;
            baseResult.npcLine = evtResp.npcLine;
            baseResult.mirrorMood = evtResp.mirrorMood;
            baseResult.mirrorFeedback = evtResp.mirrorFeedback;
            return baseResult;
        }

        // ============================================================
        // 第八優先：無法辨識 (Type G)
        // ============================================================
        var unrecResp = stage.responses.unrecognized;
        baseResult.resultType = RESULT_TYPES.TYPE_G;
        baseResult.resultLabel = RESULT_LABELS.TYPE_G;
        baseResult.countAsFailure = true;
        baseResult.npcMood = unrecResp.mood;
        baseResult.npcLine = unrecResp.npcLine;
        baseResult.mirrorMood = unrecResp.mirrorMood;
        baseResult.mirrorFeedback = unrecResp.mirrorFeedback;
        return baseResult;
    }

    MagicMirror.DialogueEngine = {
        RESULT_TYPES: RESULT_TYPES,
        RESULT_LABELS: RESULT_LABELS,
        normalizeText: normalizeText,
        evaluate: evaluate
    };
})(window);
