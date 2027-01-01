# Git 与 GitHub 零基础实践手册

> 目标：把 `gpa-calculator`（绩点计算器）从你电脑里的一个文件夹，变成 GitHub 上的一个公开仓库，再变成一个能用手机访问的网页。
>
> 适合：完全没写过 Git 命令、但已经大致知道 GitHub 是什么的同学。
>
> 方式：跟着做。每章末尾都有 ✅ 检查点，确认通过再往下走。

---

## 0. 先看路线图

不用一口气学完。建议分三次，每次 40 分钟左右：

| 时间 | 做什么 | 对应章节 | 完成后你会 |
| --- | --- | --- | --- |
| 第 1 次 | 装好并配置 Git，在本地做第一次提交 | 第 1–3 章 | 拥有一个带提交历史的本地仓库 |
| 第 2 次 | 把仓库推到 GitHub，学会日常更新 | 第 4–5 章 | 别人打开链接就能看到你的项目 |
| 第 3 次 | 发布 GitHub Pages，体验分支、PR、Issue | 第 6–8 章 | 拥有一个在线可用的作品和完整协作流程经验 |

> 手册里的命令，一行一行复制执行即可。以 `#` 开头的行是注释，**不要输入**。
> 看到 `<你的用户名>` 这样的尖括号，要替换成你自己的内容，尖括号本身不要保留。

> **你的专属信息（已经全部就绪）**
>
> - GitHub 用户名：`Sch-code-blip`
> - 仓库地址：<https://github.com/Sch-code-blip/gpa-calculator>（已创建并推送）
> - 在线地址：<https://sch-code-blip.github.io/gpa-calculator/>（GitHub Pages 已开启）
> - Git 已安装，`user.name` / `user.email` 已配置；本地仓库已有 4 次提交（功能 → 测试 → 文档 → 资源清单），`origin` 已关联，`main` 已跟踪 `origin/main`
> - 所以：第 2–4 章和第 6 章可以作为「核对 / 理解」来读；想亲手从零走一遍完整流程，建议新建一个练习仓库（例如 `git-practice`），或者直接从第 5 章开始，在 `gpa-calculator` 上练习日常更新、分支、PR、Issue
>
> 下面命令里出现的「你的GitHub用户名」，都换成 `Sch-code-blip` 即可。

配套材料：

- [`练习任务清单.md`](练习任务清单.md)：13 个带验收标准的练习，可以照着打卡
- [`项目代码导读.md`](项目代码导读.md)：读懂这个项目的代码，再做 3 个小改动
- [`学习资源与练手项目.md`](学习资源与练手项目.md)：GitHub 上的新手教程、小项目与四周学习计划

---

## 1. 先搞懂三件事（10 分钟）

### 1.1 Git 和 GitHub 的区别

把写代码想象成写作业：

- **Git** 是装在你电脑里的「自动存档 + 时光机」。它记录每次修改：谁在什么时候改了哪一行、为什么改。你可以随时回到任何一个存档点。
- **GitHub** 是一个网站，用来存放 Git 仓库、展示你的作品，还能和别人协作。没有 GitHub，Git 也能用；没有 Git，GitHub 就没有意义。

一句话：**Git 是工具，GitHub 是网站。**

### 1.2 四个区域

Git 把文件分成四个地方，命令就是让文件在这些地方之间移动：

```text
工作区            暂存区             本地仓库           远程仓库
(你正在改的      (准备进入下一次     (已经存档的        (GitHub 上的
 文件夹)          提交的改动)         历史记录)          云端备份)
   │                │                  │                  │
   │   git add      │                  │                  │
   ├───────────────▶│                  │                  │
   │                │   git commit     │                  │
   │                ├─────────────────▶│                  │
   │                │                  │   git push       │
   │                │                  ├─────────────────▶│
   │                │                  │◀─────────────────┤
   │                │                  │   git pull       │
```

- `git add`：把改动放进「待提交」的箱子（暂存区）
- `git commit`：把这箱改动封箱，存进本地仓库，生成一个存档点
- `git push`：把本地仓库的新存档上传到 GitHub
- `git pull`：把 GitHub 上的新存档拉回本地

### 1.3 常用名词卡

