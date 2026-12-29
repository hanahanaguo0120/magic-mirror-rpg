/**
 * ============================================================
 * 魔鏡魔鏡話語變身術 — 關卡與情境資料 (scenarios.js)
 * ============================================================
 * 本檔案存放：
 * 1. 故事引導 (INTRO_SCRIPT) 的逐句台詞
 * 2. 三個正式校園關卡 (STAGES) 的角色、背景、情境旁白、NPC 回應、
 *    關卡專屬關鍵字、以及「魔鏡提示」的選項內容。
 * 3. 通關成果畫面 (COMPLETE_CONTENT) 的鼓勵文字與反思問題。
 *
 * 【如何新增第 4 關？】
 * 只要複製 STAGES 陣列裡的其中一個關卡物件 { ... } 貼在最後面，
 * 修改 id（改成 4）、title、npc、initialLine、keywords 與 hints 即可！
 * 詳見 README.md 的「新增關卡方式」教學。
 * ============================================================
 */

(function (global) {
    'use strict';

    var MagicMirror = global.MagicMirror || (global.MagicMirror = {});

    /**
     * 畫面二：故事引導腳本（由魔鏡精靈帶領）
     */
    MagicMirror.INTRO_SCRIPT = [
        {
            speaker: '魔鏡精靈',
            mirrorMood: 'happy',
            text: '哈囉！我是魔鏡精靈！'
        },
        {
            speaker: '魔鏡精靈',
            mirrorMood: 'warning',
            text: '你知道嗎？我們說出口的話，有時候就像帶著尖刺，讓別人也想保護自己。'
        },
        {
            speaker: '魔鏡精靈',
            mirrorMood: 'thinking',
            text: '但是，只要換個說法，說出自己的「感受」、發生的「事情」和「希望」，就有機會讓對方更了解我們喔！'
        },
        {
            speaker: '魔鏡精靈',
            mirrorMood: 'happy',
            text: '準備好和我一起挑戰「話語變身術」了嗎？'
        }
    ];

    /**
     * 畫面三與畫面四：三個正式示範關卡
     */
    MagicMirror.STAGES = [
        // ============================================================
        // 第一關：走廊擦撞
        // ============================================================
        {
            id: 1,
            chapterLabel: '第 1 關',
            title: '走廊擦撞',
            shortDesc: '下課走廊不小心被撞到，對方還先大吼！',
            badgeName: '冷靜溝通徽章',
            sceneKey: 'corridor',
            npc: {
                id: 'xiang',
                name: '阿翔',
                roleTag: '抱著一疊書的同學',
                initialMood: 'angry'
            },
            narration: '下課時，你正走在走廊上。阿翔抱著一疊書，急急忙忙地走過來，不小心撞到了你。你還沒來得及開口，他竟然先對你大吼！',
            initialLine: '「你走路不長眼睛喔！」',
            sampleAnswer: '我覺得很生氣，因為你撞到我還對我大吼，我希望你可以好好跟我說。',

            // 關卡專屬事件與需求關鍵字（用來提升本關準確度）
            stageEventKeywords: [
                '撞到我', '撞到', '撞了我', '被撞', '被你撞', '對我大吼', '大吼', '吼我',
                '兇我', '對我兇', '走廊', '抱著書', '走太快', '跑太快', '沒看路', '沒看前面',
                '很痛', '弄痛我', '嚇一跳', '嚇到了', '叫我笨蛋', '罵我'
            ],
            stageNeedKeywords: [
                '看前面', '看路', '看好路', '注意看路', '注意前面', '小心一點', '走慢一點',
                '慢一點', '慢慢走', '道歉', '對不起', '好好說', '好好跟我說', '小聲一點',
                '不要對我大吼', '不要大吼', '別吼我', '不要兇我', '先問我', '有沒有受傷',
                '溫柔一點', '不要再這樣叫我', '不要再罵我', '好好講', '禮貌'
            ],
            // 其他關卡的專屬關鍵字（若在本關出現且沒有提到本關內容，將判定為情境不符）
            offTopicKeywords: [
                { word: '橡皮擦', topic: '橡皮擦' },
                { word: '還我橡皮擦', topic: '橡皮擦' },
                { word: '還給我橡皮擦', topic: '橡皮擦' },
                { word: '海報', topic: '分組做海報' },
                { word: '寫標題', topic: '分組做海報' },
                { word: '一起畫海報', topic: '分組做海報' },
                { word: '一直在聊天', topic: '分組做海報' },
                { word: '一起分工', topic: '分組做海報' }
            ],

            // NPC 在各種判定結果下的表情與台詞
            responses: {
                successFull: {
                    mood: 'happy',
                    npcLine: '「對不起，剛剛是我太急了，撞到你還對你大吼。你有沒有受傷？」',
                    mirrorMood: 'happy',
                    mirrorFeedback: '太棒了！你說出了自己的心情，也說清楚發生了什麼事和你的希望！'
                },
                successEmotionNeed: {
                    mood: 'happy',
                    npcLine: '「對不起，剛剛是我太急了，撞到你還對你大吼。你有沒有受傷？」',
                    mirrorMood: 'happy',
                    mirrorFeedback: '你說出了自己的感受，也讓對方知道你希望他怎麼做！下次也可以試著說說發生了什麼事喔！'
                },
                onlyEmotion: {
                    mood: 'calm',
                    npcLine: '「喔，原來你覺得不舒服喔……那你希望我怎麼做呢？」',
                    mirrorMood: 'thinking',
                    mirrorFeedback: '你已經說出心情了！接著試試看說出你的希望吧！'
                },
                onlyNeed: {
                    mood: 'defensive',
                    npcLine: '「我知道你希望我注意一下了……那你剛剛被撞到時是什麼感覺呢？」',
                    mirrorMood: 'thinking',
                    mirrorFeedback: '你已經說出希望了，也可以讓對方知道你的心情喔！'
                },
                onlyEvent: {
                    mood: 'calm',
                    npcLine: '「嗯，我剛剛不小心撞到你了。那你有什麼感覺？希望我怎麼做呢？」',
                    mirrorMood: 'thinking',
                    mirrorFeedback: '你把發生的事情說得很清楚！試著加上你的心情和希望喔！'
                },
                blame: {
                    mood: 'angry',
                    npcLine: '「你這樣說，我也會有點生氣耶……」',
                    mirrorMood: 'warning',
                    mirrorFeedback: '哎呀！這句話好像帶著尖刺。試著把罵人的話換成自己的感受吧！'
                },
                contextMismatch: {
                    mood: 'defensive',
                    npcLine: '「咦？我們現在不是在講剛剛走廊撞到的事情嗎？」',
                    mirrorMood: 'thinking',
                    mirrorFeedback: '等一下喔！現在我們正在處理「走廊擦撞」這件事，試著針對剛剛被撞到和大吼的事情說說看吧！'
                },
                unrecognized: {
                    mood: 'defensive',
                    npcLine: '「我還不太懂你的意思，可以再說一次嗎？」',
                    mirrorMood: 'thinking',
                    mirrorFeedback: '不知道怎麼說嗎？可以點一下「魔鏡提示」喔！'
                }
            },

            // 魔鏡提示鷹架選項
            hints: {
                emotions: ['生氣', '委屈', '難過', '嚇一跳', '不舒服'],
                events: [
                    '剛剛被撞到了',
                    '你剛剛對我大吼',
                    '我的身體有點痛'
                ],
                needs: [
                    '你走路可以看前面',
                    '你可以小聲一點說',
                    '你可以先問我有沒有受傷',
                    '你可以好好跟我說'
                ]
            }
        },

        // ============================================================
        // 第二關：橡皮擦沒還
        // ============================================================
        {
            id: 2,
            chapterLabel: '第 2 關',
            title: '橡皮擦沒還',
            shortDesc: '借出去的橡皮擦還沒還，現在自己也急著要用！',
            badgeName: '勇敢表達徽章',
            sceneKey: 'classroom',
            npc: {
                id: 'qing',
                name: '小晴',
                roleTag: '拿著橡皮擦的同學',
                initialMood: 'defensive'
            },
            narration: '剛才小晴向你借了一塊橡皮擦，過了好一陣子她還沒有還給你。現在上課你也需要使用橡皮擦，於是你向她詢問，沒想到她有點急地回你……',
            initialLine: '「等一下啦！我還沒用完耶！」',
            sampleAnswer: '我覺得有點著急，因為我現在也需要用橡皮擦，我希望你可以先還給我。',

            stageEventKeywords: [
                '橡皮擦', '沒還', '還沒還', '借你', '借給你', '借了一塊', '我現在要用',
                '我也需要用', '我也要用', '要用橡皮擦', '等很久', '等好久', '上課要用',
                '要寫字', '要擦掉', '寫錯字', '叫我笨蛋', '罵我'
            ],
            stageNeedKeywords: [
                '還給我', '還我', '先還我', '先還給我', '用完還我', '用完就還', '讓我先用',
                '先借我', '換我用', '輪流用', '記得還', '趕快還', '快點還', '快點用完',
                '借回來', '好好說', '不要兇我', '不要再這樣叫我', '道歉'
            ],
            offTopicKeywords: [
                { word: '撞到我', topic: '走廊擦撞' },
                { word: '走路看前面', topic: '走廊擦撞' },
                { word: '走慢一點', topic: '走廊擦撞' },
                { word: '海報', topic: '分組做海報' },
                { word: '寫標題', topic: '分組做海報' },
                { word: '一起畫海報', topic: '分組做海報' },
                { word: '一起分工', topic: '分組做海報' }
            ],

            responses: {
                successFull: {
                    mood: 'happy',
                    npcLine: '「原來你現在也需要用，對不起，讓你等這麼久。我先還給你！」',
                    mirrorMood: 'happy',
                    mirrorFeedback: '太棒了！你說出了自己的心情，也說清楚發生了什麼事和你的希望！'
                },
                successEmotionNeed: {
                    mood: 'happy',
                    npcLine: '「原來你現在也需要用，對不起，讓你等這麼久。我先還給你！」',
                    mirrorMood: 'happy',
                    mirrorFeedback: '你說出了自己的感受，也讓對方知道你希望他怎麼做！下次也可以試著說說發生了什麼事喔！'
                },
                onlyEmotion: {
                    mood: 'calm',
                    npcLine: '「喔，原來你覺得很急喔……那你希望我怎麼做呢？」',
                    mirrorMood: 'thinking',
                    mirrorFeedback: '你已經說出心情了！接著試試看說出你的希望吧！'
                },
                onlyNeed: {
                    mood: 'defensive',
                    npcLine: '「我知道你想要我還給你了，那你剛剛是什麼感覺呢？」',
                    mirrorMood: 'thinking',
                    mirrorFeedback: '你已經說出希望了，也可以讓對方知道你的心情喔！'
                },
                onlyEvent: {
                    mood: 'calm',
                    npcLine: '「嗯，我剛剛借了你的橡皮擦還沒還。那你有什麼感覺？希望我怎麼做呢？」',
                    mirrorMood: 'thinking',
                    mirrorFeedback: '你把發生的事情說得很清楚！試著加上你的心情和希望喔！'
                },
                blame: {
                    mood: 'angry',
                    npcLine: '「你這樣說，我也會有點生氣耶……我又不是故意不還的！」',
                    mirrorMood: 'warning',
                    mirrorFeedback: '哎呀！這句話好像帶著尖刺。試著把罵人的話換成自己的感受吧！'
                },
                contextMismatch: {
                    mood: 'defensive',
                    npcLine: '「咦？我們現在不是在講橡皮擦的事情嗎？」',
                    mirrorMood: 'thinking',
                    mirrorFeedback: '等一下喔！現在我們正在處理「橡皮擦沒還」這件事，試著針對需要用橡皮擦的情況說說看吧！'
                },
                unrecognized: {
                    mood: 'defensive',
                    npcLine: '「我還不太懂你的意思，可以再說一次嗎？」',
                    mirrorMood: 'thinking',
                    mirrorFeedback: '不知道怎麼說嗎？可以點一下「魔鏡提示」喔！'
                }
            },

            hints: {
                emotions: ['著急', '擔心', '困擾', '生氣', '不開心'],
                events: [
                    '我現在也需要用橡皮擦',
                    '你借了橡皮擦還沒還給我',
                    '我已經等了一段時間'
                ],
                needs: [
                    '你可以先還給我',
                    '你用完就馬上還我',
                    '你現在可以先讓我用一下',
                    '你下次用完記得還我'
                ]
            }
        },

        // ============================================================
        // 第三關：分組做海報
        // ============================================================
        {
            id: 3,
            chapterLabel: '第 3 關',
            title: '分組做海報',
            shortDesc: '組員一直在聊天，只有你一個人在趕海報！',
            badgeName: '團隊合作徽章',
            sceneKey: 'poster',
            npc: {
                id: 'yu',
                name: '小宇',
                roleTag: '正在聊天的組員',
                initialMood: 'defensive'
            },
            narration: '老師請大家一起完成一張海報，但其他組員一直在聊天，只有你一個人在畫。眼看時間快到了，你希望大家一起幫忙，小宇卻輕鬆地說……',
            initialLine: '「你畫得比較好啊，交給你就好了啦！」',
            sampleAnswer: '我覺得有點累，因為只有我一個人在畫海報，我希望大家可以一起分工。',

            stageEventKeywords: [
                '海報', '只有我一個人', '我一個人', '自己在畫', '一個人畫', '一個人做',
                '都在聊天', '一直在聊天', '一直聊天', '都不幫忙', '沒幫忙', '沒在畫',
                '時間快到了', '快來不及', '分組', '組員', '交給我', '畫不完', '做不完',
                '叫我笨蛋', '罵我'
            ],
            stageNeedKeywords: [
                '一起幫忙', '幫忙', '幫幫我', '一起分工', '分工', '寫標題', '一起畫',
                '一起做', '一起完成', '停止聊天', '不要聊天', '先不要聊天', '別聊天',
                '專心', '大家一起', '合作', '分配工作', '畫插圖', '塗顏色', '上色',
                '不要再這樣叫我', '好好說', '道歉'
            ],
            offTopicKeywords: [
                { word: '撞到我', topic: '走廊擦撞' },
                { word: '走路看前面', topic: '走廊擦撞' },
                { word: '走慢一點', topic: '走廊擦撞' },
                { word: '橡皮擦', topic: '橡皮擦沒還' },
                { word: '還我橡皮擦', topic: '橡皮擦沒還' },
                { word: '還給我橡皮擦', topic: '橡皮擦沒還' }
            ],

            responses: {
                successFull: {
                    mood: 'happy',
                    npcLine: '「對不起，剛剛都讓你一個人做。我來寫標題，我們一起完成吧！」',
                    mirrorMood: 'happy',
                    mirrorFeedback: '太棒了！你說出了自己的心情，也說清楚發生了什麼事和你的希望！'
                },
                successEmotionNeed: {
                    mood: 'happy',
                    npcLine: '「對不起，剛剛都讓你一個人做。我來寫標題，我們一起完成吧！」',
                    mirrorMood: 'happy',
                    mirrorFeedback: '你說出了自己的感受，也讓對方知道你希望他怎麼做！下次也可以試著說說發生了什麼事喔！'
                },
                onlyEmotion: {
                    mood: 'calm',
                    npcLine: '「喔，原來你覺得這麼辛苦喔……那你希望我們怎麼幫忙呢？」',
                    mirrorMood: 'thinking',
                    mirrorFeedback: '你已經說出心情了！接著試試看說出你的希望吧！'
                },
                onlyNeed: {
                    mood: 'defensive',
                    npcLine: '「我知道你希望我們一起幫忙了，那你剛剛一個人在畫的時候是什麼感覺呢？」',
                    mirrorMood: 'thinking',
                    mirrorFeedback: '你已經說出希望了，也可以讓對方知道你的心情喔！'
                },
                onlyEvent: {
                    mood: 'calm',
                    npcLine: '「嗯，剛剛好像真的都只有你在畫。那你有什麼感覺？希望我們怎麼做呢？」',
                    mirrorMood: 'thinking',
                    mirrorFeedback: '你把發生的事情說得很清楚！試著加上你的心情和希望喔！'
                },
                blame: {
                    mood: 'angry',
                    npcLine: '「你這樣罵人，我也會有點生氣耶……」',
                    mirrorMood: 'warning',
                    mirrorFeedback: '哎呀！這句話好像帶著尖刺。試著把罵人的話換成自己的感受吧！'
                },
                contextMismatch: {
                    mood: 'defensive',
                    npcLine: '「咦？我們現在不是在分組做海報嗎？」',
                    mirrorMood: 'thinking',
                    mirrorFeedback: '等一下喔！現在我們正在處理「分組做海報」這件事，試著針對大家一起完成海報說說看吧！'
                },
                unrecognized: {
                    mood: 'defensive',
                    npcLine: '「我還不太懂你的意思，可以再說一次嗎？」',
                    mirrorMood: 'thinking',
                    mirrorFeedback: '不知道怎麼說嗎？可以點一下「魔鏡提示」喔！'
                }
            },

            hints: {
                emotions: ['好累', '辛苦', '著急', '委屈', '有壓力', '難過'],
                events: [
                    '只有我一個人在畫海報',
                    '大家一直在聊天，時間快到了',
                    '這張海報需要全組一起完成'
                ],
                needs: [
                    '大家可以一起分工合作',
                    '你可以幫忙寫標題',
                    '大家先停下聊天一起畫',
                    '你們可以一起幫忙完成海報'
                ]
            }
        }
    ];

    /**
     * 畫面五：通關成果文案
     */
    MagicMirror.COMPLETE_CONTENT = {
        title: '恭喜你完成了話語變身挑戰！',
        summary: '你已經練習了說出自己的感受，也試著讓別人知道你希望他怎麼做。',
        subNote: '每一次好好說話，都在幫你和同學搭起一座更了解彼此的橋樑喔！',
        reflectionLabel: '魔鏡小反思',
        reflectionQuestion: '如果明天在學校遇到類似的事情，你想試著怎麼說呢？'
    };
})(window);
