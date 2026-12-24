// Global App State
let pyodide = null;
let pyodideReady = false;
let editor = null;
let currentLessonIndex = 0;
let shellHistory = [];
let shellHistoryIdx = -1;
let activePlots = [];

// Curriculum Curriculum Lessons Data
const lessons = [
    {
        title: "Lesson 1: NumPy 基础 (数组创建与切片)",
        desc: "NumPy 是 Python 科学计算的核心库。它提供了高效的多维数组对象 <code>ndarray</code> 以及极其快速的数组运算操作。",
        objectives: [
            "使用 <code>np.arange(1, 13)</code> 创建包含 1 到 12 的一维数组 <code>arr</code>",
            "使用切片获取前 5 个元素 <code>sub_arr</code> 并打印",
            "使用 <code>np.linspace(0, 1, 10)</code> 创建等间隔数组 <code>arr_linspace</code>"
        ],
        tips: "NumPy 切片 <code>arr[:5]</code> 包含索引 0 到 4 的数据，左闭右开。<code>np.linspace</code> 可生成指定范围内的平滑分布点。",
        initialCode: `# Lesson 1: NumPy 基础 - 数组创建与切片
import numpy as np

# 1. 创建 1 到 12 的一维数组
arr = np.arange(1, 13)
print("完整数组 arr:", arr)

# 2. 切片获取前 5 个元素
sub_arr = arr[:5]
print("前 5 个元素 sub_arr:", sub_arr)

# 3. 使用 linspace 生成 0 到 1 之间的 10 个等间隔数据
arr_linspace = np.linspace(0, 1, 10)
print("0到1等间距10个数:\\n", arr_linspace)
`,
        verifyFunc: async () => {
            const checkPy = `
import sys, numpy as np
main = sys.modules['__main__']
assert hasattr(main, 'arr'), "未定义变量 arr"
assert hasattr(main, 'sub_arr'), "未定义变量 sub_arr"
assert hasattr(main, 'arr_linspace'), "未定义变量 arr_linspace"
assert np.array_equal(main.arr, np.arange(1, 13)), "arr 的值不正确，应为 1 到 12"
assert np.array_equal(main.sub_arr, np.arange(1, 6)), "sub_arr 应为前 5 个元素"
assert len(main.arr_linspace) == 10, "arr_linspace 长度应为 10"
'SUCCESS'
`;
            try {
                let res = await pyodide.runPythonAsync(checkPy);
                return { success: true, msg: "🎉 太棒了！Lesson 1 目标已全部达成！成功掌握 NumPy 数组创建与切片。" };
            } catch (e) {
                return { success: false, msg: "❌ 校验失败: " + escapeHtml(e.message.trim().split("\n").at(-1).replace(/^AssertionError: /, "")) };
            }
        }
    },
    {
        title: "Lesson 2: NumPy 矩阵与统计计算",
        desc: "掌握高维数组的形状重构 (Reshape) 以及常用统计计算函数（均值、求和、广播机制 Broadcasting）。",
        objectives: [
            "将 1~12 的一维数组重构为 3x4 矩阵 <code>matrix</code>",
            "计算矩阵所有元素的全局均值 <code>m_mean</code>",
            "计算矩阵按列求和的结果 <code>m_sum_col</code> (axis=0)",
            "将矩阵乘以 2 得到 <code>matrix_double</code>"
        ],
        tips: "<code>reshape(行, 列)</code> 改变形状时总元素数必须保持一致。<code>axis=0</code> 表示跨行按列压缩计算。",
        initialCode: `# Lesson 2: NumPy 矩阵与统计
import numpy as np

# 1. 创建 1~12 数组并重构为 3x4 矩阵
arr = np.arange(1, 13)
matrix = arr.reshape(3, 4)
print("3x4 矩阵:\\n", matrix)

# 2. 统计计算
m_mean = np.mean(matrix)
m_sum_col = np.sum(matrix, axis=0)

print("\\n矩阵全局均值 m_mean:", m_mean)
print("按列求和 m_sum_col:", m_sum_col)

# 3. 广播运算
matrix_double = matrix * 2
print("\\n矩阵乘以 2 结果:\\n", matrix_double)
`,
        verifyFunc: async () => {
            const checkPy = `
import sys, numpy as np
main = sys.modules['__main__']
assert hasattr(main, 'matrix'), "未定义变量 matrix"
assert main.matrix.shape == (3, 4), "matrix 的形状应为 (3, 4)"
assert hasattr(main, 'm_mean'), "未定义变量 m_mean"
assert hasattr(main, 'm_sum_col'), "未定义变量 m_sum_col"
assert main.m_mean == np.mean(main.matrix), "m_mean 计算不准确"
'SUCCESS'
`;
            try {
                let res = await pyodide.runPythonAsync(checkPy);
                return { success: true, msg: "🎉 优秀！Lesson 2 校验通过！已学会矩阵 Reshape 与统计分析。" };
            } catch (e) {
                return { success: false, msg: "❌ 校验失败: " + escapeHtml(e.message.trim().split("\n").at(-1).replace(/^AssertionError: /, "")) };
            }
        }
    },
    {
        title: "Lesson 3: Matplotlib 基础折线图",
        desc: "Matplotlib 是 Python 最强大的数据可视化工具。学习绘制基础折线图、自定义线条颜色、样式、网格和图例。",
        objectives: [
            "计算正弦波 <code>y1 = np.sin(x)</code> 和余弦波 <code>y2 = np.cos(x)</code>",
            "使用 <code>plt.plot()</code> 绘制两条折线图",
            "设置标题 <code>Sine & Cosine Waves</code>、标签与图例 <code>plt.legend()</code>",
            "调用 <code>plt.show()</code> 展示图形"
        ],
        tips: "别忘了调用 <code>plt.show()</code>，系统会自动捕获图像并在右下角 Matplotlib 面板呈现！",
        initialCode: `# Lesson 3: Matplotlib 折线图
import numpy as np
import matplotlib.pyplot as plt

# 1. 准备数据
x = np.linspace(0, 2 * np.pi, 50)
y1 = np.sin(x)
y2 = np.cos(x)

# 2. 创建图表
plt.figure(figsize=(7, 4))
plt.plot(x, y1, color='blue', linestyle='-', linewidth=2, label='Sin(x)')
plt.plot(x, y2, color='red', linestyle='--', linewidth=2, label='Cos(x)')

# 3. 修饰图表
plt.title('Sine & Cosine Waves', fontsize=12, fontweight='bold')
plt.xlabel('X (Radians)')
plt.ylabel('Y Value')
plt.grid(True, linestyle=':', alpha=0.7)
plt.legend(loc='upper right')

# 4. 显示图表
plt.show()
`,
        verifyFunc: async run => {
            if (!run.figures) {
                return { success: false, msg: "❌ 尚未生成图表，请点击【运行程序 (F5)】生成并展示 Matplotlib 图表！" };
            }
            return { success: true, msg: "🎉 完美！成功生成并渲染了折线图！" };
        }
    },
    {
        title: "Lesson 4: 数据散点图与直方图",
        desc: "散点图 (Scatter Plot) 用于观察多维变量的相关性，直方图 (Histogram) 用于观察连续数据的概率分布。",
        objectives: [
            "生成 300 个正态分布随机数 <code>x</code> 和 <code>y</code>",
            "子图 1: 使用 <code>plt.scatter()</code> 绘制渐变色散点图",
            "子图 2: 使用 <code>plt.hist()</code> 绘制正态分布频率直方图"
        ],
        tips: "<code>plt.subplot(1, 2, 1)</code> 可以将画布分割为 1 行 2 列，并在第 1 个子图区绘图。",
        initialCode: `# Lesson 4: 散点图与直方图
import numpy as np
import matplotlib.pyplot as plt

np.random.seed(42)

# 生成正态分布数据
x = np.random.randn(300)
y = np.random.randn(300)

plt.figure(figsize=(8, 3.8))

# 子图 1: 散点图
plt.subplot(1, 2, 1)
colors = np.sqrt(x**2 + y**2) # 与原点距离映射颜色
plt.scatter(x, y, c=colors, cmap='viridis', alpha=0.7)
plt.colorbar(label='Distance')
plt.title('Scatter Plot')
plt.xlabel('X')
plt.ylabel('Y')

# 子图 2: 直方图
plt.subplot(1, 2, 2)
plt.hist(x, bins=20, color='skyblue', edgecolor='black', alpha=0.8)
plt.title('Distribution Histogram')
plt.xlabel('Value')
plt.ylabel('Frequency')

plt.tight_layout()
plt.show()
`,
        verifyFunc: async run => {
            if (!run.figures) {
                return { success: false, msg: "❌ 尚未生成图表，请点击【运行程序 (F5)】运行代码！" };
            }
            return { success: true, msg: "🎉 漂亮！成功掌握双子图布局与数据分布可视化！" };
        }
    },
    {
        title: "Lesson 5: 综合实战 - 多子图与热力图",
        desc: "综合运用 NumPy 与 Matplotlib 绘制包含增长趋势图、柱状图 (Bar Chart) 和矩阵热力图 (Heatmap) 的多面板分析看板。",
        objectives: [
            "创建 2x2 网格面板布局 <code>plt.subplots(2, 2)</code>",
            "绘制 Category 柱状图 <code>bar()</code>",
            "绘制矩阵热力图 <code>imshow()</code>",
            "应用 <code>plt.tight_layout()</code> 自动微调边距"
        ],
        tips: "<code>imshow()</code> 可以直接将二维 NumPy 矩阵转换为色彩丰富的热力图，常用于相关系数分析。",
        initialCode: `# Lesson 5: 综合实战 - 多子图与热力图
import numpy as np
import matplotlib.pyplot as plt

np.random.seed(10)

fig, axs = plt.subplots(2, 2, figsize=(8, 5.5))

# 1. 折线趋势图
x = np.arange(1, 11)
axs[0, 0].plot(x, x**1.5, 'o-', color='#3498db')
axs[0, 0].set_title('Growth Trend')
axs[0, 0].grid(True, alpha=0.3)

# 2. 柱状图
categories = ['A', 'B', 'C', 'D', 'E']
values = [23, 45, 56, 78, 32]
axs[0, 1].bar(categories, values, color=['#e74c3c', '#2ecc71', '#9b59b6', '#f1c40f', '#e67e22'])
axs[0, 1].set_title('Category Sales')

# 3. 散点分布
sx = np.random.rand(50)
sy = sx * 2 + np.random.randn(50) * 0.2
axs[1, 0].scatter(sx, sy, color='#1abc9c', alpha=0.8)
axs[1, 0].set_title('Scatter Correlation')

# 4. 矩阵热力图 (Heatmap)
data_matrix = np.random.rand(6, 6)
im = axs[1, 1].imshow(data_matrix, cmap='magma')
fig.colorbar(im, ax=axs[1, 1])
axs[1, 1].set_title('Correlation Heatmap')

plt.tight_layout()
plt.show()
`,
        verifyFunc: async run => {
            if (!run.figures) {
                return { success: false, msg: "❌ 尚未生成图表，请运行代码！" };
            }
            return { success: true, msg: "🏆 恭喜！您已成功通关 NumPy 与 Matplotlib 核心教程！" };
        }
    }
];

