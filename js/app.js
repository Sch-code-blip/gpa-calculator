/**
 * ============================================================================
 * app.js —— 绩点计算器的「页面交互」
 * ============================================================================
 *
 * gpa.js 只负责「算」，这个文件负责「和页面打交道」：
 *   1. 把课程数组渲染成表格；
 *   2. 监听输入框，实时更新每一行的绩点和右侧成绩单；
 *   3. 处理添加、删除、载入示例、清空、切换规则这些按钮/下拉框；
 *   4. 把数据存进 localStorage，刷新页面不丢失。
 *
 * 【数据是怎么流动的】
 *
 *   你在输入框里打字
 *        │ 触发 input 事件
 *        ▼
 *   onInput()：更新 state.courses 里对应那门课的数据
 *        │
 *        ▼
 *   updateSummary() 调用 GPA.computeSummary(courses, ruleId)
 *        │  （真正的计算都在 gpa.js 里）
 *        ▼
 *   把结果写进页面：GPA、加权平均分、总学分、进度条、提示语
 *        │
 *        ▼
 *   saveState()：写进 localStorage
 *
 * 【阅读顺序建议】
 *   先看「页面状态」和「本地存储」，再看「课程表格」，最后看「成绩单」。
 *   每个函数上方都写了「这个函数在干什么」，遇到看不懂的可以先看注释。
 *
 * 【一个小约定】
 *   state 里的 credit / score 保存的是输入框里的「原始字符串」
 *   （比如 '3'、'86'、''），而不是数字。这样用户输入到一半（比如只打了 '8'）
 *   时也能原样保存，不会丢内容；真正计算时再由 gpa.js 转成数字并校验。
 * ============================================================================
 */