| 名词 | 意思 |
| --- | --- |
| 仓库（Repository / repo） | 一个被 Git 管理的项目文件夹，包含全部历史记录 |
| 提交（Commit） | 一个存档点，有唯一编号、作者、时间、说明文字 |
| 分支（Branch） | 从某个存档点分出来的一条「平行时间线」，用来做实验或新功能 |
| main | 默认的主分支，通常放稳定可用的代码 |
| 远程（Remote） | 指 GitHub 上的那个仓库，默认名字叫 `origin` |
| 克隆（Clone） | 把远程仓库完整复制到本地 |
| 拉取（Pull） | 把远程的新提交下载并合并到当前分支 |
| 推送（Push） | 把本地的新提交上传到远程 |
| 合并（Merge） | 把一条分支的改动并入另一条分支 |
| Pull Request（PR） | GitHub 上的「合并请求」：我改好了，请把这条分支合并进 main，顺便请人看看 |
| Issue | 仓库里的「任务单 / 问题单」，用来记录 bug、需求、待办 |
| .gitignore | 告诉 Git 哪些文件不用管（比如日志、依赖目录） |
| README.md | 仓库首页自动展示的说明文件，相当于项目封面 |
| GitHub Pages | GitHub 免费提供的静态网站托管服务，可以把仓库变成网页 |

> 小实验（可选）：把上面的「四区域图」用手抄一遍，比看十遍都有用。考试不考，但以后遇到问题你会知道该看哪一步。

---

## 2. 一次性准备（10–15 分钟）

> 下面大部分操作只需要做一次，以后不用重复。

### 2.1 GitHub 账号

如果你已经有账号，跳到 2.2。

1. 打开 <https://github.com>，点 **Sign up**。
2. 按提示填邮箱、密码、用户名（用户名会出现在你的主页链接里，例如 `github.com/你的用户名`，只能用字母、数字、连字符）。
3. 验证邮箱。注册完成后，建议先设置头像和昵称（在 **Settings → Public profile**），以后你的贡献记录会显示这些信息。

> 用户名和邮箱请记在安全的地方。下面会用到「用户名」和「提交邮箱」。

### 2.2 安装 Git（本机已经装好，可跳过）

在终端运行：

```powershell
git --version
```

如果看到类似 `git version 2.56.x.windows.x` 的字样，说明装好了。

如果提示「无法将 git 项识别为……」，需要安装 Git for Windows：

- 用 winget（推荐）：在终端执行 `winget install --id Git.Git -e --source winget`
- 或者到 <https://git-scm.com/download/win> 下载安装包，一路点 Next 用默认选项即可

安装后**关闭并重新打开终端**，再运行 `git --version` 确认。

### 2.3 配置你的身份

Git 每次提交都会记录作者，所以要先告诉它你是谁。你的本机已经按下面的值配置好了：

```powershell
git config --global user.name "Sch-code-blip"
git config --global user.email "chenghaoshi67@gmail.com"
```

> 以后换了 GitHub 账号，把引号里的内容换成新的用户名和邮箱即可；只对当前项目生效就去掉 `--global`。
>
> **以后想换提交邮箱？**
>
> 可以用 GitHub 提供的「隐私邮箱」，既能把提交关联到你的账号，又不会暴露真实邮箱：
>
> 1. 打开 GitHub → 右上角头像 → **Settings** → 左侧 **Emails**
> 2. 勾选 **Keep my email addresses private**
> 3. 页面上会显示一个类似 `12345678+你的用户名@users.noreply.github.com` 的地址，复制它，填到 `user.email` 里
>
> 用注册邮箱提交同样会关联到账号，普通个人项目不用太纠结。

再运行下面的命令检查：

```powershell
git config --global --list
```

能看到 `user.name=...` 和 `user.email=...` 就对了。

> `--global` 表示「这台电脑上所有项目都生效」。如果只想对当前项目生效，去掉 `--global`，在项目文件夹里设置即可（教程后面统一用 `--global`）。

### 2.4 学会打开终端，并进入项目文件夹

Git 命令需要在终端里执行。Windows 上推荐两种方式：

**方式 A：在文件夹里直接打开（最简单）**

1. 打开「文件资源管理器」，进入 `gpa-calculator` 文件夹。
2. 在地址栏里输入 `powershell`，按回车。会弹出一个蓝色的终端窗口，当前目录就是项目文件夹。
3. 或者：右键文件夹空白处 → **在终端中打开**（Windows 11 自带；如果没有这个菜单，用上面的地址栏方法）。

**方式 B：用 VS Code（写代码更舒服）**

1. 打开 VS Code → **文件 → 打开文件夹** → 选择 `gpa-calculator`。
2. 菜单栏 **终端 → 新建终端**，下方会弹出终端，当前目录就是项目文件夹。
3. 以后改文件、敲命令都在同一个窗口里完成。

**验证当前目录**（PowerShell 里执行）：

```powershell
Get-Location
```

输出里应该能看到 `...\gpa-calculator`。如果不在这个目录，先 `cd` 过去。**你的项目实际位置是：**

```powershell
cd "C:\Users\Administrator\Documents\deepseek-harness\default-workspace\gpa-calculator"
```

> 提示：如果你把项目移到了别的位置，路径以实际位置为准。路径里有空格时，要用英文双引号包起来。另外，Git 刚装好，**之前开着的终端要关掉重开**，新终端才能识别 `git` 命令。

