/**
 * ============================================================================
 * gpa.js —— 绩点计算器的「计算大脑」
 * ============================================================================
 *
 * 【阅读顺序建议】
 *   1. 先看 RULES：每种绩点规则就是一个小函数，把「成绩」换算成「绩点」。
 *   2. 再看 computeSummary：把每门课的绩点按学分加权，算出整份成绩单。
 *   3. 其他函数都是给这两件事打下手：校验输入、四舍五入、取规则。
 *
 * 【为什么把计算单独放在一个文件里？】
 *   - 页面（index.html / app.js）只负责显示和交互，计算逻辑完全独立；
 *   - 同一份代码，浏览器里能用，Node.js 里也能 require 出来做测试；
 *   - 想改绩点规则时，只需要改这个文件，不用碰页面。
 *
 * 【两个关键概念】
 *   - 绩点（point）：一门课换算出来的分数，比如本校规则下 60 分 = 1.5；
 *   - 平均学分绩点（GPA）：每门课「绩点 × 学分」相加，再除以总学分。
 *
 * 【怎么被加载】
 *   - 浏览器：index.html 里用 <script src="js/gpa.js"> 加载后，得到 window.GPA；
 *   - Node.js：测试文件里用 require('./js/gpa.js') 加载。
 *   文件最外层那个 (function (root, factory) {...}) 就是用来同时兼容这两种环境的，
 *   现在看不懂可以跳过，只要知道下面的代码在两种环境里都能用。
 * ============================================================================
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    // Node.js 环境：通过 module.exports 把下面 return 的对象导出
    module.exports = factory();
  } else {
    // 浏览器环境：把下面 return 的对象挂到全局变量 window.GPA 上
    root.GPA = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  /**
   * 默认使用哪条规则。
   * 改成 RULES 里的其他 id（如 'linear5'、'pku4'、'simple4'）就能切换默认规则。
   */
  const DEFAULT_RULE_ID = 'school5';

  /**
   * 把数字四舍五入到两位小数。
   * 例子：3.8588... → 3.86
   *
   * 为什么要加 Number.EPSILON？
   * 计算机用二进制存小数，2.005 有时会变成 2.00499999...；
   * 加一个极小的数（EPSILON）可以减少这种「四舍五入差一分」的意外。
   */
  function round2(value) {
    return Math.round((value + Number.EPSILON) * 100) / 100;
  }

  /**
   * 把 value 限制在 [min, max] 范围内。
   * 例子：clamp(5.2, 0, 5) → 5（超过满分就按满分算）
   */
  function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
  }

  /**
   * 把输入框里的文字转成数字。
   * 空字符串、null、undefined 都返回 NaN —— 这一点非常关键：
   * 空白输入框里的值不能当成 0 分，否则「没填」会被误算成「考了 0 分」。
   *
   * 例子：toNumber(' 3.5 ') → 3.5；toNumber('') → NaN；toNumber('abc') → NaN
   */
  function toNumber(value) {
    if (typeof value === 'number') return value;
    if (typeof value === 'string') {
      const text = value.trim(); // 去掉首尾空格
      if (text === '') return NaN; // 空字符串不是 0！
      return Number(text);
    }
    return NaN;
  }

  /**
   * 成绩是否有效：0–100 之间的数字（含 0 和 100，允许小数）。
   * 60 分是有效的；0 分也是有效的（会被记 0 绩点）。
   * NaN 和 Infinity 都会让 Number.isFinite 返回 false。
   */
  function isValidScore(score) {
    return Number.isFinite(score) && score >= 0 && score <= 100;
  }

  /**
   * 学分是否有效：大于 0、不超过 20 的数字。
   * 学分是 0 或负数没有意义，会污染加权计算。
   */
  function isValidCredit(credit) {
    return Number.isFinite(credit) && credit > 0 && credit <= 20;
  }

  /**
   * ==========================================================================
   * 绩点规则表 RULES
   * ==========================================================================
   * 每一条规则都包含：
   *   id          ：规则唯一名字，页面下拉框的 value 就是它
   *   name        ：下拉框里显示的名称
   *   description ：选中这条规则时显示在页面上的说明文字
   *   maxScale    ：满绩（5.0 或 4.0），用于进度条和「/ 5.0」的显示
   *   pointOf     ：核心函数！输入成绩（0–100），返回这门课的绩点
   *   table       ：页面下方展示的「分数段 → 绩点」对照表文字
   *
   * 想加一条新规则？照抄其中一条，改 id / name / 数字 / table 就行，
   * 页面会自动在下拉框里多出一个选项（app.js 会遍历 RULES）。
   * 注意：table 里写的范围要和 pointOf 的判断保持一致，否则会出现
   * 「表格写 90 分是 4.0，实际算出来却是 3.7」这种自相矛盾的情况。
   */
  const RULES = {
    /**
     * 本校规则（默认）：
     *   60 分 = 1.5，95 分及以上 = 5.0，60–95 分之间线性计分。
     *   换算公式：绩点 = (成绩 - 45) / 10，再限制在 0–5 之间。
     *
     * 几个例子：
     *   60 分 → (60 - 45) / 10 = 1.5
     *   86 分 → (86 - 45) / 10 = 4.1
     *   94 分 → (94 - 45) / 10 = 4.9
     *   95 分及以上 → 直接返回 5，不再继续往上加
     *   59.9 分 → 0（60 分以下按常见做法记 0）
     */
    school5: {
      id: 'school5',
      name: '5.0 线性制（60 分 = 1.5）',
      description:
        '60 分对应 1.5 绩点，60–95 分之间每多 1 分多 0.1 绩点；95 分及以上为满绩 5.0；60 分以下记 0。当前项目默认使用这一规则。',
      maxScale: 5,
      pointOf: function (score) {
        // 60 分以下按常见做法记 0；如果你们学校另有规定，改这一行即可
        if (score < 60) return 0;
        // 95 分及以上都是满绩，避免算出超过 5.0 的绩点
        if (score >= 95) return 5;
        // 60–95 分：线性换算，最高不会超过 5.0
        return clamp((score - 45) / 10, 0, 5);
      },
      table: [
        { range: '95 – 100', point: '5.0' },
        { range: '90 – 94.9', point: '4.5 – 4.99' },
        { range: '80 – 89.9', point: '3.5 – 4.49' },
        { range: '70 – 79.9', point: '2.5 – 3.49' },
        { range: '60 – 69.9', point: '1.5 – 2.49' },
        { range: '0 – 59.9', point: '0' }
      ]
    },

    /**
     * 另一种常见的 5.0 线性制：
     *   60 分 = 1.0，100 分 = 5.0，公式：绩点 = (成绩 - 50) / 10。
     *   和本校规则的区别：同样是 60 分，这里是 1.0，本校是 1.5。
     */
    linear5: {
      id: 'linear5',
      name: '5.0 线性制（60 分 = 1.0）',
      description:
        '成绩达到 60 分后，每多 1 分多 0.1 绩点：绩点 = (成绩 − 50) ÷ 10；60 分以下记 0。',
      maxScale: 5,
      pointOf: function (score) {
        if (score < 60) return 0;
        return clamp((score - 50) / 10, 0, 5);
      },
      table: [
        { range: '90 – 100', point: '4.0 – 5.0' },
        { range: '80 – 89.9', point: '3.0 – 3.99' },
        { range: '70 – 79.9', point: '2.0 – 2.99' },
        { range: '60 – 69.9', point: '1.0 – 1.99' },
        { range: '0 – 59.9', point: '0' }
      ]
    },

    /**
     * 4.0 分段制（类似北大风格）：
     *   90 分及以上满绩 4.0，之后按分数段逐档递减。
     *   写法是「从高到低依次判断」：先判断是不是 >= 90，
     *   不是的话再判断是不是 >= 85……最后剩下的就是 < 60。
     *   这样每个成绩只会落进一个分支，不会重复判断。
     */
    pku4: {
      id: 'pku4',
      name: '4.0 分段制',
      description:
        '按分数段换算：90 分及以上记满绩 4.0，60 分以下记 0。很多学校使用类似的分段方式。',
      maxScale: 4,
      pointOf: function (score) {
        if (score >= 90) return 4.0;
        if (score >= 85) return 3.7;
        if (score >= 82) return 3.3;
        if (score >= 78) return 3.0;
        if (score >= 75) return 2.7;
        if (score >= 72) return 2.3;
        if (score >= 68) return 2.0;
        if (score >= 64) return 1.5;
        if (score >= 60) return 1.0;
        return 0;
      },
      table: [
        { range: '90 – 100', point: '4.0' },
        { range: '85 – 89.9', point: '3.7' },
        { range: '82 – 84.9', point: '3.3' },
        { range: '78 – 81.9', point: '3.0' },
        { range: '75 – 77.9', point: '2.7' },
        { range: '72 – 74.9', point: '2.3' },
        { range: '68 – 71.9', point: '2.0' },
        { range: '64 – 67.9', point: '1.5' },
        { range: '60 – 63.9', point: '1.0' },
        { range: '0 – 59.9', point: '0' }
      ]
    },

    /**
     * 4.0 简化分段制：每 10 分一档，最好记。
     */
    simple4: {
      id: 'simple4',
      name: '4.0 简化分段制',
      description:
        '简化的 4.0 算法：90 分及以上 4.0，之后每 10 分一档，60 分以下记 0。',
      maxScale: 4,
      pointOf: function (score) {
        if (score >= 90) return 4.0;
        if (score >= 80) return 3.0;
        if (score >= 70) return 2.0;
        if (score >= 60) return 1.0;
        return 0;
      },
      table: [
        { range: '90 – 100', point: '4.0' },
        { range: '80 – 89.9', point: '3.0' },
        { range: '70 – 79.9', point: '2.0' },
        { range: '60 – 69.9', point: '1.0' },
        { range: '0 – 59.9', point: '0' }
      ]
    }
  };

  /**
   * 示例课程：第一次打开页面（或本地没有保存数据）时用来演示。
   * 这里故意用了不同的学分和成绩，方便看到「学分越高，对 GPA 影响越大」。
   * 测试文件里也直接用了这份数据来核对计算结果。
   */
  const SAMPLE_COURSES = [
    { name: '高等数学（上）', credit: '5', score: '86' },
    { name: '线性代数', credit: '3', score: '92' },
    { name: '大学英语（一）', credit: '2', score: '78' },
    { name: '程序设计基础', credit: '4', score: '95' },
    { name: '思想道德与法治', credit: '3', score: '88' }
  ];

  /**
   * 根据规则 id 取规则对象。
   * 如果传进来的 id 不存在（比如本地存的旧数据），就回退到默认规则，
   * 这样页面不会因为一个陌生的 id 直接崩掉。
   */
  function getRule(ruleId) {
    return RULES[ruleId] || RULES[DEFAULT_RULE_ID];
  }

  /**
   * 检查一门课的输入，并整理成方便计算的数据。
   *
   * 参数 course 形如：{ name: '高数', credit: '5', score: '86' }
   * （可能来自输入框的字符串，也可能是测试里的数字）
   *
   * 返回：
   *   {
   *     name: '高数',        // 去掉首尾空格后的课程名（允许为空）
   *     credit: 5,           // 转成数字后的学分；无效时为 NaN
   *     score: 86,           // 转成数字后的成绩；无效时为 NaN
   *     creditValid: true,   // 学分是否有效
   *     scoreValid: true,    // 成绩是否有效
   *     valid: true,         // 两者都有效才为 true
   *     errors: []           // 中文错误提示，页面会用来提醒用户
   *   }
   *
   * 注意：课程名只用于显示，不参与计算，所以允许为空。
   */
  function parseCourseInput(course) {
    const input = course || {};
    const name = input.name == null ? '' : String(input.name).trim();
    const credit = toNumber(input.credit);
    const score = toNumber(input.score);
    const creditValid = isValidCredit(credit);
    const scoreValid = isValidScore(score);
    const errors = [];

    if (!creditValid) errors.push('学分需为大于 0、不超过 20 的数字');
    if (!scoreValid) errors.push('成绩需为 0–100 之间的数字');

    return {
      name: name,
      credit: credit,
      score: score,
      creditValid: creditValid,
      scoreValid: scoreValid,
      valid: errors.length === 0,
      errors: errors
    };
  }

  /**
   * 计算「一门课」的结果。
   *
   * 返回：
   *   有效时 → { valid: true, name, credit, score, point, errors: [] }
   *   无效时 → { valid: false, name, credit, score, point: null, errors: [...] }
   *
   * 这里会把单科绩点先四舍五入到两位小数（例如 3.7333 → 3.73），
   * 之后算 GPA 就用这个两位小数的值 —— 这是本项目的约定，
   * 测试里也有专门的用例锁住这个行为。
   */
  function evaluateCourse(course, ruleId) {
    const rule = getRule(ruleId);
    const info = parseCourseInput(course);

    // 输入不合法：不猜、不补 0，直接标记为无效，让上层跳过
    if (!info.valid) {
      return {
        valid: false,
        name: info.name,
        credit: info.creditValid ? info.credit : null,
        score: info.scoreValid ? info.score : null,
        point: null,
        errors: info.errors
      };
    }

    // 输入合法：查规则表，把成绩换成绩点，并保留两位小数
    return {
      valid: true,
      name: info.name,
      credit: info.credit,
      score: info.score,
      point: round2(rule.pointOf(info.score)),
      errors: []
    };
  }

  /**
   * ==========================================================================
   * 计算整份成绩单（本文件最重要的函数）
   * ==========================================================================
   *
   * 公式：
   *   平均学分绩点 GPA = Σ(每门课的绩点 × 该课学分) ÷ 总学分
   *   加权平均分        = Σ(每门课的成绩 × 该课学分) ÷ 总学分
   *
   * 为什么叫「加权」？
   *   5 学分的课和 1 学分的课，对结果的影响不一样大。
   *   直接算平均会把它们当成一样重，加权就是让学分多的课说话更算数。
   *
   * 参数：
   *   courses：课程数组，每项形如 { name, credit, score }
   *   ruleId ：规则 id，比如 'school5'；不传或不存在就用默认规则
   *
   * 返回：
   *   {
   *     rule          : 实际使用的规则对象,
   *     results       : 每门课的计算结果（顺序和传入的 courses 一一对应）,
   *     validCount    : 有效课程数,
   *     invalidCount  : 无效课程数（被跳过的）,
   *     totalCredits  : 有效课程的总学分,
   *     gpa           : 平均学分绩点；没有有效课程时为 null,
   *     averageScore  : 加权平均分；没有有效课程时为 null
   *   }
   *
   * 注意：不及格课程（成绩 < 60）是「有效输入」，会计入总学分，
   * 只是绩点算 0 —— 所以它会把 GPA 拉低，而不是被悄悄忽略。
   */
  function computeSummary(courses, ruleId) {
    const rule = getRule(ruleId);
    // 防御性处理：万一调用方传了 null 或不是数组，也当成空列表
    const list = Array.isArray(courses) ? courses : [];
    const results = [];

    // 下面四个累加器：一边遍历课程，一边把需要的东西加起来
    let totalCredits = 0; // 总学分（分母）
    let weightedPoints = 0; // 绩点 × 学分 的总和
    let weightedScore = 0; // 成绩 × 学分 的总和
    let validCount = 0;
    let invalidCount = 0;

    for (let i = 0; i < list.length; i++) {
      const item = evaluateCourse(list[i], ruleId);
      results.push(item);

      // 无效课程：跳过，不参与 GPA 计算，但要记个数，页面会提示用户
      if (!item.valid) {
        invalidCount += 1;
        continue;
      }

      // 有效课程：累加学分、加权绩点、加权成绩
      validCount += 1;
      totalCredits += item.credit;
      weightedPoints += item.point * item.credit;
      weightedScore += item.score * item.credit;
    }

    return {
      rule: rule,
      results: results,
      validCount: validCount,
      invalidCount: invalidCount,
      // 没有有效课程时，总学分显示 0，GPA / 平均分显示 null（页面会显示「—」）
      totalCredits: validCount > 0 ? round2(totalCredits) : 0,
      gpa: validCount > 0 ? round2(weightedPoints / totalCredits) : null,
      averageScore: validCount > 0 ? round2(weightedScore / totalCredits) : null
    };
  }

  /**
   * 把上面这些函数和常量打包导出。
   * 浏览器里通过 window.GPA.xxx 使用；Node.js 里通过 require 得到这个对象。
   */
  return {
    DEFAULT_RULE_ID: DEFAULT_RULE_ID,
    RULES: RULES,
    SAMPLE_COURSES: SAMPLE_COURSES,
    round2: round2,
    toNumber: toNumber,
    isValidScore: isValidScore,
    isValidCredit: isValidCredit,
    getRule: getRule,
    parseCourseInput: parseCourseInput,
    evaluateCourse: evaluateCourse,
    computeSummary: computeSummary
  };
});