// Initialize CodeMirror Editor
function initCodeMirror() {
    const textarea = document.getElementById('python-editor');
    editor = CodeMirror.fromTextArea(textarea, {
        mode: 'python',
        theme: 'default',
        lineNumbers: true,
        indentUnit: 4,
        tabSize: 4,
        indentWithTabs: false,
        lineWrapping: true,
        autoCloseBrackets: true,
        matchBrackets: true
    });

    editor.on('cursorActivity', () => {
        const pos = editor.getCursor();
        document.getElementById('editor-cursor-pos').innerText = `行 ${pos.line + 1}, 列 ${pos.ch + 1}`;
    });
}

// Initialize Pyodide WebAssembly Engine
async function initPyodideEngine() {
    const statusBadge = document.getElementById('pyodide-status');
    try {
        writeToShellLog("正在加载 WebAssembly Python 运行时...\n", "shell-stdout");
        await new Promise((done, failed) => { // 12 MB with its packages: fetched after the page is up
            const s = document.createElement('script');
            s.src = 'https://cdn.jsdelivr.net/pyodide/v0.26.2/full/pyodide.js';
            s.onload = done;
            s.onerror = () => failed(new Error('下载不了 Pyodide，请检查网络后刷新页面'));
            document.head.append(s);
        });
        pyodide = await loadPyodide({
            stdout: (text) => writeToShellLog(text + "\n", "shell-stdout"),
            stderr: (text) => writeToShellLog(text + "\n", "shell-stderr")
        });

        writeToShellLog("正在安装科学计算包: NumPy, Matplotlib...\n", "shell-stdout");
        await pyodide.loadPackage(["numpy", "matplotlib"]);

        // Configure matplotlib non-interactive Agg backend setup
        await pyodide.runPythonAsync(`
import matplotlib
matplotlib.use('Agg')
print("NumPy 和 Matplotlib 已就绪")
` + RUNNER);

        pyodideReady = true;
        statusBadge.className = "bg-green-600 text-white px-2 py-0.5 rounded font-mono font-semibold text-xs";
        statusBadge.innerHTML = `<i class="fa-solid fa-check mr-1"></i>Pyodide 就绪`;
        writeToShellLog(">>> 准备就绪，可以运行 Python 代码。\n", "shell-prompt");
    } catch (err) {
        console.error("Pyodide Load Error:", err);
        statusBadge.className = "bg-red-600 text-white px-2 py-0.5 rounded font-mono font-semibold text-xs";
        statusBadge.innerHTML = `<i class="fa-solid fa-triangle-exclamation mr-1"></i>加载失败`;
        writeToShellLog(`\n加载引擎失败: ${err.message}\n`, "shell-stderr");
    }
}