✅ **检查点 2**：`git --version` 有版本号；`git config --global --list` 能看到你的名字和邮箱。

---

## 3. 第一次本地提交（15–20 分钟）

> 这一章全部在 `gpa-calculator` 文件夹里完成。打开终端，确认 `Get-Location` 显示的是项目目录。
>
> **你的情况**：`gpa-calculator` 已经完成提交并推送到 GitHub（4 次提交：功能 → 测试 → 文档 → 资源清单）。这一章建议当作「读懂已有历史」的复习：在终端执行 `git log --oneline`、`git show --stat HEAD` 看看每次提交包含什么；想亲手做一次 add/commit，就改一句 README 后按第 5 章走一遍。想完整从 `git init` 开始，建议新建一个练习仓库。

### 3.1 初始化仓库

```powershell
git init
```

执行后，文件夹里会多出一个隐藏的 `.git` 文件夹——这就是 Git 的「存档柜」。**不要手动删改它**。

> 从这一刻起，这个文件夹就是一个 Git 仓库了。
>
> 顺便记一下：`git init` 只需要做一次。
>
> **你的情况**：`gpa-calculator` 已经初始化并提交过了，所以这一步只作为知识了解；在新建的练习仓库里才需要执行 `git init`。

### 3.2 看看当前状态

```powershell
git status
```

刚 `git init` 后，你会看到一堆红色的文件名，提示 `Untracked files`（未跟踪文件）——意思是 Git 还不认识这些新文件。这是正常的。

> **你的情况**：仓库已经提交完成，所以 `git status` 会显示 `nothing to commit, working tree clean`（干净）。如果你在练习仓库里刚 `git init`，才会看到红色未跟踪文件。
>
> `git status` 是你以后最常用的命令。**任何时候不知道发生了什么，先敲它。**

### 3.3 第一次提交

这次先提交项目代码、样式、图标和预览图。先把它们放进「箱子」：

```powershell
git add .gitignore assets css docs index.html js package.json
```

> 也可以 `git add .` 一次性添加当前目录所有改动。这里分开写，是为了让你看清楚「到底把哪些文件放进了暂存区」。

再确认一下要提交的内容：

```powershell
git status
```

这时文件名应该变成了绿色的 `Changes to be committed`。如果发现漏了文件或不想要的文件，可以：

```powershell
git restore --staged 文件名
```

把它从暂存区撤下来（文件本身的修改不会丢）。

确认无误后，封箱存档：

```powershell
git commit -m "feat: 完成绩点计算器核心功能"
```

解释一下 `-m` 后面那句话：

- `feat:` 表示「新增功能」，是一种常见的提交类型前缀
- 后面的中文是说明这次提交做了什么

测试单独作为一次提交（这样以后想单独看「测试是怎么加的」就很清楚）：

```powershell
git add tests
git commit -m "test: 添加 23 条绩点计算测试"
```

再提交项目说明文档：

```powershell
git add README.md LICENSE 学习手册
git commit -m "docs: 添加项目说明与 Git/GitHub 学习手册"
```

查看历史：

```powershell
git log --oneline
```

应该能看到三条记录，每行开头是一串字母数字（提交编号），后面是提交说明。至少现在你有三个存档点了。

> **你的仓库里**：下面这 4 次提交已经由助手替你完成，`git log --oneline` 会看到类似（编号会不同）：
>
> ```text
> xxxxxxx docs: 添加新手学习资源与练手项目清单
> xxxxxxx docs: 添加项目说明与 Git/GitHub 学习手册
> xxxxxxx test: 添加 23 条绩点计算测试
> xxxxxxx feat: 完成绩点计算器核心功能
> ```
>
> 你可以用 `git show --stat xxxxxxx` 查看某次提交改了哪些文件，用 `git show xxxxxxx -- js/gpa.js` 看具体改动。

### 3.4 提交说明怎么写

不用背格式，记住「**动词 + 做了什么**」就够了。常见类型：

| 前缀 | 用于 | 例子 |
| --- | --- | --- |
| `feat:` | 新功能 | `feat: 添加目标绩点提示` |
| `fix:` | 修 bug | `fix: 修复空成绩被当成 0 分的问题` |
| `docs:` | 文档 | `docs: 更新 README 使用说明` |
| `style:` | 只改格式/样式，不改逻辑 | `style: 调整手机端按钮间距` |
| `test:` | 测试相关 | `test: 补充 4.0 规则边界测试` |
| `refactor:` | 重构，不改变行为 | `refactor: 拆分计算与渲染逻辑` |
| `chore:` | 杂项 | `chore: 更新 .gitignore` |

为什么要写清楚？因为三个月后的你（以及看仓库的人）要靠这些记录理解「当时为什么改」。

