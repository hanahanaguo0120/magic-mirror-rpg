# 魔鏡魔鏡話語變身術（magic-mirror-rpg）

**副標題**：好好說話・我訊息練習  
**適用對象**：台灣國小三、四年級學生（約 8～10 歲）  
**遊戲類型**：校園情境式 RPG 對話遊戲・社會情緒學習（SEL）互動教材

這是一款**純前端、零後端、不依賴外部資料庫或 AI API** 的兒童社會情緒學習 RPG 網頁遊戲。下載整個資料夾後，**直接雙擊 `index.html`** 即可在瀏覽器離線遊玩，也非常適合直接部署到 GitHub Pages 供班級平板與電腦教室使用。

---

## 一、教學目標

1. **辨識情緒**：覺察自己在校園衝突當下的真實心情（如生氣、委屈、著急、好累）。
2. **描述事件**：練習就事論事，說出實際發生的情況。
3. **表達需求**：說出對對方的期待與希望對方怎麼做。
4. **覺察尖刺語言**：看見指責、貼標籤或罵人的話對人際互動造成的防衛效果。
5. **練習「我訊息」**：透過「我覺得……，因為……，我希望……」或自然口語，學會好好說話。

---

## 二、專案檔案結構

```text
magic-mirror-rpg/
├── index.html               # 遊戲主入口（可直接雙擊開啟）
├── css/
│   ├── style.css            # 漫畫風主視覺與元件樣式
│   ├── animations.css       # 角色呼吸、尖刺警告、發光粒子與過關動畫
│   └── responsive.css       # Mobile First 與 9 種裝置尺寸／虛擬鍵盤適配
├── js/
│   ├── config.js            # 能量參數、功能開關、教師除錯模式 (DEBUG_MODE)
│   ├── keywords.js          # 情緒詞、事件詞、需求詞、指責詞與同義詞庫
│   ├── scenarios.js         # 故事引導台詞、三大校園關卡與魔鏡提示選項
│   ├── dialogueEngine.js    # 本地端規則判定引擎（防誤判＋情境比對）
│   ├── speech.js            # Web Speech API 麥克風偵測與語音輸入模組
│   ├── ui.js                # 原創 SVG 美術、自動圖片替換、音效與畫面控制
│   └── main.js              # 遊戲主流程、跨回合記憶與操作防呆
├── images/
│   ├── backgrounds/         # 預留背景圖資料夾（空白時自動顯示原創 SVG）
│   ├── characters/          # 預留人物立繪資料夾（空白時自動顯示原創 SVG）
│   ├── mirror/              # 預留魔鏡精靈圖資料夾（空白時自動顯示原創 SVG）
│   └── icons/               # 預留圖示資料夾
└── README.md                # 本操作、擴充與部署說明文件
```

---

## 三、快速開始與操作方式

### 方法 1：直接雙擊開啟（最簡單）
1. 打開 `magic-mirror-rpg` 資料夾。
2. 直接雙擊 `index.html`，系統會用預設瀏覽器（建議 Chrome 或 Edge）開啟遊戲。

### 方法 2：使用本地伺服器預覽（建議測試語音輸入時使用）
因為部分瀏覽器對 `file://` 協議下的麥克風權限較嚴格，若要測試語音輸入功能，建議於本資料夾啟動本地伺服器：

```bash
# 使用 Python 3
python -m http.server 8080
```
接著用瀏覽器開啟 `http://localhost:8080` 即可遊玩。

### 遊戲玩法
1. **首頁**：點擊「開始冒險」或先閱讀「遊戲說明」。
2. **故事引導**：點擊對話框逐句閱讀魔鏡精靈的介紹（也可點擊右上角「跳過說明」）。
3. **關卡選擇**：依序解鎖並挑戰「走廊擦撞」、「橡皮擦沒還」、「分組做海報」三個校園任務，已通關的關卡可重複練習。
4. **對話挑戰**：
   - 自由打字或點擊「🎤 語音輸入」說出想對同學說的話（按 `Enter` 送出，`Shift + Enter` 換行）。
   - 不必一次講完！例如先說「我很生氣」，下一句再說「希望你走路看前面」，系統會透過**跨回合記憶**自動整合通關。
   - 想不到怎麼說時，隨時可點「💡 魔鏡提示」點選詞彙組句；同一關連續兩次有效回答未通關時，魔鏡提示也會自動跳出協助。

---

## 四、遊戲設定與教師除錯模式 (`js/config.js`)

用記事本或 VS Code 開啟 `js/config.js`，可自由修改以下常用開關：

```javascript
DEBUG_MODE: false,        // 設為 true 會顯示右下角「教師除錯面板」
ENABLE_VOICE: true,       // 設為 false 可完全隱藏語音輸入按鈕
ENABLE_SOUND: true,       // 設為 false 可預設關閉操作音效
ENABLE_ANIMATION: true,   // 設為 false 可關閉介面與角色動畫
AUTO_HINT_AFTER: 2,       // 連續幾次有效回答未通關後自動跳出魔鏡提示
INITIAL_ENERGY: 40,       // 初始魔鏡能量
SUCCESS_ENERGY: 20,       // 過關增加的能量（同一關不重複領取）
NEED_ONLY_PENALTY: 5      // 只說需求未說心情時扣除的能量（同一關最多一次）
```