// Switch Lesson Curriculum
function switchLesson(index) {
    currentLessonIndex = parseInt(index);
    const lesson = lessons[currentLessonIndex];

    document.getElementById('lesson-title').innerText = lesson.title;
    document.getElementById('lesson-desc').innerHTML = lesson.desc;
    document.getElementById('lesson-tips').innerHTML = lesson.tips;
    document.getElementById('lesson-progress-badge').innerText = `课程 ${currentLessonIndex + 1}/5`;

    // Render Objectives
    const objList = document.getElementById('lesson-objectives');
    objList.innerHTML = lesson.objectives.map(o => `<li>${o}</li>`).join('');

    // Hide banner
    document.getElementById('solution-banner').classList.add('hidden');

    // Load initial code
    loadCurrentLessonCode();
}

function loadCurrentLessonCode() {
    const lesson = lessons[currentLessonIndex];
    editor.setValue(lesson.initialCode);
    editor.focus();
}

// Output formatting to Shell Console
function writeToShellLog(text, className = "shell-stdout") {
    const container = document.getElementById('shell-logs');
    const span = document.createElement('span');
    span.className = className;
    span.innerText = text;
    container.appendChild(span);

    const shellScroll = document.getElementById('shell-container');
    shellScroll.scrollTop = shellScroll.scrollHeight;
}