### 3.5 体验时光机：撤销一次修改（可选但强烈推荐）

故意改坏一点东西，再恢复：

```powershell
# 在 README.md 最后随便加一行错别字，然后：
git status
git diff
```

`git diff` 会显示你改了什么（绿色是新增，红色是删除）。确认改坏了，就撤销：

```powershell
git restore README.md
```

再 `git status`，会发现工作区干净了。

> - `git restore 文件名`：撤销**还没提交**的修改
> - `git restore --staged 文件名`：只把文件移出暂存区，修改还在
> - **不要**随便用 `git reset --hard`：它会清除所有未提交的修改，新手容易误伤

✅ **检查点 3**：`git log --oneline` 至少有 2 条记录；`git status` 显示 `nothing to commit, working tree clean`。

---

## 4. 推送到 GitHub（20–30 分钟）

现在把本地仓库连到 GitHub。

> **你的情况**：仓库已经创建并推送过了，`origin` 也已关联。这一章可以当作复习；想亲手从零操作，建议新建一个练习仓库（比如 `git-practice`），按下面步骤走一遍。

### 4.1 在 GitHub 上新建仓库

1. 打开 <https://github.com/new>（或者右上角 **+** → **New repository**）
2. **Repository name** 填：`gpa-calculator`
3. **Description** 可以填：`一个零依赖的大学绩点计算器网页`
4. 选择 **Public**（公开，Pages 免费版需要公开仓库）
5. **不要勾选** Add a README file、Add .gitignore、Choose a license —— 我们的项目里已经有了
6. 点 **Create repository**

> 为什么不要勾选 README / .gitignore / LICENSE？
> 因为勾选后 GitHub 会远程生成一次提交，你的本地仓库和远程仓库就各自有「独立的历史」，第一次推送会多一步合并。新手按本教程「远程保持空仓库」最省事。
>
> **你的仓库已经建好**，不用重复建；想重新体验可以给练习仓库起别的名字。

创建完成后，页面会显示一段「…or push an existing repository from the command line」的提示。不用抄它的全部命令，按下面两步来。

### 4.2 关联远程仓库并推送

先回到终端（确认还在 `gpa-calculator` 目录）：

```powershell
git branch -M main
```

把当前分支改名为 `main`，和 GitHub 默认分支保持一致。

```powershell
git remote add origin https://github.com/Sch-code-blip/gpa-calculator.git
```

告诉本地仓库：远程仓库叫 `origin`，地址在这里。（如果你换过 GitHub 用户名，把地址里的 `Sch-code-blip` 换成你自己的。）

> **你的仓库已经关联过 `origin`**，所以再执行 `git remote add` 会报 `remote origin already exists` —— 这是正常的。直接跳过，用下面的 `git remote -v` 核对即可；以后想改地址用 `git remote set-url origin 新地址`。

```powershell
git remote -v
```

检查一下，能看到 `origin` 的地址就对了。

```powershell
git push -u origin main
```

这会把本地 `main` 分支推送到远程的 `origin`，`-u` 表示以后直接敲 `git push` 就行，不用再写 `-u origin main`。

**第一次推送会触发登录**：桌面会弹出 Git Credential Manager 窗口，点 **Sign in with your browser**，在浏览器里登录 GitHub 并点击授权。授权成功后，推送会自动完成。

如果终端里出现 `Writing objects: 100%` 然后 `main -> main`，就是成功了。

> **你的仓库**已经推送成功：现在执行 `git push` 会显示 `Everything up-to-date`（没有新提交可推），说明本地和远程已经同步。

回到 GitHub 仓库页面刷新：应该能看到所有文件，首页自动显示 README 和预览图，点 **Commits** 能看到多次提交记录。

> **登录失败怎么办？**
>
> 1. 先确认网络能正常打开 github.com；关掉终端重试一次。
> 2. 如果浏览器弹窗没有出现或被拦截，可以改用 Personal Access Token（PAT）当密码：
>    - GitHub 右上角头像 → **Settings** → 最底部 **Developer settings** → **Personal access tokens** → **Tokens (classic)** → **Generate new token (classic)**
>    - 备注写 `gpa-calculator`，有效期选 30 天，勾选 **repo** 权限，点底部 Generate
>    - 复制生成的 token（只显示一次，离开页面就看不到了）
>    - 再次执行 `git push` 时，用户名填 GitHub 用户名，密码处粘贴 token
>    - **token 等于密码**：不要发给别人，不要写进代码或截图里；练习结束后可以在同一个页面删除它
> 3. 如果报 `OpenSSL SSL_read: Connection was reset` 或一直卡住，通常是网络问题，见第 9 章。

### 4.3 成功后，认识一下远程

```powershell
git remote -v
git branch -vv
git log --oneline -3
```

`git branch -vv` 里看到 `main ... [origin/main]`，说明本地和远程已经关联。

