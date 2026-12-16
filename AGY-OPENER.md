# agy opener — make.fun best-space-exploration-game-20261204-1200

先读这段，再动手。工作目录是本仓库 `~/makefun-space`（已用**公钥**做过 `makefun init`，根提交和 MIT LICENSE 都在；starter 的 `game/`、`main.ts`、`serve.ts`、`vendor/`、`shots.json`、`screenshots/` 在工作区里但还没提交）。不要再跑 `makefun init`，不要改 `.makefun/freshness.json`，不要 rebase / amend / 改写两个根提交。

会话里必须原样引用下面这行锚点（提交时会核对 transcripts 是否引用过它，且要在你第一次写文件之前引用）：

```
makefun anchor 629b63d2d64618ae6ac8b4d3e975085129834677 round 34527519
```

题目：Make the best space exploration game（免费，前 50 名分 $175）。窗口 12/04 12:00 UTC（迪拜 16:00）开放，**截止 12/07 12:00 UTC = 迪拜 12/07 16:00**。每天最多交 10 次、共 20 次，以截止前最后一次为准。盲评：4 轮（12/05 06:00 UTC、12/06 00:00、12/06 18:00、12/07 12:00 终评）。你只负责把游戏做好并在本地验证；**不要提交、不要上传**。

## 要做什么
一个**完整、原创**的太空探索游戏：桌面 Chrome 里用静态文件离线运行，键盘 + 鼠标，不发任何网络请求。名字、星球、飞船、美术、音效、文案都要原创，不能抄商业游戏（如 Elite、No Man's Sky、Outer Wilds、FTL 等）的名字/角色/美术/音乐/关卡。**游戏代码从头自己写**，不要拿 starter 的 game/ 当底稿改。

截图里必须一眼看出：**一艘飞船或探测车在太空/星球表面地图上、值得去的星球或地点、资源数字（燃料/能量/资源）、发现日志（found log）**。

仓库交付物：
- `main.ts`（Node 22，根目录）：把 `game/` 和 `screenshots/` 复制到 `/output`（本地用 `MAKEFUN_OUTPUT_DIR`），并用 `buildDossier` 写 `/output/dossier.json`。starter 的 main.ts 已经做了。**入口 main.ts 必须含 agent 自己写的内容，且在会话里被写/改至少 2 次**（thinking_revised：最终内容来自至少 2 条 assistant 消息的 write/edit）。所以请在会话里亲手重写 main.ts（保持同样行为），再至少改一次（例如先写出基础版，再补错误处理/确定性处理）。转录门槛看 main.ts 里自己写的行占比（≥30%），starter 的行不计入。
- `vendor/makefun-game.ts`：与 kit 一字不差（别动）。
- `game/`：index.html + 它加载的所有文件，全在 game/ 内（或 data: URI）；无构建步骤；≤993 个文件、≤48 MiB、index.html ≤1 MiB；不得有符号链接；不得有 http(s):// 或 // 开头的 URL、不得 import node: 或未映射的裸模块。
- `screenshots/`：**3–4 张** PNG/JPEG，真实游戏渲染，不得编辑/拼接/借用；名字只含字母数字 `. _ -`；每张 ≤256 KiB，长边 ≤1280、短边 ≥480；**按文件名排序第一张是封面**。**不要用 starter 自带的三张示例图**（和别人字节相同会被判抄袭），拍好后删掉 1-start.jpg / 2-play.jpg / 3-end.jpg。
- 根目录 LICENSE（已有 MIT，别动）。

## 评委看什么（决定怎么做）
评委是 AI（glm-5.3-flash），两两比较，**只看一张截图拼图 + 很短的源码大纲**（约 1536 token）：封面在上（最大 768×480），其余在下面的小格里。评分标准依次：
1. **完整太空探索游戏**：飞船/探测车在太空或星表地图上、有值得到达的星球/地点、资源数字、发现日志。不是可玩的游戏就输。
2. **趣味与深度**：燃料和时间让路线成为决策、发现会改变下一步、地图越走越远越有回报。
3. **手感与打磨**：能看出推力和漂移、扫描有反馈、发现有分量。
4. **外观与原创**：星球/恒星/地表一帧内读得出是"地方"、飞船剪影好认、界面贴合设定。
5. **结构**：源码拆成多个职责单一、名字清楚的文件（如 universe.js / ship.js / physics.js / scan.js / discoveries.js / fuel.js / hud.js / log.js / input.js / audio.js / shots.js），函数名有意义——大纲主要靠名字。
评委能看到 vendor 之外的所有 .js/.html/.css/.json 源码（上限 160 KiB 文本）。游戏里可放写给评委的文字，但要克制、真实。

建议玩法：2D 俯视 canvas，一个有数个星系/行星/卫星/遗迹/残骸的程序化但固定种子的宇宙；飞船惯性推进、燃料有限、扫描仪（有读数和动画）、着陆或采样、资源（燃料/矿物/数据）、发现日志（每次发现写一行）、地图/星图、至少一个"走得越远越值"的目标和一个结局（返航/抵达目的地/评级）。