function clearShellConsole() {
    document.getElementById('shell-logs').innerHTML = '';
}

// Runs code in the main namespace and shows the figures it leaves open. `mode`: 'exec' for the editor, 'single' for the
// shell, where the value of an expression is printed, as in Python's own shell. Says whether it ended without an error.
const RUNNER = `
import sys, io, base64, traceback
import matplotlib.pyplot as plt

def _run_here(code, mode):
    if mode == 'exec':
        plt.close('all')
    ok = True
    try:
        exec(compile(code, '<editor>' if mode == 'exec' else '<shell>', mode), sys.modules['__main__'].__dict__)
    except BaseException as e:
        ok = False
        print(''.join(traceback.format_exception(type(e), e, e.__traceback__.tb_next)), end='', file=sys.stderr)
    figures = []
    for number in plt.get_fignums():
        buffer = io.BytesIO()
        plt.figure(number).savefig(buffer, format='png', bbox_inches='tight', dpi=120)
        figures.append(base64.b64encode(buffer.getvalue()).decode())
    plt.close('all')
    return [ok, figures]
`;
async function runPython(code, mode) {
    const answer = pyodide.globals.get('_run_here')(code, mode);
    const [ok, figures] = answer.toJs();
    answer.destroy();
    figures.forEach(addPlotImage);
    return { ok, figures: figures.length };
}