✅ **检查点 4**：浏览器打开 `https://github.com/Sch-code-blip/gpa-calculator`，能看到项目文件、README、预览图，Commits 页有记录。

---

## 5. 日常更新：修改 → 提交 → 推送（10 分钟）

以后每次改项目，都重复这三步。

先在 GitHub 网页上做一个小改动，体验「网页直接编辑」：

1. 打开仓库首页，点 README 右上角的 **✏️ 编辑**。
2. 在「学习手册」那一节前面加一行，例如：
   `> 这个项目正在持续学习中，欢迎提 Issue 一起改进。`
3. 点 **Commit changes...** → 在弹窗里写说明：`docs: 在 README 中添加学习说明` → 点 **Commit changes**。

现在远程仓库比本地多了一个提交。回到终端，把远程的变化拉回来：

```powershell
git pull
```

再查看历史：

```powershell
git log --oneline -3
```

你会看到刚才网页上的提交出现在本地。

然后体验本地修改的完整流程：

1. 用 VS Code 或其他编辑器打开 `README.md`，把「在线体验」那一行改成你的真实链接（部署 Pages 后再改也可以）。
2. 回到终端，依次执行：

```powershell
git status
git diff
git add README.md
git commit -m "docs: 更新项目在线体验链接"
git push
```

刷新 GitHub 页面，确认改动已经出现。

> **为什么先 `git pull` 再开始改？**
> 如果远程有新提交而本地没有，直接 push 会被拒绝（`rejected`）。养成「**开工前先 pull，收工后 push**」的习惯，能避免绝大多数冲突。

✅ **检查点 5**：你完成了至少一次「网页改 + 本地 pull」和一次「本地改 + commit + push」。

---

## 6. 发布上线：GitHub Pages（10 分钟）

GitHub Pages 可以把仓库里的静态网页直接托管成一个网站。我们的项目没有后端、没有构建步骤，首页就是根目录的 `index.html`，非常适合。

> **你的项目已经开启 Pages**，可以直接打开 <https://sch-code-blip.github.io/gpa-calculator/> 验证；下面的步骤可以当作复习，或者到 **Settings → Pages** 里看看设置长什么样。之后每次 `git push` 到 `main`，Pages 会自动重新部署（通常几十秒到几分钟）。

1. 打开 GitHub 仓库 → 顶部 **Settings**
2. 左侧菜单 **Pages**
3. **Build and deployment** 下：
   - **Source** 选择 **Deploy from a branch**
   - **Branch** 选择 `main`，目录选择 `/ (root)`，点 **Save**
4. 等待 1–3 分钟，刷新这个设置页面，顶部会出现：
   `Your site is live at https://sch-code-blip.github.io/gpa-calculator/`
5. 打开链接，手机也试试。

> 如果第一次打开显示 404，先等 2 分钟刷新；还不行检查：
> - Pages 设置里的分支是不是 `main`、目录是不是 `/ (root)`
> - 仓库是不是 Public
> - 根目录下有没有 `index.html`（注意大小写）
> - 新推送后，Pages 自动重新部署通常需要几十秒到几分钟

部署成功后，把 README 的「在线体验」改成真实链接：

```powershell
git add README.md
git commit -m "docs: 填写 GitHub Pages 在线地址"
git push
```

✅ **检查点 6**：用手机流量（不连校园网）打开 `https://sch-code-blip.github.io/gpa-calculator/`，能正常计算绩点。

---

## 7. 分支与 Pull Request（20 分钟）

### 7.1 为什么要用分支

`main` 分支上的代码应该是「随时可用」的。如果你想做一个新功能，直接改 `main` 万一改坏了，线上页面就挂了。

分支就像游戏里的「副本」：在副本里随便试，试好了再合并回主线。团队协作时，PR 还能让别人审查你的代码。

### 7.2 练习：用分支改一段文案

我们做一个很小的改动：在页面标题下方加一句学习提示（或者改 README 里的一句话，效果一样）。

**第 1 步：创建并切换到新分支**

```powershell
git switch -c docs/add-study-tip
```

`-c` 表示 create。分支名 `docs/add-study-tip` 是「类型/简短描述」的常见命名方式。

**第 2 步：改文件**

用编辑器打开 `README.md`，在开头引用块下面加一句：

```markdown
> 这是我的第一个 Git / GitHub 练习项目，正在学习中。
```

保存。回到终端：

```powershell
git status
git diff
```

**第 3 步：提交并推送这条分支**

```powershell
git add README.md
git commit -m "docs: 在 README 中补充学习说明"
git push -u origin docs/add-study-tip
```

**第 4 步：在 GitHub 上开 PR**