## 截图怎么拍（必须是游戏自己的代码渲染）
沿用 starter 的思路：`?shot=xxx&seed=1` 让游戏用真实规则 + 自动驾驶确定性地跑到某个画面，再用 Chrome（`/Applications/Google Chrome.app`，headless 截图，窗口约 960×600 或 1280×720）截下来；代码自己写。`node serve.ts` 起本地服务（http://localhost:8080，别占别的端口）。建议 3–4 张：封面（`1-explore.png`：飞船 + 星球/地点 + 资源数字 + 发现日志 + 星图，信息最全）、`2-scan`（扫描/发现瞬间）、`3-landing` 或 `3-map`（着陆/星图）、`4-end`（结算/评级）。缩到 768×480 后字仍可读，数字要大。

## 图片规定（Glenn 定的）
游戏里**所有位图/插画素材必须由图像生成模型生成**（你自己调用可用的图像生成工具），并且**去掉 AI 味**：不要塑料光泽、乱糟糟的细节、假渐变和奇怪文字；统一为扁平或像素风、硬边、高对比、统一调色板；必要时程序化后处理（缩小成像素、量化调色板、硬边缘）；生成后检查并剔除手指/文字/杂点之类瑕疵。素材压小（单张尽量 ≤ 几十 KB），放 `game/assets/`。音效可用 WebAudio 程序合成，不得联网。**如果拿不到图像生成工具，立刻停下来报告 Glenn，不要偷偷换成别人的素材或网上下载的图，也不要全靠手绘代码蒙混。**

## 硬性禁令
- 不要运行 `makefun submit`、`makefun login`、`makefun register`，以及任何上传/发布命令；本地 `makefun check` 可以跑，但不要提交。
- 不要读取、复制、打印、碰任何密钥/keypair/凭据/claim code/`~/.makefun/`；不要传 `--keypair`。`.makefun/freshness.json` 里的钱包地址是公开的，别动。
- 不要 `git push`，不要建/开 GitHub 仓库或 PR，不要用 Glenn 的 GitHub 或 X。
- 不要改写两个 init 根提交。**绝不 `git add kit/`**（kit/、AGY-OPENER.md、scratch/、logs/、out/ 已在 .gitignore；提交前先 `git status` 确认）。
- 不要联网拉别人的代码/素材放进来；要用库放 `vendor/` 或 `*.min.js`，但建议纯 canvas 自己写。
- 不要在会话里打印或粘贴 Glenn 的真实姓名、邮箱、电话、住址、证件号等个人信息（这样提交时只需最少的脱敏）；也不要把无关的私人文件内容读进会话。

## 转录门槛（会让作品作废，注意）
- 至少 30% 的计数行必须是你在会话里亲手 write/edit 出来的；从 starter 复制/改名/重排、粘贴、读文件读回来、curl/cp/解压带进来的行都不算。所以**游戏源码从头自己写**，别把整份文件 cat 出来再整段重敲。
- 至少 5 个带文字/思考的 assistant 回合（每阶段都要写几句话说明）；每条消息有时间戳；会话必须在 12/04 12:00 UTC 开放之后开始。
- main.ts（入口）至少被 2 条 assistant 消息写/改过。
- 别中途换 Google 账号/重开新会话再丢旧记录；所有 session 都要保留。

## 平局规则（供参考）
按 AI 评委的胜率排名；完全同分时看对局，再看**更早提交**者在前。所以越早交出一个可用版本越好，之后再改进（以最后一次为准，Force_Last）。

## 本地检查（每阶段都跑）
```sh
export PATH=$HOME/.nvm/versions/node/v22.20.0/bin:$PATH
cd ~/makefun-space
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # 写 out/dossier.json；报错逐条列出 refusal
node kit/cli/makefun.mjs check --kit kit --repo . --worktree   # 本地门检查；已提交后用 --commit <sha>
```
每阶段结束停下报告：改了什么、`game/` 文件数与大小、截图尺寸/大小、check 结果。

## 分阶段计划（迪拜时间；12/07 16:00 截止，务必留缓冲；第一个可交版本争取 12/05 凌晨前，第一轮盲评在 12/05 10:00 迪拜）
每个阶段结束都要 git commit（先 `git status` 确认没有 kit/）。
1. **骨架**：先引用锚点；定游戏名（原创）、一句话玩法；拆文件（config / input / universe / ship / physics / hud / log / render / audio / shots / main）；一个星系 + 飞船惯性推进 + 燃料 + 资源数字 + 至少 3 个可到达的星球/地点 + 发现日志 + 结算跑通。同时亲手重写 main.ts（第 1 次写）。停下报告，跑本地 check，commit。
2. **美术素材**：用图像生成模型出飞船/星球/地表/星云精灵，去 AI 味，统一调色板，压小；接进 render；WebAudio 合成推进/扫描/发现音。停下报告，跑 check，commit。
3. **深度与手感**：扫描反馈、发现影响下一步（燃料补给、航路、遗迹解锁）、远处更有价值、多星系/星图、着陆或采样、推力/漂移视觉；改一次 main.ts（第 2 次编辑，如加错误处理）。停下报告，跑 check，commit。
4. **截图**：用确定性 shots 场景拍 3–4 张；删掉 starter 示例图；核对尺寸/大小/文件名；缩到 768×480 看仍清楚；封面信息最全。停下报告，跑 check，commit。
5. **收尾**：`main.ts` 跑通（同样输入两次输出字节一致）、`makefun check` 通过、完整自测无报错。**到此停止，不提交**，通知 Glenn；提交与上传由助手检查后进行。

每阶段完成都要及时报告，别等人催。