開啟 `DEBUG_MODE: true` 後，教師可以即時查看學生原始輸入、正規化文字、命中的情緒／事件／需求／指責詞、跨回合對話記憶，並能一鍵切換關卡或重置本關進行教學演示。

---

## 五、圖片素材替換方式（零程式修改）

目前 `images/` 內資料夾為空，遊戲會自動使用內建的**原創漫畫風 SVG 素材**，不會出現任何破圖。  
日後若您繪製或準備好正式圖片，**只需要把圖片存成以下指定檔名並放進對應資料夾**，重新整理網頁就會自動替換！

### 1. 場景背景 (`images/backgrounds/`)
- `bg_home.jpg`（首頁與序章校園背景）
- `bg_corridor.jpg`（第一關：走廊擦撞）
- `bg_classroom.jpg`（第二關：橡皮擦沒還）
- `bg_poster.jpg`（第三關：分組做海報）

### 2. 關卡人物半身立繪 (`images/characters/`，建議透明背景 PNG)
- 第一關阿翔：`xiang_angry.png`、`xiang_defensive.png`、`xiang_calm.png`、`xiang_happy.png`
- 第二關小晴：`qing_angry.png`、`qing_defensive.png`、`qing_calm.png`、`qing_happy.png`
- 第三關小宇：`yu_angry.png`、`yu_defensive.png`、`yu_calm.png`、`yu_happy.png`

### 3. 魔鏡精靈 (`images/mirror/`，建議透明背景 PNG)
- `mirror_default.png`（一般表情）
- `mirror_thinking.png`（思考與提示表情）
- `mirror_warning.png`（尖刺警告表情）
- `mirror_happy.png`（開心與通關表情）

> 若只想替換其中幾張圖（例如只換主角立繪，背景保留 SVG），系統會自動混用，未提供的圖片仍會自動顯示原創 SVG。

---

## 六、如何修改情緒、需求與指責詞庫 (`js/keywords.js`)

開啟 `js/keywords.js`，即可看到分類清楚的陣列：

- `EMOTIONS`：情緒詞庫（例如新增 `'很委屈'`, `'快哭出來'`）
- `CONCRETE_ACTIONS`：具體需求與行動詞庫（例如新增 `'借我一下'`, `'排隊'`）
- `REQUEST_CUES`：需求引導詞（例如 `'我希望'`, `'可不可以'`）
- `BLAME_PHRASES` / `DIRECT_INSULTS`：指責與攻擊詞庫
- `SPEECH_TYPO_MAP`：語音辨識常見錯字修正（例如 `['像皮擦', '橡皮擦']`）

只要在對應清單中加上 `'新詞彙',`（注意使用半形單引號與半形逗號），存檔重整網頁即可生效。

---

## 七、如何新增新關卡 (`js/scenarios.js`)

1. 開啟 `js/scenarios.js`，找到 `MagicMirror.STAGES = [ ... ]`。
2. 複製最後一個關卡物件（從 `{` 到 `}`），在它後面加上逗號 `,` 並貼上。
3. 修改新關卡的欄位：
   - `id`: 改成 `4`（依序遞增）
   - `chapterLabel`: `'第 4 關'`
   - `title`: 新關卡名稱（例如 `'排隊被插隊'`）
   - `shortDesc`: 關卡卡片簡介
   - `badgeName`: 通關徽章名稱
   - `sceneKey`: 可沿用 `'corridor'` / `'classroom'` / `'poster'`，或到 `config.js` 的 `IMAGE_PATHS.backgrounds` 新增自訂背景路徑
   - `npc`: 修改角色 `name`、`roleTag`、`initialMood`
   - `narration`、`initialLine`：修改情境旁白與初始台詞
   - `stageEventKeywords`、`stageNeedKeywords`、`offTopicKeywords`：填入本關專屬關鍵字
   - `responses`：設定各種判定結果的 NPC 台詞與魔鏡回饋
   - `hints`：修改魔鏡提示的三區選項（`emotions`、`events`、`needs`）
4. 存檔後重新整理網頁，關卡地圖就會自動出現第 4 關並套用解鎖機制！

---

## 八、GitHub Pages 獨立部署教學

本專案完全獨立且全部採用相對路徑，無需任何建置工具（不需 `npm run build`），部署至 GitHub Pages 只要 4 步驟：

1. 登入 GitHub，建立一個新的公開儲存庫（Repository），名稱建議取為 `magic-mirror-rpg`。
2. 將整個 `magic-mirror-rpg` 資料夾內的檔案（包含 `index.html`、`css/`、`js/`、`images/`、`README.md`）上傳至該儲存庫的根目錄（可用 Git 指令或直接於 GitHub 網頁點選 **Add file → Upload files**）。
3. 進入該儲存庫的 **Settings → Pages**。
4. 在 **Build and deployment → Branch** 選擇 `main` 分支與 `/ (root)` 資料夾，點擊 **Save**。
5. 等待約 1～2 分鐘，頁面會顯示您的專屬網址：  
   `https://<您的GitHub帳號>.github.io/magic-mirror-rpg/`  
   即可分享給學生或老師使用（GitHub Pages 自帶 HTTPS，也完整支援瀏覽器語音輸入功能）。
