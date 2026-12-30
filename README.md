# TAIPEI 101｜煙火之城

即時 3D 台北市容與跨年煙火體驗。**純前端靜態網站**，不需要 Node.js、npm、API 金鑰或後端服務。

## GitHub Pages 部署

1. 建立新的 GitHub repository（例如 `firework3Dcity`）。
2. 解壓縮 ZIP，將解壓後的所有檔案與資料夾上傳至 repository 的根目錄（不要直接上傳 ZIP）。確認 `index.html` 位於根目錄，而不是外層資料夾內。
3. Commit changes 到 `main` branch。
4. 開啟 repository 的 Settings → Pages → Build and deployment。
5. Source 選擇 **Deploy from a branch**，Branch 選擇 **main**，資料夾選擇 **/(root)**，然後 Save。
6. 等待 GitHub Pages 顯示網站網址，通常格式為 `https://你的帳號.github.io/firework3Dcity/`。

GitHub Pages 通常是公開網站。GitHub Free 可使用公開的 repository。
官方文件：https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site

## 在 Windows 本機測試

在解壓縮目錄開啟 PowerShell，輸入：

```powershell
python -m http.server 8000
```

然後在 Chrome 或 Edge 開啟 http://localhost:8000 。不要直接雙擊 HTML 以 file:// 開啟，瀏覽器可能會阻擋 JavaScript 模組。

## 控制方式

- 環繞模式：滑鼠拖曳旋轉、滾輪縮放、右鍵拖曳平移。
- 自由飛行：拖曳轉向，W/A/S/D 移動，E 上升、Q 下降，Shift 加速。
- Space 發射煙火；F 隱藏或顯示控制台；R 重置視角。
- 「101 側噴秀」從八層樓體向四個方向噴射扇形煙火。
- 「盛大終章」大型多波煙火秀。

## 程式結構

- index.html：頁面與控制台
- style.css：介面設計及響應式樣式
- city.js：Three.js WebGL 3D 場景、煙火粒子引擎、攝影機與交通
- fallback.js：無 WebGL 硬體加速時的 Canvas 3D 投影相容模式
- vendor/：Three.js 0.180.0 及必要的模組、MIT 授權文件
- .nojekyll：讓 GitHub Pages 直接提供純靜態檔案

市容為藝術化程序生成的重建，並非精確地圖資料。建議使用支援 WebGL 2 的瀏覽器並啟用硬體加速，獲得較佳的視覺效果與效能。

## 音效與背景音樂

- 演出預設只有背景音樂。爆炸音效已停用；如希望聽到輕微升空及側噴火花，可自行調高噴射音量。
- 如有經授權的音樂檔，可自行將它命名為 `music.mp3` 放在網站根目錄，倒數剩 7 秒時開始播放，每場僅播放一次。此專案不包含任何背景歌曲。
- 也可透過右上角音樂選單，選取本機音檔，該音檔不會上傳。
- 因瀏覽器自動播放政策，點擊「開始倒數」時會先解除瀏覽器音訊限制，至剩 7 秒才播放背景音樂。

## 跨年倒數流程

進入網站時不放煙火或音樂。點「開始倒數」後倒數 10 秒，剩 7 秒啟動背景音樂，倒數到 0 秒開始由台北 101 八層樓體持續朝外噴射。跳過音檔尾端的 20 秒：在原始歌曲剩 38 秒時觸發最終章（較短的曲目則按有效播放長度調整），剩 20 秒時停止播放並停止發射新的煙火；已升空的煙火照常爆開、飄落及熄滅，完成後回到等待倒數。點「結束演出」亦可提前結束。

自動編排包含扇形、交錯掃射、長尾彗星、瀑布、圓形／雙層球形煙火和環形煙火。每段保持 101 各樓體向外發射，並以不同顏色及節奏循環。也可在煙火設定指定型態及顏色。

爆炸聲不再播放，噴射音效預設 0%，不影響背景音樂。