1. 打开仓库页面，顶部会出现黄色提示条：`docs/add-study-tip had recent pushes`，点 **Compare & pull request**
   （如果没有提示，点 **Pull requests** → **New pull request**，手动选择 `base: main` 和 `compare: docs/add-study-tip`）
2. 标题填：`docs: 在 README 中补充学习说明`
3. 描述里可以写：`在 README 开头补充学习说明，方便访客了解项目背景。`
4. 点 **Create pull request**
5. 在 **Files changed** 标签里看看自己改了什么（绿色是新增）
6. 点 **Merge pull request** → **Confirm merge** → 提示成功后点 **Delete branch**（删除远程的这条分支，本地还没删）

**第 5 步：本地同步**

```powershell
git switch main
git pull
git branch -d docs/add-study-tip
```

现在本地 `main` 已经包含刚才的改动了。

> 如果你在 GitHub 上删除了远程分支，本地执行 `git branch -d` 时可能提示「未完全合并」——先确认 `git pull` 成功，再用 `git branch -D docs/add-study-tip` 强制删除本地分支。

### 7.3 PR 里可以写什么

一份好的 PR 描述通常包含：

- **做了什么**：一两句话
- **为什么做**：解决了什么问题
- **怎么验证的**：例如「本地双击 index.html，示例数据（本校规则）GPA 为 4.36」「运行 `node --test tests/gpa.test.js` 全部通过」
- 如果关联 Issue：`Closes #1` 或 `Fixes #2`

✅ **检查点 7**：完成了一次「分支 → 修改 → 推送 → 开 PR → 合并 → 本地 pull」的完整流程；`git branch` 里只剩 `main`。

---

## 8. Issue：给项目留任务（10 分钟）

Issue 是仓库里的任务单 / 问题单，适合记录「以后想做什么」和「哪里出了问题」。

**练习：给自己提一个需求**

1. 打开仓库 → 顶部 **Issues** → **New issue**
2. 标题：`增加目标绩点提示`
3. 描述：
   ```markdown
   希望在成绩单卡片里加一个「目标 GPA」输入框，显示当前 GPA 与目标还差多少。

   - [ ] 输入目标绩点
   - [ ] 计算差值并显示提示
   - [ ] 补充测试
   ```
4. 点 **Submit new issue**，记下 Issue 编号（例如 `#1`）

然后把它和我们的小改动关联起来。随便改一处文档后提交，例如：

```powershell
git switch -c docs/mention-goal-issue
# 编辑 README，在「功能」列表里加一条：- 🎯 目标绩点提示（计划中，见 Issue #1）
git add README.md
git commit -m "docs: 补充目标绩点需求说明 (#1)"
git push -u origin docs/mention-goal-issue
```

到 GitHub 上为这条分支开 PR，在描述里写 `Closes #1`，然后合并。合并后回到 Issue 页面，会看到它被自动关闭，并显示关联的 PR 和提交。

> - commit 信息里写 `(#1)` 会把提交和 Issue 关联起来
> - PR 描述里写 `Closes #1` / `Fixes #1` 会在合并后自动关闭 Issue
> - Issue 不是「必须马上做」的待办，而是让想法和问题有地方沉淀

✅ **检查点 8**：创建了一个 Issue，并通过提交或 PR 关联，最终处于 Closed 状态。

---

## 9. 常见问题排查

遇到报错时：**先看最后一行**，再把完整报错复制给我或搜索引擎。下面按出现频率排列。