// Run the script in the editor
async function runPythonScript() {
    if (!pyodideReady) {
        writeToShellLog('Python 还没加载好，请稍候再运行。\n', 'shell-stderr');
        return { ok: false, figures: 0 };
    }
    writeToShellLog('\n======= 运行 script_module.py =======\n', 'shell-prompt');
    return runPython(editor.getValue(), 'exec');
}

// One line typed in the shell
async function handleShellInput(e) {
    if (e.key === 'Enter') {
        const inputEl = document.getElementById('shell-input');
        const command = inputEl.value.trim();
        if (!command) return;
        writeToShellLog(`>>> ${command}\n`, 'shell-prompt');
        shellHistory.push(command);
        shellHistoryIdx = shellHistory.length;
        inputEl.value = '';
        if (!pyodideReady) return writeToShellLog('Python 还没加载好，请稍候。\n', 'shell-stderr');
        await runPython(command, 'single');
    } else if (e.key === 'ArrowUp') {
        if (shellHistoryIdx > 0) {
            shellHistoryIdx--;
            document.getElementById('shell-input').value = shellHistory[shellHistoryIdx];
        }
    } else if (e.key === 'ArrowDown') {
        if (shellHistoryIdx < shellHistory.length - 1) {
            shellHistoryIdx++;
            document.getElementById('shell-input').value = shellHistory[shellHistoryIdx];
        } else {
            shellHistoryIdx = shellHistory.length;
            document.getElementById('shell-input').value = '';
        }
    }
}

// Matplotlib Plots Panel Renderer
function addPlotImage(base64Png) {
    const emptyState = document.getElementById('plot-empty-state');
    emptyState.classList.add('hidden');

    const gallery = document.getElementById('plot-gallery');
    const dataUrl = `data:image/png;base64,${base64Png}`;
    activePlots.push(dataUrl);

    const card = document.createElement('div');
    card.className = "bg-white dark:bg-gray-800 p-2 rounded border border-gray-300 dark:border-gray-700 shadow-sm w-full flex flex-col items-center group relative";

    card.innerHTML = `
        <img src="${dataUrl}" class="max-h-48 object-contain rounded cursor-pointer transition hover:opacity-95" data-zoom>
        <div class="mt-1 flex items-center justify-between w-full text-[11px] text-gray-500 border-t pt-1 border-gray-200 dark:border-gray-700">
            <span>Figure ${activePlots.length}</span>
            <div class="flex gap-2">
                <button data-zoom class="text-blue-600 hover:underline"><i class="fa-solid fa-magnifying-glass-plus"></i> 放大查看</button>
                <a href="${dataUrl}" download="plot_${activePlots.length}.png" class="text-green-600 hover:underline"><i class="fa-solid fa-download"></i> 保存</a>
            </div>
        </div>
    `;

    card.querySelectorAll('[data-zoom]').forEach(el => el.addEventListener('click', () => openPlotModal(dataUrl)));
    gallery.prepend(card);
}

