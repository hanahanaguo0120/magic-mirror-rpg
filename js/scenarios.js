/**
 * ============================================================
 * 魔鏡魔鏡話語變身術 — 關卡與情境資料 (scenarios.js)
 * ============================================================
 * 【未來如何自行修改關卡台詞與情境？】
 * - 修改開場故事引導：編輯下方的 MagicMirror.INTRO_SCRIPT 陣列。
 * - 修改第 1～3 關情境旁白、初始台詞與各種回覆：
 *   編輯 MagicMirror.STAGES 陣列中對應關卡的：
 *     - title（關卡名稱）
 *     - narration（上方黃色「情境」旁白）
 *     - initialLine（NPC 一開始說的第一句話）
 *     - responses（不同判定結果下的 NPC 回覆與小花老師魔鏡回饋）
 *     - hints（魔鏡提示的三區填空按鈕選項）
 * - 修改過關結尾文字與反思題：編輯最下方的 MagicMirror.COMPLETE_CONTENT。
 * ============================================================
 */

(function (global) {
    'use strict';

    var MagicMirror = global.MagicMirror || (global.MagicMirror = {});

    /**
     * 畫面二：故事引導腳本（由小花老師手持魔法小鏡子帶領學生）
     */
    MagicMirror.INTRO_SCRIPT = [
        {
            speaker: '小花老師',
            mirrorMood: 'happy',
            text: '哈囉！我是小花老師，這是我隨身帶著的魔法小鏡子！'
        },
        {
            speaker: '小花老師',
            mirrorMood: 'warning',
            text: '你知道嗎？我們在生氣或著急時說出口的話，有時候就像帶著尖刺，會讓同學也想要保護自己。'
        },
        {
            speaker: '小花老師',
            mirrorMood: 'thinking',
            text: '只要透過魔鏡練習「我訊息」——說出自己的感受、發生的事情和希望，就有機會讓對方更懂我們喔！'
        },
        {
            speaker: '小花老師',
            mirrorMood: 'happy',
            text: '準備好和我一起進入校園，挑戰「話語變身術」了嗎？'
        }
    ];

    /**
     * 畫面三與畫面四：三個正式校園關卡
     */
    MagicMirror.STAGES = [
        // ============================================================
        // 第 1 關：走廊碰撞
        // ============================================================
        {
            id: 1,
            chapterLabel: '第 1 關',
            title: '走廊碰撞',
            shortDesc: '下課走廊上被抱著書的阿翔撞到，他卻先驚慌大吼！',
            badgeName: '冷靜溝通徽章',
            sceneKey: 'corridor',
            npc: {
                id: 'axiang',
                name: '阿翔',
                roleTag: '抱著一疊書的同學',
                initialMood: 'angry'
            },
            narration: '下課走廊上，阿翔抱著一疊書急急忙忙走過來，不小心撞到了你，書倒了一地。你還沒來得及開口，他竟然先驚慌地對你大吼！',
            initialLine: '「你走路都不看路喔！」',
            sampleAnswer: '我覺得很生氣，因為你撞到我還對我大吼，我希望你可以好好跟我說。',

            // 本關專屬事件與需求關鍵字
            stageEventKeywords: [
                '撞到我', '撞到', '撞了我', '被撞', '被你撞', '對我大吼', '大吼', '吼我',
                '兇我', '對我兇', '走廊', '抱著書', '書倒了', '走太快', '跑太快', '沒看路',
                '沒看前面', '很痛', '弄痛我', '嚇一跳', '嚇到了', '叫我笨蛋', '罵我'
            ],
            stageNeedKeywords: [
                '看前面', '看路', '看好路', '注意看路', '注意前面', '小心一點', '走慢一點',
                '慢一點', '慢慢走', '道歉', '對不起', '好好說', '好好跟我說', '小聲一點',
                '不要對我大吼', '不要大吼', '別吼我', '不要兇我', '先問我', '有沒有受傷',
                '溫柔一點', '不要再這樣叫我', '不要再罵我', '好好講', '禮貌'
            ],
            offTopicKeywords: [
                { word: '橡皮擦', topic: '橡皮擦' },
                { word: '還我橡皮擦', topic: '橡皮擦' },
                { word: '還給我橡皮擦', topic: '橡皮擦' },
                { word: '海報', topic: '分組海報' },
                { word: '寫標題', topic: '分組海報' },
                { word: '一起畫海報', topic: '分組海報' },
                { word: '一直發呆', topic: '分組海報' },
                { word: '一起分工', topic: '分組海報' }
            ],

            // 各種判定結果對應的動態表情、NPC 回應與魔鏡回饋
            responses: {
                successFull: {
                    mood: 'happy',
                    npcLine: '「對不起，剛剛是我太急了，撞到你還對你大吼。你有沒有受傷？我們一起把書撿起來吧！」',
                    mirrorMood: 'happy',
                    mirrorFeedback: '太棒了！你說出了自己的心情，也說清楚發生的事情和你的希望！'
                },
                successEmotionNeed: {
                    mood: 'happy',
                    npcLine: '「對不起，剛剛是我太急了，撞到你還對你大吼。你有沒有受傷？」',
                    mirrorMood: 'happy',
                    mirrorFeedback: '你說出了自己的感受，也讓阿翔知道你希望他怎麼做！下次也可以加上發生的事情喔！'
                },
                onlyEmotion: {
                    mood: 'calm',
                    npcLine: '「喔……原來你覺得很不舒服喔，那你希望我怎麼做呢？」',
                    mirrorMood: 'thinking',
                    mirrorFeedback: '你已經說出心情了，阿翔也冷靜下來聽你說話囉！接著說出你的希望吧！'
                },
                onlyNeed: {
                    mood: 'defensive',
                    npcLine: '「我知道你希望我小心一點了……那你剛剛被撞到時是什麼感覺呢？」',
                    mirrorMood: 'thinking',
                    mirrorFeedback: '你已經說出希望了，也可以讓阿翔知道你剛剛的心情喔！'
                },
                onlyEvent: {
                    mood: 'calm',
                    npcLine: '「嗯，我剛剛真的不小心撞到你了。那你現在有什麼感覺？希望我怎麼做呢？」',
                    mirrorMood: 'thinking',
                    mirrorFeedback: '你把發生的事情說得很清楚！試著再補上你的心情和希望喔！'
                },
                blame: {
                    mood: 'angry',
                    npcLine: '「你這樣兇我，我也會很生氣耶……」',
                    mirrorMood: 'warning',
                    mirrorFeedback: '哎呀！這句話好像帶著尖刺。試著把指責的話換成自己的感受吧！'
                },
                contextMismatch: {
                    mood: 'defensive',
                    npcLine: '「咦？我們現在不是在講剛剛走廊撞到的事情嗎？」',
                    mirrorMood: 'thinking',
                    mirrorFeedback: '等一下喔！現在我們正在處理「走廊碰撞」這件事，試著針對剛剛被撞到和大吼的情況說說看吧！'
                },
                unrecognized: {
                    mood: 'defensive',
                    npcLine: '「我不太確定你想說什麼，可以再說一次嗎？」',
                    mirrorMood: 'thinking',
                    mirrorFeedback: '不知道怎麼開口嗎？可以點一下「魔鏡提示」幫你組句子喔！'
                }
            },

            hints: {
                emotions: ['生氣', '委屈', '難過', '嚇一跳', '不舒服'],
                events: [
                    '剛剛在走廊被你撞到了',
                    '你撞到我還對我大吼',
                    '我的身體被撞得有點痛'
                ],
                needs: [
                    '你走路可以看前面',
                    '你可以小聲一點好好說',
                    '你可以先問我有沒有受傷',
                    '你可以先跟我道歉'
                ]
            }
        },

        // ============================================================
        // 第 2 關：橡皮擦沒還
        // ============================================================
        {
            id: 2,
            chapterLabel: '第 2 關',
            title: '橡皮擦沒還',
            shortDesc: '借給同學的橡皮擦一直沒還，去問時他卻心虛敷衍！',
            badgeName: '勇敢表達徽章',
            sceneKey: 'classroom',
            npc: {
                id: 'classmate',
                name: '阿凱',
                roleTag: '借走橡皮擦的同學',
                initialMood: 'defensive'
            },
            narration: '你借給同學阿凱的橡皮擦一直還沒還。現在上課你也急著需要使用橡皮擦，去詢問時他卻一邊抓臉、眼神飄移地敷衍你……',
            initialLine: '「哎呀等一下啦！我還沒用完，晚點再還你嘛！」',
            sampleAnswer: '我覺得有點著急，因為我現在也需要用橡皮擦，我希望你可以先還給我。',

            stageEventKeywords: [
                '橡皮擦', '沒還', '還沒還', '一直沒還', '借你', '借給你', '借了一塊', '我現在要用',
                '我也需要用', '我也要用', '要用橡皮擦', '等很久', '等好久', '上課要用',
                '要寫字', '要擦掉', '寫錯字', '敷衍', '叫我笨蛋', '罵我'
            ],
            stageNeedKeywords: [
                '還給我', '還我', '先還我', '先還給我', '用完還我', '用完就還', '讓我先用',
                '先借我', '換我用', '輪流用', '記得還', '趕快還', '快點還', '快點用完',
                '借回來', '好好說', '不要兇我', '不要再這樣叫我', '道歉'
            ],
            offTopicKeywords: [
                { word: '撞到我', topic: '走廊碰撞' },
                { word: '走路看前面', topic: '走廊碰撞' },
                { word: '走慢一點', topic: '走廊碰撞' },
                { word: '海報', topic: '分組海報' },
                { word: '寫標題', topic: '分組海報' },
                { word: '一起畫海報', topic: '分組海報' },
                { word: '一直發呆', topic: '分組海報' },
                { word: '一起分工', topic: '分組海報' }
            ],

            responses: {
                successFull: {
                    mood: 'happy',
                    npcLine: '「啊，原來你現在也急著要用！對不起，我都忘記還你了，這塊藍色橡皮擦先還給你！」',
                    mirrorMood: 'happy',
                    mirrorFeedback: '太棒了！你用「我訊息」清楚表達了感受、事情與希望，阿凱立刻懂你的需要了！'
                },
                successEmotionNeed: {
                    mood: 'happy',
                    npcLine: '「原來你現在也需要用，對不起讓你等這麼久，我馬上還給你！」',
                    mirrorMood: 'happy',
                    mirrorFeedback: '你說出了自己的感受，也讓阿凱知道你希望他怎麼做！下次也可以補充發生的事情喔！'
                },
                onlyEmotion: {
                    mood: 'calm',
                    npcLine: '「啊……原來你現在很急喔，那你希望我怎麼做呢？」',
                    mirrorMood: 'thinking',
                    mirrorFeedback: '你已經說出心情了，阿凱開始認真回想囉！接著說出你的希望吧！'
                },
                onlyNeed: {
                    mood: 'defensive',
                    npcLine: '「我知道你想拿回橡皮擦了……那你剛剛等這麼久是什麼感覺呢？」',
                    mirrorMood: 'thinking',
                    mirrorFeedback: '你已經說出希望了，也可以讓阿凱知道你的心情喔！'
                },
                onlyEvent: {
                    mood: 'calm',
                    npcLine: '「嗯，我剛剛借了你的橡皮擦還沒還。那你有什麼感覺？希望我怎麼做呢？」',
                    mirrorMood: 'thinking',
                    mirrorFeedback: '你把事情說得很清楚！試著再加上你的心情和希望吧！'
                },
                blame: {
                    mood: 'angry',
                    npcLine: '「你這樣罵我，我也會有點生氣耶……我又不是故意不還的！」',
                    mirrorMood: 'warning',
                    mirrorFeedback: '哎呀！這句話好像帶著尖刺。試著把指責的話換成自己的感受吧！'
                },
                contextMismatch: {
                    mood: 'defensive',
                    npcLine: '「咦？我們現在不是在講橡皮擦的事情嗎？」',
                    mirrorMood: 'thinking',
                    mirrorFeedback: '等一下喔！現在我們正在處理「橡皮擦沒還」這件事，試著針對需要用橡皮擦的情況說說看吧！'
                },
                unrecognized: {
                    mood: 'defensive',
                    npcLine: '「我不太確定你想說什麼，可以再說一次嗎？」',
                    mirrorMood: 'thinking',
                    mirrorFeedback: '不知道怎麼說嗎？可以點一下「魔鏡提示」幫你組句子喔！'
                }
            },

            hints: {
                emotions: ['著急', '擔心', '困擾', '生氣', '不開心'],
                events: [
                    '我現在也需要用橡皮擦',
                    '你借了我的橡皮擦一直還沒還',
                    '我寫錯字急著要擦掉'
                ],
                needs: [
                    '你可以先還給我',
                    '你用完就馬上還我',
                    '你現在可以先讓我用一下',
                    '你下次記得用完馬上還我'
                ]
            }
        },

        // ============================================================
        // 第 3 關：分組海報
        // ============================================================
        {
            id: 3,
            chapterLabel: '第 3 關',
            title: '分組海報',
            shortDesc: '分組製作海報時組員一直發呆不參與，試著溫和邀請分工！',
            badgeName: '團隊合作徽章',
            sceneKey: 'poster',
            npc: {
                id: 'teammate',
                name: '小晴',
                roleTag: '在旁邊發呆的組員',
                initialMood: 'defensive'
            },
            narration: '分組製作海報時，小晴雙手抱胸靠在椅背上一直發呆不參與，只有你一個人在忙。眼看時間快到了，你希望溫和地表達並邀請她一起分工……',
            initialLine: '「隨便啦，反正你畫得比較好，交給你就好了啊！」',
            sampleAnswer: '我覺得有點累，因為只有我一個人在做海報，我希望你可以一起幫忙分工。',

            stageEventKeywords: [
                '海報', '只有我一個人', '我一個人', '自己在畫', '一個人畫', '一個人做',
                '一直發呆', '在發呆', '都在發呆', '發呆', '不參與', '沒參與', '沒有參與',
                '都在聊天', '一直在聊天', '一直聊天', '都不幫忙', '沒幫忙', '沒在畫',
                '時間快到了', '快來不及', '分組', '組員', '交給我', '畫不完', '做不完',
                '叫我笨蛋', '罵我'
            ],
            stageNeedKeywords: [
                '一起幫忙', '幫忙', '幫幫我', '一起分工', '分工', '寫標題', '一起畫',
                '一起做', '一起完成', '一起討論', '一起參與', '加入', '不要發呆', '別發呆',
                '停止聊天', '不要聊天', '先不要聊天', '別聊天', '專心', '大家一起', '合作',
                '分配工作', '畫插圖', '塗顏色', '上色', '不要再這樣叫我', '好好說', '道歉'
            ],
            offTopicKeywords: [
                { word: '撞到我', topic: '走廊碰撞' },
                { word: '走路看前面', topic: '走廊碰撞' },
                { word: '走慢一點', topic: '走廊碰撞' },
                { word: '橡皮擦', topic: '橡皮擦沒還' },
                { word: '還我橡皮擦', topic: '橡皮擦沒還' },
                { word: '還給我橡皮擦', topic: '橡皮擦沒還' }
            ],

            responses: {
                successFull: {
                    mood: 'happy',
                    npcLine: '「對不起，剛剛我一直發呆讓你一個人忙。我來拿彩色筆幫忙寫標題，我們一起完成海報吧！」',
                    mirrorMood: 'happy',
                    mirrorFeedback: '太棒了！你溫和地說出感受、事情和分工邀請，小晴很開心地加入討論囉！'
                },
                successEmotionNeed: {
                    mood: 'happy',
                    npcLine: '「對不起，剛剛都讓你一個人忙。我來幫忙畫圖和寫標題，我們一起完成吧！」',
                    mirrorMood: 'happy',
                    mirrorFeedback: '你說出了自己的感受，也清楚邀請小晴一起分工！下次也可以加上發生的事情喔！'
                },
                onlyEmotion: {
                    mood: 'calm',
                    npcLine: '「咦，原來你一個人做覺得這麼累喔……那你希望我幫忙做哪個部分呢？」',
                    mirrorMood: 'thinking',
                    mirrorFeedback: '你已經說出心情了，小晴也坐直專心聽你說囉！接著說出你希望怎麼分工吧！'
                },
                onlyNeed: {
                    mood: 'defensive',
                    npcLine: '「我知道你想找我一起分工了……那你剛剛一個人畫的時候是什麼感覺呢？」',
                    mirrorMood: 'thinking',
                    mirrorFeedback: '你已經提出邀請了，也可以讓小晴知道你剛剛的心情喔！'
                },
                onlyEvent: {
                    mood: 'calm',
                    npcLine: '「嗯，剛剛好像真的都只有你在畫。那你有什麼感覺？希望我怎麼幫忙呢？」',
                    mirrorMood: 'thinking',
                    mirrorFeedback: '你把發生的事情說得很清楚！試著再加上你的心情和希望喔！'
                },
                blame: {
                    mood: 'angry',
                    npcLine: '「你這樣兇我，我也會不想幫忙耶……」',
                    mirrorMood: 'warning',
                    mirrorFeedback: '哎呀！這句話好像帶著尖刺。試著把罵人的話換成自己的感受和溫和邀請吧！'
                },
                contextMismatch: {
                    mood: 'defensive',
                    npcLine: '「咦？我們現在不是在分組做海報嗎？」',
                    mirrorMood: 'thinking',
                    mirrorFeedback: '等一下喔！現在我們正在處理「分組海報」這件事，試著針對邀請組員一起分工說說看吧！'
                },
                unrecognized: {
                    mood: 'defensive',
                    npcLine: '「我不太確定你想說什麼，可以再說一次嗎？」',
                    mirrorMood: 'thinking',
                    mirrorFeedback: '不知道怎麼開口嗎？可以點一下「魔鏡提示」幫你組句子喔！'
                }
            },

            hints: {
                emotions: ['好累', '辛苦', '著急', '委屈', '有壓力', '難過'],
                events: [
                    '只有我一個人在做海報',
                    '時間快到了我一個人畫不完',
                    '這張海報需要全組一起完成'
                ],
                needs: [
                    '你可以跟我一起分工合作',
                    '你可以幫忙寫標題或畫插圖',
                    '我們可以一起討論怎麼畫',
                    '你可以一起幫忙完成海報'
                ]
            }
        }
    ];

    /**
     * 畫面五：通關成果文案
     */
    MagicMirror.COMPLETE_CONTENT = {
        title: '恭喜你完成了話語變身挑戰！',
        summary: '你已經練習了說出自己的感受，也試著讓同學知道發生的事情與你的希望。',
        subNote: '小花老師為你鼓掌！每一次好好說話，都在幫你和同學搭起一座更了解彼此的橋樑喔！',
        reflectionLabel: '魔鏡小反思',
        reflectionQuestion: '如果明天在學校遇到類似的事情，你想試著怎麼說呢？'
    };
})(window);