| 现象 | 原因 | 解决 |
| --- | --- | --- |
| `git : 无法将"git"项识别为...` | Git 没装好，或装完没重开终端 | 重开终端再试；检查 PATH；重新安装 Git（用默认选项） |
| `fatal: not a git repository` | 不在项目文件夹，或还没 `git init` | `Get-Location` 看目录；`cd` 到项目目录；没有 `.git` 就执行 `git init` |
| `error: src refspec main does not match any` | 还没 commit，或者分支还叫 `master` | 先 `git add` + `git commit`；再 `git branch -M main` |
| `fatal: remote origin already exists` | 已经添加过名为 origin 的远程 | `git remote set-url origin https://github.com/你的用户名/仓库名.git` |
| `fatal: repository not found` | 仓库地址写错 / 用户名写错 / 仓库没创建 | `git remote -v` 检查地址；在浏览器确认仓库存在 |
| `Authentication failed` / `Invalid username or password` | GitHub 不支持用账号密码推送；token 过期或输错 | 用浏览器弹窗登录；或重新生成 PAT 当密码；检查 `git config --global credential.helper` 是否为 `manager` |
| `Permission denied (publickey)` | 用了 SSH 地址但没配置 SSH key | 改用 HTTPS 地址；或按附录配置 SSH |
| `Updates were rejected because the remote contains work...` | 远程有你本地没有的新提交 | 先 `git pull`（必要时 `git pull --rebase`），再 `git push` |
| `fatal: refusing to merge unrelated histories` | 远程和本地各自独立 init 过 | 一般按本手册「远程空仓库」走不会遇到；确实需要时 `git pull origin main --allow-unrelated-histories` 然后解决冲突 |
| `OpenSSL SSL_read: Connection was reset` / `Failed to connect ... 443` / 一直卡在 `Writing objects` | 网络到 GitHub 不稳定 | 重试；切换网络（如手机热点）；检查代理软件；如使用代理，见下方「代理设置」 |
| `warning: LF will be replaced by CRLF` | Windows 换行符提示 | 无害，忽略 |
| 中文文件名在 `git status` 里显示成 `\346\226...` | Git 默认转义非 ASCII 文件名 | `git config --global core.quotepath false`（你的电脑已配置） |
| `git log` 里的中文提交说明显示成乱码 | 终端代码页不是 UTF-8 | 在 PowerShell 执行 `chcp 65001`，或改用 Windows Terminal / VS Code 内置终端；提交内容本身没坏，GitHub 网页上显示正常 |
| `git add .` 之后 `git status` 没变化 | 文件没保存 / `.gitignore` 忽略了 / 改的是别的目录 | 先保存；`git status --ignored` 看是否被忽略 |
| 弹窗登录反复出现 | 凭据没保存成功 | 检查 Git Credential Manager 是否安装；或使用 PAT；`git config --global credential.helper manager` |
| 推送了不该推送的文件（如密码、大文件） | 误提交 | 先 `git rm --cached 文件名` 并加入 `.gitignore`，commit 后推送；**如果泄露的是密码/token，立刻去对应网站作废或修改**（Git 历史里仍可能查到旧内容） |
| 文件超过 100MB 推不上去 | GitHub 单文件限制 100MB | 不要提交视频/大压缩包；加进 `.gitignore`；确实需要大文件时用 Git LFS（进阶） |

### 代理设置（仅当你确实在用代理软件）

```powershell
# 查看当前代理配置
git config --global --get http.proxy
git config --global --get https.proxy

# 设置代理（端口替换成你代理软件里显示的端口，例如 7890）
git config --global http.proxy http://127.0.0.1:7890
git config --global https.proxy http://127.0.0.1:7890

# 不想用了就取消
git config --global --unset http.proxy
git config --global --unset https.proxy
```

> 如果代理软件的端口不确定，打开代理软件的设置页查看「HTTP 代理端口」。

### 怎么取消一条卡住的命令

在终端里按 `Ctrl + C` 即可中止。不会损坏仓库（最多留下没推送成功的本地提交，重新 push 即可）。

### 想回到某个历史版本看看

```powershell
git log --oneline           # 找到目标提交的编号，例如 a1b2c3d
git show a1b2c3d            # 查看那次提交改了什么
git show a1b2c3d:README.md  # 查看那次提交时的 README 内容
```

> 不建议新手随意使用 `git reset --hard` 或 `git push --force`：它们会「改写历史」，可能丢代码、影响协作者。

### 备选：SSH 方式连接 GitHub（可选，遇到 HTTPS 网络问题时）

<details>
<summary>展开查看步骤</summary>

1. 生成密钥（一路回车即可，密码可留空）：
   ```powershell
   ssh-keygen -t ed25519 -C "你的邮箱"
   ```
2. 查看公钥内容并复制：
   ```powershell
   Get-Content "$env:USERPROFILE\.ssh\id_ed25519.pub"
   ```
3. 打开 GitHub → **Settings** → **SSH and GPG keys** → **New SSH key**，粘贴公钥，保存。
4. 把远程地址改成 SSH：
   ```powershell
   git remote set-url origin git@github.com:你的用户名/gpa-calculator.git
   ```
5. 测试：
   ```powershell
   ssh -T git@github.com
   ```
   看到 `Hi 用户名! You've successfully authenticated` 就成功了。

如果 `ssh` 的 22 端口被网络拦截，可以配置走 443 端口：在 `C:\Users\你的用户名\.ssh\config`（没有就新建）里写入：

```text
Host github.com
  HostName ssh.github.com
  Port 443
  User git
```

</details>

---

## 10. 命令速查表