function clearPlots() {
    activePlots = [];
    document.getElementById('plot-gallery').innerHTML = '';
    document.getElementById('plot-empty-state').classList.remove('hidden');
}

function downloadCurrentPlot() {
    if (activePlots.length === 0) {
        writeToShellLog("当前没有可下载的图表" + '\n', 'shell-stderr');
        return;
    }
    const a = document.createElement('a');
    a.href = activePlots[activePlots.length - 1];
    a.download = 'matplotlib_plot.png';
    a.click();
}

// Modal Controls
function openPlotModal(url) {
    document.getElementById('modal-plot-img').src = url;
    document.getElementById('modal-download-btn').href = url;
    document.getElementById('image-modal').classList.remove('hidden');
}

function closePlotModal() {
    document.getElementById('image-modal').classList.add('hidden');
}

// Solution Verification Logic
async function verifyLessonSolution() {
    if (!pyodideReady) {
        writeToShellLog("Pyodide 引擎加载中，请稍候..." + '\n', 'shell-stderr');
        return;
    }

    const banner = document.getElementById('solution-banner');
    banner.classList.remove('hidden', 'bg-green-100', 'text-green-800', 'bg-red-100', 'text-red-800');
    banner.innerHTML = `<i class="fa-solid fa-spinner fa-spin mr-1"></i>正在运行代码作业校验...`;
    banner.className = "p-3 rounded text-xs font-semibold bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-200";

    const run = await runPythonScript();
    const result = run.ok
        ? await lessons[currentLessonIndex].verifyFunc(run)
        : { success: false, msg: '❌ 代码没有运行成功，先看右侧 Shell 里的提示。' };

    if (result.success) {
        banner.className = "p-3 rounded text-xs font-semibold bg-green-100 border border-green-300 text-green-900 dark:bg-green-950 dark:border-green-800 dark:text-green-200";
        banner.innerHTML = `<i class="fa-solid fa-circle-check mr-1.5 text-base"></i>${result.msg}`;
    } else {
        banner.className = "p-3 rounded text-xs font-semibold bg-red-100 border border-red-300 text-red-900 dark:bg-red-950 dark:border-red-800 dark:text-red-200";
        banner.innerHTML = `<i class="fa-solid fa-circle-xmark mr-1.5 text-base"></i>${result.msg}`;
    }
}

const escapeHtml = s => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// Theme Switcher Logic
function toggleTheme() {
    const body = document.body;
    body.classList.toggle('dark-theme');
    const isDark = body.classList.contains('dark-theme');

    document.getElementById('theme-btn-text').innerText = isDark ? "经典白模式" : "暗黑模式";

    if (editor) {
        editor.setOption('theme', isDark ? 'dracula' : 'default');
    }
}

// Global Keyboard Shortcut Handlers (F5 to Run)
window.addEventListener('keydown', function (e) {
    if (e.key === 'F5') {
        e.preventDefault();
        runPythonScript();
    }
});

// The page
const ACTIONS = { runPythonScript, loadCurrentLessonCode, verifyLessonSolution, resetEditorCode: loadCurrentLessonCode, clearShellConsole, toggleTheme, downloadCurrentPlot, clearPlots, closePlotModal };
document.querySelectorAll('[data-do]').forEach(b => b.addEventListener('click', () => ACTIONS[b.dataset.do]()));
document.getElementById('lesson-select').addEventListener('change', e => switchLesson(e.target.value));
document.getElementById('shell-input').addEventListener('keydown', handleShellInput);
document.getElementById('image-modal').addEventListener('click', e => { if (e.target === e.currentTarget) closePlotModal(); });
window.addEventListener('keydown', e => { if (e.key === 'Escape') closePlotModal(); });

initCodeMirror();
switchLesson(0);
initPyodideEngine();