(function () {
  'use strict';

  /** localStorage 的键名，也是数据格式的版本号；以后改格式时可以换成 v2 */
  const STORAGE_KEY = 'gpa-calculator-v1';

  /**
   * 先把页面上要用到的元素全部找到并缓存起来。
   * 这样后面不用反复写 document.getElementById，也避免 id 写错时到处改。
   * 这些 id 都在 index.html 里，可以对照着看。
   */
  const els = {
    ruleSelect: document.getElementById('rule-select'), // 规则下拉框
    ruleDesc: document.getElementById('rule-desc'), // 规则说明文字
    ruleTable: document.getElementById('rule-table'), // 分数段对照表
    tbody: document.getElementById('course-body'), // 课程表格的 tbody
    rowError: document.getElementById('row-error'), // 表格下方的错误提示
    gpaValue: document.getElementById('gpa-value'), // 大号 GPA 数字
    gpaScale: document.getElementById('gpa-scale'), // 「/ 5.0」
    gpaBarFill: document.getElementById('gpa-bar-fill'), // 进度条填充
    gpaMessage: document.getElementById('gpa-message'), // 鼓励语
    avgValue: document.getElementById('avg-value'), // 加权平均分
    creditsValue: document.getElementById('credits-value'), // 总学分
    countValue: document.getElementById('count-value'), // 计入课程数
    invalidNote: document.getElementById('invalid-note'), // 成绩单里的无效提示
    btnAdd: document.getElementById('btn-add'), // 添加课程
    btnSample: document.getElementById('btn-sample'), // 载入示例
    btnClear: document.getElementById('btn-clear') // 清空
  };

  /**
   * 页面状态：整个页面只需要记住两件事 —— 当前规则 + 课程列表。
   * 页面显示的一切都是从这个 state 算出来、渲染出来的。
   * 这种「数据驱动页面」的思路，比到处直接改 DOM 好维护得多。
   */
  const state = {
    ruleId: window.GPA.DEFAULT_RULE_ID,
    courses: []
  };

  /** 生成一个本地唯一的课程 id，用于在重新渲染时区分「哪一行是哪门课」 */
  let idCounter = 0;

  // ==========================================================================
  // 工具函数
  // ==========================================================================

  /** 用时间戳 + 自增序号生成 id，重复渲染也不会撞号 */
  function makeId() {
    idCounter += 1;
    return 'course-' + Date.now().toString(36) + '-' + idCounter;
  }

  /** 复制一份示例课程，并给每门课补上 id（每次调用都是新对象，互不影响） */
  function cloneSampleCourses() {
    return window.GPA.SAMPLE_COURSES.map(function (item) {
      return { id: makeId(), name: item.name, credit: item.credit, score: item.score };
    });
  }

  /** 安全地把值转成字符串：undefined / null 都变成 '' */
  function toText(value) {
    if (value === undefined || value === null) return '';
    return String(value);
  }

  // ==========================================================================
  // 本地存储：把课程和规则存进浏览器，刷新后自动恢复
  // ==========================================================================

  /**
   * 从 localStorage 读取上次的数据。
   * 如果没存过、JSON 坏了、或者结构不对，就退回示例数据。
   *
   * 读出来的数据都会被重新整理成「字符串字段 + 新 id」，
   * 这样即使旧数据里存的是数字，也不会影响页面输入框的显示。
   */
  function loadState() {
    let saved = null;

    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) saved = JSON.parse(raw);
    } catch (error) {
      // 读失败（数据损坏、隐私模式禁用存储等）：当作没有保存过
      saved = null;
    }

    if (saved && typeof saved === 'object' && Array.isArray(saved.courses)) {
      // 规则 id 不认识的话也用默认规则，防止页面进入未知状态
      state.ruleId = window.GPA.RULES[saved.ruleId] ? saved.ruleId : window.GPA.DEFAULT_RULE_ID;
      state.courses = saved.courses.map(function (item) {
        const course = item || {};
        return {
          id: makeId(),
          name: toText(course.name),
          credit: toText(course.credit),
          score: toText(course.score)
        };
      });
      return;
    }

    // 第一次打开（或本地数据损坏）：用示例数据，让页面看起来不那么空
    state.ruleId = window.GPA.DEFAULT_RULE_ID;
    state.courses = cloneSampleCourses();
  }

  /**
   * 把当前 state 保存进 localStorage。
   * 保存的只有「规则 id + 课程的三项原始输入」，不保存计算结果 ——
   * 结果是算出来的，每次打开重新算就行，没必要存。
   *
   * 用 try/catch 包起来：有些浏览器（如隐私模式）会禁止本地存储，
   * 这时只是不保存，计算和页面照常工作。
   */
  function saveState() {
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          version: 1,
          ruleId: state.ruleId,
          courses: state.courses.map(function (item) {
            return { name: item.name, credit: item.credit, score: item.score };
          })
        })
      );
    } catch (error) {
      // 浏览器禁用了本地存储：安静跳过即可，不影响使用
    }
  }

  // ==========================================================================
  // 规则选择区
  // ==========================================================================

  /**
   * 把 RULES 里的规则填充到下拉框里。
   * 以后在 gpa.js 里新增规则，这里会自动多出一个选项，不需要改这段代码。
   */
  function renderRuleOptions() {
    els.ruleSelect.textContent = ''; // 先清空，避免重复调用时出现重复选项

    Object.keys(window.GPA.RULES).forEach(function (key) {
      const rule = window.GPA.RULES[key];
      const option = document.createElement('option');
      option.value = key;
      option.textContent = rule.name;
      els.ruleSelect.appendChild(option);
    });

    els.ruleSelect.value = state.ruleId;
  }

  /**
   * 根据当前规则，更新说明文字和分数段对照表。
   * 对照表里的每一项都由 JS 动态创建，避免在 HTML 里写死一堆重复结构。
   */
  function renderRuleInfo() {
    const rule = window.GPA.RULES[state.ruleId];

    els.ruleDesc.textContent = rule.description;
    els.ruleTable.textContent = '';

    rule.table.forEach(function (row) {
      const item = document.createElement('div');
      item.className = 'rule-row';

      const range = document.createElement('span');
      range.className = 'rule-range';
      range.textContent = row.range;

      const arrow = document.createElement('span');
      arrow.className = 'rule-arrow';
      arrow.textContent = '→';
      arrow.setAttribute('aria-hidden', 'true'); // 只是装饰性符号，读屏软件可跳过

      const point = document.createElement('span');
      point.className = 'rule-point';
      point.textContent = row.point;

      item.appendChild(range);
      item.appendChild(arrow);
      item.appendChild(point);
      els.ruleTable.appendChild(item);
    });
  }

  // ==========================================================================
  // 课程表格
  // ==========================================================================

  /**
   * 让「一行」的显示和输入同步：
   *   - 输入有效：算出单科绩点并显示（保留两位小数）
   *   - 输入无效：绩点显示「—」，标红对应输入框和整行
   *
   * 这个函数只改这一行，不碰总成绩；总成绩由 updateSummary 负责。
   */
  function syncRowValidity(row, course) {
    const rule = window.GPA.RULES[state.ruleId];
    const info = window.GPA.parseCourseInput(course);
    const inputs = row._inputs; // createCourseRow 里缓存在行元素上的输入框引用

    // 整行是否标红（CSS 里 .is-invalid 会把绩点文字变红）
    row.classList.toggle('is-invalid', !info.valid);

    // 分别告诉浏览器哪个输入框有问题（CSS 用 [aria-invalid="true"] 标红）
    inputs.credit.setAttribute('aria-invalid', info.creditValid ? 'false' : 'true');
    inputs.score.setAttribute('aria-invalid', info.scoreValid ? 'false' : 'true');

    if (info.valid) {
      const point = window.GPA.round2(rule.pointOf(info.score));
      inputs.point.textContent = point.toFixed(2);
      inputs.point.classList.remove('is-empty');
      inputs.point.title = '这门课换算出的绩点';
    } else {
      inputs.point.textContent = '—';
      inputs.point.classList.add('is-empty');
      // 鼠标悬停在「—」上时，显示具体哪一项没填对
      inputs.point.title = info.errors.join('；');
    }
  }

  /**
   * 创建表格中的一行（一门课）。
   * 一行 = 课程名输入框 + 学分输入框 + 成绩输入框 + 单科绩点 + 删除按钮。
   *
   * 注意几个细节：
   *   - 输入框都是 type="number"，但取值永远是字符串，交给 gpa.js 去校验；
   *   - 每个输入框监听 input 事件，每敲一个字符都会走 onInput()；
   *   - 用 addEventListener 绑定事件，而不是在 HTML 里写 onclick；
   *   - 没有用 innerHTML 拼课程名，避免用户输入的内容被当成 HTML 执行。
   */
  function createCourseRow(course) {
    const row = document.createElement('tr');
    row.dataset.id = course.id; // 把 id 写到 data-id 属性上，之后可以按 id 找到这一行

    // ---- 课程名称 ----------------------------------------------------------
    const nameTd = document.createElement('td');
    const nameInput = document.createElement('input');
    nameInput.type = 'text';
    nameInput.className = 'cell-input name-input';
    nameInput.placeholder = '课程名称（选填）';
    nameInput.maxLength = 40;
    nameInput.autocomplete = 'off';
    nameInput.setAttribute('aria-label', '课程名称');
    nameInput.value = course.name;
    nameTd.appendChild(nameInput);

    // ---- 学分 --------------------------------------------------------------
    const creditTd = document.createElement('td');
    // 手机端布局会用 CSS 的 ::before 显示这个标签，所以需要 data-label
    creditTd.setAttribute('data-label', '学分');
    const creditInput = document.createElement('input');
    creditInput.type = 'number';
    creditInput.className = 'cell-input credit-input';
    creditInput.placeholder = '3';
    creditInput.min = '0';
    creditInput.max = '20';
    creditInput.step = '0.5';
    creditInput.inputMode = 'decimal'; // 手机上弹出带小数点的数字键盘
    creditInput.setAttribute('aria-label', '学分');
    creditInput.value = course.credit;
    creditTd.appendChild(creditInput);

    // ---- 成绩 --------------------------------------------------------------
    const scoreTd = document.createElement('td');
    scoreTd.setAttribute('data-label', '成绩');
    const scoreInput = document.createElement('input');
    scoreInput.type = 'number';
    scoreInput.className = 'cell-input score-input';
    scoreInput.placeholder = '85';
    scoreInput.min = '0';
    scoreInput.max = '100';
    scoreInput.step = '0.5';
    scoreInput.inputMode = 'decimal';
    scoreInput.setAttribute('aria-label', '成绩');
    scoreInput.value = course.score;
    scoreTd.appendChild(scoreInput);

    // ---- 单门课绩点 --------------------------------------------------------
    const pointTd = document.createElement('td');
    pointTd.className = 'point-cell';
    pointTd.setAttribute('data-label', '绩点');
    const pointValue = document.createElement('span');
    pointValue.className = 'point-value';
    pointValue.textContent = '—'; // 初始值，syncRowValidity 会更新它
    pointTd.appendChild(pointValue);

    // ---- 删除按钮 ----------------------------------------------------------
    const actionTd = document.createElement('td');
    actionTd.className = 'action-cell';
    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'btn-delete';
    deleteBtn.title = '删除这门课程';
    // 无障碍：读屏软件会读成「删除课程：高等数学（上）」而不是只读一个叉号
    deleteBtn.setAttribute('aria-label', '删除课程' + (course.name ? '：' + course.name : ''));
    deleteBtn.textContent = '✕';
    deleteBtn.addEventListener('click', function () {
      deleteCourse(course.id);
    });
    actionTd.appendChild(deleteBtn);

    // 把五个单元格按顺序放进这一行
    row.appendChild(nameTd);
    row.appendChild(creditTd);
    row.appendChild(scoreTd);
    row.appendChild(pointTd);
    row.appendChild(actionTd);

    /**
     * 输入框内容变化时要做的事：
     *   1. 把输入框里的字符串同步回 course 对象（也就是 state.courses 里那一项）；
     *   2. 更新这一行的绩点 / 标红状态；
     *   3. 重新计算总成绩；
     *   4. 保存到本地。
     * 每次输入都全量重算一遍。课程一般只有十几门，这样最简单也最不容易出错。
     */
    function onInput() {
      course.name = nameInput.value;
      course.credit = creditInput.value;
      course.score = scoreInput.value;
      syncRowValidity(row, course);
      updateSummary();
      saveState();
    }

    nameInput.addEventListener('input', onInput);
    creditInput.addEventListener('input', onInput);
    scoreInput.addEventListener('input', onInput);

    /**
     * 把这几个节点挂在 row 元素上，方便后面按行操作时直接取。
     * （下划线开头表示「这是内部用的自定义属性」，不是 DOM 标准属性。）
     */
    row._inputs = {
      name: nameInput,
      credit: creditInput,
      score: scoreInput,
      point: pointValue
    };

    // 建好这一行时立刻算一遍，保证绩点列和输入框一致
    syncRowValidity(row, course);
    return row;
  }

  /**
   * 重新渲染整个表格。
   * 添加 / 删除 / 载入示例 / 清空时调用；因为 state 已经更新，
   * 直接按 state 重新生成一遍行，比手动增删 DOM 更不容易出错。
   *
   * 输入框里的内容早就同步回 state 了，所以重新生成不会丢用户输入。
   */
  function renderCourses() {
    els.tbody.textContent = '';

    // 没有课程时，显示一行占位提示（否则表格会是一片空白，看起来像坏了）
    if (state.courses.length === 0) {
      const emptyRow = document.createElement('tr');
      emptyRow.className = 'empty-row';
      const emptyCell = document.createElement('td');
      emptyCell.colSpan = 5; // 横跨全部 5 列
      emptyCell.textContent = '还没有课程，点击下方「＋ 添加一门课程」开始吧。';
      emptyRow.appendChild(emptyCell);
      els.tbody.appendChild(emptyRow);
      return;
    }

    state.courses.forEach(function (course) {
      els.tbody.appendChild(createCourseRow(course));
    });
  }

  /**
   * 切换规则后，把所有行的单科绩点重新算一遍（总成绩由 updateSummary 重算）。
   * 如果某个单元格在输入时被标红，这里也会顺便刷新它的有效性状态。
   */
  function refreshAllRows() {
    const rows = els.tbody.querySelectorAll('tr[data-id]');

    rows.forEach(function (row) {
      const course = state.courses.find(function (item) {
        return item.id === row.dataset.id;
      });
      if (course && row._inputs) syncRowValidity(row, course);
    });
  }

  /**
   * 添加一门空课程。
   * 流程：往 state 里加一门空课 → 重新渲染表格 → 重算 → 保存 → 滚动到新行并聚焦。
   */
  function addCourse() {
    const course = { id: makeId(), name: '', credit: '', score: '' };
    state.courses.push(course);
    renderCourses();
    updateSummary();
    saveState();

    // 滚动到新行，并把光标放进课程名输入框，方便直接开始输入
    const row = els.tbody.querySelector('tr[data-id="' + course.id + '"]');
    if (row && row._inputs) {
      if (typeof row.scrollIntoView === 'function') {
        row.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }
      row._inputs.name.focus();
    }
  }

  /** 删除一门课程：从 state 里移除 → 重新渲染 → 重算 → 保存 */
  function deleteCourse(id) {
    state.courses = state.courses.filter(function (item) {
      return item.id !== id;
    });
    renderCourses();
    updateSummary();
    saveState();
  }

  /**
   * 载入示例数据。
   * 会覆盖当前课程，所以先弹确认框；点「取消」就什么都不做。
   * 提示：确认框用浏览器自带的 window.confirm，学习阶段够用了。
   */
  function loadSample() {
    if (state.courses.length > 0 && !window.confirm('载入示例会覆盖当前填写的课程，确定继续吗？')) {
      return;
    }
    state.courses = cloneSampleCourses();
    renderCourses();
    updateSummary();
    saveState();
  }

  /** 清空所有课程（同样先确认，清空后显示空状态提示） */
  function clearAll() {
    if (state.courses.length === 0) return;
    if (!window.confirm('确定要清空所有课程吗？此操作无法撤销。')) return;

    state.courses = [];
    renderCourses();
    updateSummary();
    saveState();
  }

  // ==========================================================================
  // 成绩单（右侧深色卡片）
  // ==========================================================================

  /**
   * 根据 GPA 和满绩的比例，给出一句鼓励语。
   * 注意这里是给「页面」用的文案，所以放在 app.js，而不是计算文件 gpa.js 里。
   */
  function buildMessage(summary) {
    if (summary.gpa === null) {
      return '先添加课程并填好成绩，结果会自动出现在这里。';
    }
    if (summary.invalidCount > 0) {
      return '部分课程还没填好，当前结果只统计了有效课程。';
    }

    // ratio = 当前 GPA / 满绩，例如 4.36 / 5.0 ≈ 0.872
    const ratio = summary.gpa / summary.rule.maxScale;
    if (ratio >= 0.9) return '太强了！这份成绩单闪闪发光 ✨';
    if (ratio >= 0.8) return '非常优秀，离满绩只差一点点！';
    if (ratio >= 0.7) return '表现不错，稳住这个节奏 💪';
    if (ratio >= 0.6) return '基础不错，再加把劲会更好。';
    if (ratio >= 0.45) return '还在成长中，把这学期当作新的起点。';
    return '别灰心，先定一个小目标，一步一步来。';
  }

  /**
   * 刷新右侧成绩单。
   * 它只做三件事：调 gpa.js 计算 → 把数字写进页面 → 更新提示文案。
   * 每次输入、切换规则、添加删除课程后都会调用，所以页面永远和 state 一致。
   */
  function updateSummary() {
    const summary = window.GPA.computeSummary(state.courses, state.ruleId);
    const rule = summary.rule;
    const hasResult = summary.gpa !== null;

    // toFixed(2) 把数字变成两位小数的字符串，例如 4.36、88.59
    els.gpaValue.textContent = hasResult ? summary.gpa.toFixed(2) : '—';
    els.gpaScale.textContent = '/ ' + rule.maxScale.toFixed(1);
    els.avgValue.textContent = summary.averageScore === null ? '—' : summary.averageScore.toFixed(2);
    els.creditsValue.textContent = String(summary.totalCredits);
    els.countValue.textContent = summary.validCount + ' 门';

    // 进度条宽度 = GPA 占满绩的百分比，限制在 0%–100% 之间
    const percent = hasResult
      ? Math.max(0, Math.min(100, (summary.gpa / rule.maxScale) * 100))
      : 0;
    els.gpaBarFill.style.width = percent.toFixed(1) + '%';

    els.gpaMessage.textContent = buildMessage(summary);

    // 如果有没填完整 / 格式错误的课程，同时在各处给出提示
    if (summary.invalidCount > 0) {
      els.rowError.textContent =
        '还有 ' + summary.invalidCount + ' 门课程没填完整或格式有误，暂未计入总绩点。';
      els.invalidNote.hidden = false;
      els.invalidNote.textContent =
        '提示：有 ' + summary.invalidCount + ' 行数据无效，已跳过。请检查标红的输入框。';
    } else {
      els.rowError.textContent = '';
      els.invalidNote.hidden = true;
      els.invalidNote.textContent = '';
    }
  }

  // ==========================================================================
  // 事件绑定与启动
  // ==========================================================================

  /** 下拉框切换规则时：更新 state → 重绘说明和对照表 → 重算所有行和总成绩 → 保存 */
  function onRuleChange() {
    state.ruleId = els.ruleSelect.value;
    renderRuleInfo();
    refreshAllRows();
    updateSummary();
    saveState();
  }

  /**
   * 页面启动入口：按顺序把一切准备好，再绑定按钮事件。
   *   loadState → 读取上次的数据
   *   renderRuleOptions / renderRuleInfo → 规则下拉框和说明
   *   renderCourses → 课程表格
   *   updateSummary → 成绩单
   *   addEventListener → 绑定交互
   */
  function init() {
    loadState();

    renderRuleOptions();
    renderRuleInfo();
    renderCourses();
    updateSummary();

    els.ruleSelect.addEventListener('change', onRuleChange);
    els.btnAdd.addEventListener('click', addCourse);
    els.btnSample.addEventListener('click', loadSample);
    els.btnClear.addEventListener('click', clearAll);
  }

  // 脚本放在 <body> 末尾，执行时 DOM 已经解析完；
  // 这里仍然兼容「脚本在 DOM 就绪前执行」的情况（例如以后把脚本挪到 <head> 或加上 defer）。
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