| 命令 | 作用 | 什么时候用 |
| --- | --- | --- |
| `git init` | 把当前文件夹变成 Git 仓库 | 新项目开始时（一次） |
| `git status` | 查看当前状态 | **随时**，最常用 |
| `git diff` | 查看未暂存的改动 | 提交前确认改了什么 |
| `git add 文件名` / `git add .` | 把改动放进暂存区 | 提交前 |
| `git commit -m "说明"` | 提交，生成存档点 | 每完成一个小目标 |
| `git log --oneline` | 查看提交历史 | 想知道做过什么 |
| `git show 编号` | 查看某次提交的详情 | 回顾某次改动 |
| `git restore 文件名` | 撤销未提交的修改 | 改坏了想重来 |
| `git restore --staged 文件名` | 把文件移出暂存区 | 不小心 add 多了 |
| `git branch` | 查看本地分支 | 想知道自己在哪条分支 |
| `git switch -c 分支名` | 创建并切换到新分支 | 做新功能/实验 |
| `git switch 分支名` | 切换分支 | 回到 main 或切换任务 |
| `git merge 分支名` | 把某分支合并进当前分支 | 本地合并时 |
| `git remote -v` | 查看远程仓库地址 | 排查推送问题 |
| `git push` | 推送本地提交到远程 | 收工后 |
| `git pull` | 拉取远程新提交到本地 | 开工前 |
| `git clone 地址` | 克隆远程仓库到本地 | 换电脑、参与别人的项目 |
| `git remote add origin 地址` | 关联远程仓库 | 第一次推送前（一次） |
| `git remote set-url origin 地址` | 修改远程地址 | 地址写错/换方式 |
| `git branch -M main` | 把当前分支改名为 main | 第一次推送前（一次） |
| `git branch -d 分支名` | 删除已合并的本地分支 | PR 合并之后 |

> 忘了命令怎么写？在终端里输入 `git help 命令名`，或者直接问我。

---

## 11. 接下来学什么

你已经体验了 Git / GitHub 的核心流程，接下来可以按这个顺序继续：

1. **把项目真正变成「你的」**：默认规则 `school5` 已经按你的描述写好（60 分 = 1.5，95 分及以上满绩 5.0，中间线性）；请拿《学生手册》核对一遍，尤其是 60 分以下怎么记。还可以换配色、加你的真实课程、继续完善 README。每改一次就做一次 commit。
2. **补一点 JavaScript 基础**：变量、函数、数组、对象、DOM、事件，够你读懂 `app.js`。然后尝试给项目加一个小功能：
   - 目标 GPA 提示（见 Issue 练习）
   - 成绩排序 / 按必修、选修筛选
   - 导出成绩单为图片或 CSV
   - 深色模式
3. **学写测试**：先看 `tests/gpa.test.js` 怎么写的，然后每加一个规则或功能，就补一条测试。
4. **了解 GitHub Actions**：让每次 push 自动运行测试、自动部署 Pages。可以从 GitHub 官方模板开始改。
5. **学看英文文档**：遇到问题先查官方文档（[docs.github.com](https://docs.github.com)、[git-scm.com/doc](https://git-scm.com/doc)），再查中文教程。
6. **用 AI 的正确方式**（重要）：
   - 先自己描述需求、想思路，再让 AI 给建议
   - 让 AI **解释**代码和报错，而不是只给能复制的答案
   - 每次只改一个点，改完运行测试、刷新页面确认
   - 看不懂的改动不要提交；提交前用 `git diff` 检查

> 会使用 AI 不是「会复制粘贴」，而是**能判断它给的答案对不对**。Git 的提交历史和测试，就是你的判断工具。

> **资源去哪找？** 我整理了一份[学习资源与练手项目清单](学习资源与练手项目.md)：按「先做这 6 个 → 系统学 JS → 小项目 → 找更多 → 长期路线」分类，附四周计划和「举一反三」方法。建议先做完第 0 节的 6 个，再按里面的四周计划继续。

---

## 附录：术语表

| 术语 | 解释 |
| --- | --- |
| Repository | 仓库，Git 管理的一个项目文件夹 |
| Commit | 提交，一次存档点 |
| Branch | 分支，一条独立的开发线 |
| main / master | 主分支的常见名字，本手册统一用 main |
| origin | 远程仓库的默认别名 |
| HEAD | 当前所在提交的指针，通常指向当前分支的最新提交 |
| Working tree | 工作区，你正在编辑的文件 |
| Staging area / Index | 暂存区，准备提交的改动 |
| Merge conflict | 合并冲突，两条分支改了同一处，需要手动决定保留哪个 |
| Fork | 在 GitHub 上把别人的仓库复制到自己的账号下（参与开源时用） |
| Pull Request | 合并请求，请求把某条分支的改动合并进目标分支 |
| Issue | 任务单/问题单 |
| README | 项目说明，仓库首页自动展示 |
| .gitignore | 指定 Git 忽略的文件或目录 |
| GitHub Pages | GitHub 的免费静态网站托管 |
| PAT | Personal Access Token，个人访问令牌，可当密码用于 HTTPS 推送 |

---

**最后一句**：Git 的命令不多，真正难的是「每次都认真写提交说明、每次改完都验证」。把这份手册走完一遍，你已经超过大多数「听说过 GitHub」的同学了。遇到报错别慌，先 `git status`，再回来查第 9 章。
