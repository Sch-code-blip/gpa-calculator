/**
 * ============================================================================
 * gpa.test.js —— 绩点计算逻辑的自动化测试
 * ============================================================================
 *
 * 【怎么运行】在项目根目录执行：
 *   node --test tests/gpa.test.js
 * （也可以 npm test / npm.cmd test，见 README）
 *
 * 【什么是测试】
 *   每一条 test('说明', () => { ... }) 就是一次自动检查：
 *   用 assert.equal(实际值, 期望值) 比较，一样就通过；不一样就失败，
 *   并告诉你是哪个测试、期望什么、实际是什么。
 *
 * 【为什么要测】
 *   以后你改规则、改公式时，测试会立刻检查有没有把原来的行为改坏。
 *   尤其是边界值（59.9 / 60 / 85 / 89.9 / 90 / 94.9 / 95）最容易写错，
 *   所以这里专门盯着它们。
 *
 * 【文件结构】
 *   第一部分：四种规则各自「分数 → 绩点」的换算
 *   第二部分：整份成绩单的加权计算
 *   第三部分：输入校验与异常情况
 *   第四部分：输入解析、四舍五入等工具函数
 *
 * 【怎么加一条测试】
 *   在对应部分加一个 test('说明', () => { ... })，里面用 assert.equal 比较；
 *   再运行命令，看到全绿（pass）就说明通过。
 * ============================================================================
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

// 把被测试的「计算大脑」加载进来。
// __dirname 是当前文件（tests/）所在目录，所以 '..' 回到项目根目录。
const GPA = require(path.join(__dirname, '..', 'js', 'gpa.js'));

// ---------------------------------------------------------------------------
// 1. 四种绩点规则：分数 → 绩点
//    pointOf(score) 是纯函数：同样的输入永远得到同样的输出，
//    不依赖页面、不依赖网络，所以最容易测。
// ---------------------------------------------------------------------------

test('5.0 线性制（本校规则）：60–95 线性，95 分以上封顶 5.0', () => {
  const rule = GPA.RULES.school5;

  assert.equal(rule.maxScale, 5);
  assert.equal(rule.pointOf(100), 5.0);
  assert.equal(rule.pointOf(95), 5.0);
  assert.equal(GPA.round2(rule.pointOf(94.9)), 4.99);
  assert.equal(rule.pointOf(90), 4.5);
  assert.equal(rule.pointOf(86), 4.1);
  assert.equal(rule.pointOf(80), 3.5);
  assert.equal(rule.pointOf(70), 2.5);
  assert.equal(rule.pointOf(61), 1.6);
  assert.equal(rule.pointOf(60), 1.5);
  assert.equal(rule.pointOf(59.9), 0);
  assert.equal(rule.pointOf(0), 0);
});

test('5.0 线性制（60 分 = 1.0）：按 (成绩-50)/10 换算，60 分以下记 0', () => {
  const rule = GPA.RULES.linear5;

  assert.equal(rule.pointOf(100), 5.0);
  assert.equal(rule.pointOf(90), 4.0);
  assert.equal(rule.pointOf(86), 3.6);
  assert.equal(rule.pointOf(60), 1.0);
  assert.equal(rule.pointOf(59.9), 0);
  assert.equal(rule.pointOf(0), 0);
});

test('4.0 分段制：各分数段边界值正确', () => {
  const rule = GPA.RULES.pku4;

  const cases = [
    [100, 4.0], [90, 4.0], [89.9, 3.7], [85, 3.7], [84.9, 3.3],
    [82, 3.3], [81.9, 3.0], [78, 3.0], [77.9, 2.7], [75, 2.7],
    [74.9, 2.3], [72, 2.3], [71.9, 2.0], [68, 2.0], [67.9, 1.5],
    [64, 1.5], [63.9, 1.0], [60, 1.0], [59.9, 0], [0, 0]
  ];

  for (const [score, expected] of cases) {
    assert.equal(rule.pointOf(score), expected, `成绩 ${score} 应换算为 ${expected}`);
  }
});

test('4.0 简化分段制：90/80/70/60 分档正确', () => {
  const rule = GPA.RULES.simple4;

  assert.equal(rule.pointOf(100), 4.0);
  assert.equal(rule.pointOf(90), 4.0);
  assert.equal(rule.pointOf(89.9), 3.0);
  assert.equal(rule.pointOf(80), 3.0);
  assert.equal(rule.pointOf(79.9), 2.0);
  assert.equal(rule.pointOf(70), 2.0);
  assert.equal(rule.pointOf(69.9), 1.0);
  assert.equal(rule.pointOf(60), 1.0);
  assert.equal(rule.pointOf(59.9), 0);
});

// ---------------------------------------------------------------------------
// 2. 整份成绩单：加权计算
//    直接拿项目自带的示例课程（5 门、共 17 学分）来核对，
//    注释里写了手算过程，方便你对照理解 GPA 是怎么来的。
// ---------------------------------------------------------------------------

test('示例成绩单：本校 5.0 线性制（60 分 = 1.5）的 GPA 与加权平均分', () => {
  const summary = GPA.computeSummary(GPA.SAMPLE_COURSES, 'school5');

  assert.equal(summary.validCount, 5);
  assert.equal(summary.invalidCount, 0);
  assert.equal(summary.totalCredits, 17);
  assert.equal(summary.gpa, 4.36);           // 74.1 / 17 = 4.3588...
  assert.equal(summary.averageScore, 88.59); // 1506 / 17 = 88.5882...
});

test('示例成绩单：5.0 线性制（60 分 = 1.0）的 GPA 与加权平均分', () => {
  const summary = GPA.computeSummary(GPA.SAMPLE_COURSES, 'linear5');

  assert.equal(summary.validCount, 5);
  assert.equal(summary.invalidCount, 0);
  assert.equal(summary.totalCredits, 17);
  assert.equal(summary.gpa, 3.86);           // 65.6 / 17 = 3.8588...
  assert.equal(summary.averageScore, 88.59); // 1506 / 17 = 88.5882...
});

test('示例成绩单：4.0 分段制的 GPA', () => {
  const summary = GPA.computeSummary(GPA.SAMPLE_COURSES, 'pku4');

  assert.equal(summary.totalCredits, 17);
  assert.equal(summary.gpa, 3.74);           // 63.6 / 17 = 3.7411...
  assert.equal(summary.averageScore, 88.59);
});

test('示例成绩单：4.0 简化分段制的 GPA', () => {
  const summary = GPA.computeSummary(GPA.SAMPLE_COURSES, 'simple4');

  assert.equal(summary.totalCredits, 17);
  assert.equal(summary.gpa, 3.29);           // 56 / 17 = 3.2941...
  assert.equal(summary.averageScore, 88.59);
});

test('GPA 按学分加权，而不是简单平均', () => {
  // 用两门「学分差很多」的课来验证加权逻辑：
  // 如果错写成简单平均，结果会是 (4.0 + 1.0) / 2 = 2.5，测试就会失败。
  const courses = [
    { name: '高学分课', credit: 4, score: 90 }, // 4.0 × 4 学分
    { name: '低学分课', credit: 1, score: 60 }  // 1.0 × 1 学分
  ];
  const summary = GPA.computeSummary(courses, 'linear5');

  // (4.0×4 + 1.0×1) / 5 = 3.4；简单平均会是 (4.0+1.0)/2 = 2.5
  assert.equal(summary.gpa, 3.4);
  assert.equal(summary.averageScore, 84); // (90×4 + 60×1) / 5
});

test('不及格课程计入学分，但绩点为 0', () => {
  const courses = [
    { name: '及格课', credit: 3, score: 90 }, // 4.0 × 3
    { name: '挂科课', credit: 1, score: 50 }  // 0 × 1
  ];
  const summary = GPA.computeSummary(courses, 'linear5');

  assert.equal(summary.validCount, 2);
  assert.equal(summary.totalCredits, 4);
  assert.equal(summary.gpa, 3.0); // 12 / 4
  assert.equal(summary.averageScore, 80); // (270 + 50) / 4
  assert.equal(summary.results[1].point, 0);
});

test('每门课的绩点先保留两位小数，再参与 GPA 计算', () => {
  // 87.33 → (87.33 - 50) / 10 = 3.733 → 3.73
  const summary = GPA.computeSummary([{ name: '测试', credit: 1, score: 87.33 }], 'linear5');

  assert.equal(summary.results[0].point, 3.73);
  assert.equal(summary.gpa, 3.73);
});

test('尊重学分小数：2.5 学分的课程', () => {
  const courses = [
    { name: 'A', credit: 2.5, score: 80 }, // 3.0 × 2.5 = 7.5
    { name: 'B', credit: 1.5, score: 90 }  // 4.0 × 1.5 = 6.0
  ];
  const summary = GPA.computeSummary(courses, 'linear5');

  assert.equal(summary.totalCredits, 4);
  assert.equal(summary.gpa, 3.38); // 13.5 / 4 = 3.375 → 3.38（四舍五入）
});

// ---------------------------------------------------------------------------
// 3. 输入校验与异常情况
// ---------------------------------------------------------------------------

test('无效课程被跳过，并计入 invalidCount', () => {
  const courses = [
    { name: '有效课', credit: '3', score: '85' },
    { name: '学分空着', credit: '', score: '90' },
    { name: '成绩空着', credit: '2', score: '' },
    { name: '学分是 0', credit: '0', score: '90' },
    { name: '成绩超范围', credit: '2', score: '101' },
    { name: '成绩不是数字', credit: '2', score: 'abc' }
  ];
  const summary = GPA.computeSummary(courses, 'linear5');

  assert.equal(summary.validCount, 1);
  assert.equal(summary.invalidCount, 5);
  assert.equal(summary.totalCredits, 3);
  assert.equal(summary.gpa, 3.5); // 只有 85 分那门：3.5
  assert.equal(summary.results[1].valid, false);
  assert.equal(summary.results[1].errors.length, 1);
  assert.equal(summary.results[2].errors.length, 1);
});

test('全部无效或没有课程时，GPA 为 null', () => {
  const empty = GPA.computeSummary([], 'linear5');
  assert.equal(empty.gpa, null);
  assert.equal(empty.averageScore, null);
  assert.equal(empty.totalCredits, 0);
  assert.equal(empty.validCount, 0);

  const allInvalid = GPA.computeSummary([{ name: '空', credit: '', score: '' }], 'linear5');
  assert.equal(allInvalid.gpa, null);
  assert.equal(allInvalid.averageScore, null);
  assert.equal(allInvalid.invalidCount, 1);
});

test('成绩 0 分是有效输入（记 0 绩点），不能当成没填', () => {
  const summary = GPA.computeSummary([{ name: '零分', credit: 2, score: 0 }], 'linear5');

  assert.equal(summary.validCount, 1);
  assert.equal(summary.totalCredits, 2);
  assert.equal(summary.gpa, 0);
  assert.equal(summary.averageScore, 0);
});

test('课程名允许为空，不影响计算', () => {
  const summary = GPA.computeSummary([{ name: '', credit: 3, score: 90 }], 'linear5');

  assert.equal(summary.validCount, 1);
  assert.equal(summary.gpa, 4.0);
});

test('默认规则是本校的 5.0 线性制（60 分 = 1.5）', () => {
  assert.equal(GPA.DEFAULT_RULE_ID, 'school5');
  assert.equal(GPA.getRule(undefined).id, 'school5');
  assert.equal(GPA.getRule('不存在的规则').id, 'school5');
});

test('未知规则回退到默认规则（本校 5.0 线性制）', () => {
  const summary = GPA.computeSummary([{ name: 'A', credit: 1, score: 90 }], '不存在的规则');

  assert.equal(summary.rule.id, 'school5');
  assert.equal(summary.gpa, 4.5); // 90 分 → (90 - 45) / 10 = 4.5
});

test('courses 参数不是数组时也能安全处理', () => {
  const summary = GPA.computeSummary(null, 'linear5');

  assert.equal(summary.validCount, 0);
  assert.equal(summary.gpa, null);
});

// ---------------------------------------------------------------------------
// 4. 输入解析工具
// ---------------------------------------------------------------------------

test('parseCourseInput：正常输入、空格、数字与字符串都兼容', () => {
  const info = GPA.parseCourseInput({ name: '  高数  ', credit: ' 3.5 ', score: ' 91 ' });

  assert.equal(info.name, '高数');
  assert.equal(info.credit, 3.5);
  assert.equal(info.score, 91);
  assert.equal(info.valid, true);
  assert.deepEqual(info.errors, []);

  const numeric = GPA.parseCourseInput({ name: '线代', credit: 3, score: 92 });
  assert.equal(numeric.valid, true);
});

test('parseCourseInput：空值和非法值', () => {
  const empty = GPA.parseCourseInput({});
  assert.equal(empty.valid, false);
  assert.equal(empty.errors.length, 2);

  const badCredit = GPA.parseCourseInput({ name: 'x', credit: '21', score: '80' });
  assert.equal(badCredit.creditValid, false);
  assert.equal(badCredit.scoreValid, true);
  assert.equal(badCredit.valid, false);

  const badScore = GPA.parseCourseInput({ name: 'x', credit: '2', score: '-0.1' });
  assert.equal(badScore.scoreValid, false);
  assert.equal(badScore.valid, false);
});

test('toNumber：空字符串不能变成 0', () => {
  assert.ok(Number.isNaN(GPA.toNumber('')));
  assert.ok(Number.isNaN(GPA.toNumber('   ')));
  assert.ok(Number.isNaN(GPA.toNumber(null)));
  assert.ok(Number.isNaN(GPA.toNumber(undefined)));
  assert.ok(Number.isNaN(GPA.toNumber('abc')));
  assert.equal(GPA.toNumber('0'), 0);
  assert.equal(GPA.toNumber(0), 0);
  assert.equal(GPA.toNumber(' 3.5 '), 3.5);
});

test('round2：常见的四舍五入', () => {
  assert.equal(GPA.round2(3.858823529), 3.86);
  assert.equal(GPA.round2(88.588235), 88.59);
  assert.equal(GPA.round2(3.74117647), 3.74);
  assert.equal(GPA.round2(0), 0);
  assert.equal(GPA.round2(2.005), 2.01);
});
