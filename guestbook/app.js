const REPO_OWNER = 'ChanglinWu';
const REPO_NAME = 'ChanglinWu.github.io';
const FULL_REPO = `${REPO_OWNER}/${REPO_NAME}`;

let loadedIssues = [];

// "Write a message" opens GitHub's new-issue form with a ready-made template
const NEW_ISSUE_URL = `https://github.com/${FULL_REPO}/issues/new?` + new URLSearchParams({
    title: '[Guestbook] ',
    body: '<!-- 在这里写下你的留言，然后点击 Submit new issue 即可。 -->\n\n'
}).toString();
document.getElementById('new-issue-btn').href = NEW_ISSUE_URL;

// On Page Load
document.getElementById('refresh').addEventListener('click', fetchIssuesFromGitHub);
fetchIssuesFromGitHub();

// Fetch Issues using GitHub REST API
async function fetchIssuesFromGitHub() {
    const syncIcon = document.getElementById('sync-icon');
    if (syncIcon) syncIcon.classList.add('fa-spin');

    const container = document.getElementById('issues-list');
    container.innerHTML = `
        <div class="text-center py-10 text-cat-subtext space-y-2">
            <i class="fa-solid fa-circle-notch fa-spin text-2xl text-cat-mauve"></i>
            <p class="text-xs">正在读取留言</p>
        </div>
    `;

    try {
        const response = await fetch(`https://api.github.com/repos/${FULL_REPO}/issues?state=all&per_page=100`);

        if (!response.ok) {
            if (response.status === 404) {
                throw new Error(`仓库不存在或 Issues 功能未开启 (${response.status})`);
            }
            if ((response.status === 403 || response.status === 429) && response.headers.get('x-ratelimit-remaining') === '0') {
                const reset = Number(response.headers.get('x-ratelimit-reset')) * 1000;
                const when = reset ? new Date(reset).toLocaleTimeString() : '稍后';
                throw new Error(`GitHub 接口访问次数已达上限（每小时 60 次），请在 ${when} 后刷新，或直接去 GitHub 查看留言。`);
            }
            throw new Error(`GitHub API 响应错误 (${response.status})`);
        }

        const data = await response.json();
        // Filter out Pull Requests
        // The repository's issues hold other things too, such as feedback on YaMa: only those begun here are messages.
        loadedIssues = data.filter(item => !item.pull_request && /^\s*\[guestbook\]/i.test(item.title));

        renderIssues(loadedIssues);
        document.getElementById('issues-count').innerText = loadedIssues.length;
        document.getElementById('last-updated').innerText = `更新于: ${new Date().toLocaleTimeString()}`;

        document.getElementById('status').textContent = '已读取';
    } catch (err) {
        document.getElementById('status').textContent = '读取失败';
        container.innerHTML = `
            <div class="bg-cat-mantle rounded-xl p-6 border border-cat-red/40 text-center space-y-3">
                <i class="fa-solid fa-triangle-exclamation text-cat-red text-2xl"></i>
                <h3 class="text-sm font-bold text-cat-text">读不到留言</h3>
                <p class="text-xs text-cat-subtext font-sans">${escapeHtml(err.message)}</p>
                <div class="pt-2">
                    <a href="https://github.com/${FULL_REPO}/issues?q=is%3Aissue+in%3Atitle+Guestbook" target="_blank" rel="noopener" class="inline-block bg-cat-surface hover:bg-cat-overlay text-cat-teal text-xs px-3 py-1.5 rounded-lg transition">
                        <i class="fa-solid fa-arrow-up-right-from-square"></i> 去 GitHub 查看留言
                    </a>
                </div>
            </div>
        `;
    } finally {
        if (syncIcon) syncIcon.classList.remove('fa-spin');
    }
}

// Render Issue Preview Cards
function renderIssues(issues) {
    const container = document.getElementById('issues-list');

    if (!issues || issues.length === 0) {
        container.innerHTML = `
            <div class="bg-cat-mantle rounded-xl p-8 text-center text-cat-subtext space-y-3 border border-cat-surface">
                <i class="fa-regular fa-folder-open text-3xl text-cat-overlay"></i>
                <p class="text-xs font-sans">还没有留言。</p>
                <a href="${NEW_ISSUE_URL}" target="_blank" rel="noopener"
                   class="inline-block bg-cat-mauve text-cat-crust font-semibold px-4 py-1.5 rounded-lg text-xs transition hover:opacity-90">
                   写第一条
                </a>
            </div>
        `;
        return;
    }

    container.innerHTML = issues.map(issue => {
        const isClosed = issue.state === 'closed';
        const statusBg = isClosed ? 'bg-cat-mauve/20 text-cat-mauve border-cat-mauve/40' : 'bg-cat-green/20 text-cat-green border-cat-green/40';
        const statusIcon = isClosed ? 'fa-regular fa-circle-check' : 'fa-regular fa-circle-dot';

        const createdDate = new Date(issue.created_at).toLocaleDateString('zh-CN', {
            year: 'numeric', month: '2-digit', day: '2-digit'
        });

        // Body text snippet preview
        const bodySnippet = issue.body
            ? escapeHtml(issue.body.slice(0, 180)) + (issue.body.length > 180 ? '...' : '')
            : '<em class="text-cat-overlay">无详细描述内容</em>';

        // Labels HTML
        const labelsHtml = (issue.labels || []).map(lbl => `
            <span class="text-[10px] px-2 py-0.5 rounded-full border border-cat-surface text-cat-subtext" style="background-color: #${lbl.color}15">
                #${escapeHtml(lbl.name)}
            </span>
        `).join('');

        return `
            <div class="bg-cat-mantle hover:bg-cat-base rounded-xl p-4 border border-cat-surface hover:border-cat-overlay transition space-y-3">

                <!-- Card Header -->
                <div class="flex items-start justify-between gap-3">
                    <div class="flex items-center space-x-2.5 min-w-0">
                        <img src="${issue.user.avatar_url}" alt="${escapeHtml(issue.user.login)}" class="w-7 h-7 rounded-full border border-cat-surface">
                        <div class="truncate">
                            <a href="${issue.html_url}" target="_blank" class="text-sm font-bold text-cat-text hover:text-cat-mauve transition truncate inline-block">
                                #${issue.number} ${escapeHtml(issue.title.replace(/^\s*\[guestbook\]\s*/i, '') || '(无标题)')}
                            </a>
                            <div class="text-[11px] text-cat-subtext flex items-center gap-2">
                                <span>@${escapeHtml(issue.user.login)}</span>
                                <span>•</span>
                                <span>${createdDate}</span>
                            </div>
                        </div>
                    </div>

                    <!-- Status Badge -->
                    <span class="text-[10px] px-2.5 py-1 rounded-full border font-semibold flex items-center gap-1 shrink-0 ${statusBg}">
                        <i class="${statusIcon}"></i> ${issue.state.toUpperCase()}
                    </span>
                </div>

                <!-- Card Body Preview -->
                <div class="text-xs text-cat-subtext leading-relaxed font-sans bg-cat-crust/50 p-3 rounded-lg border border-cat-surface/50 whitespace-pre-wrap break-words">
                    ${bodySnippet}
                </div>

                <!-- Card Footer -->
                <div class="flex items-center justify-between text-xs pt-1">
                    <div class="flex flex-wrap gap-1.5 items-center">
                        ${labelsHtml}
                    </div>

                    <div class="flex items-center space-x-3 text-cat-subtext">
                        <a href="${issue.html_url}" target="_blank" class="hover:text-cat-mauve transition flex items-center gap-1 text-xs">
                            <i class="fa-regular fa-comment"></i>
                            <span>${issue.comments} 条回复</span>
                        </a>
                        <a href="${issue.html_url}" target="_blank" class="text-cat-teal hover:underline text-xs flex items-center gap-1">
                            <span>查看 Issue</span> <i class="fa-solid fa-arrow-right text-[10px]"></i>
                        </a>
                    </div>
                </div>

            </div>
        `;
    }).join('');
}

// Utility: HTML Sanitizer
function escapeHtml(str) {
    return String(str || '').replace(/[&<>"']/g, function(m) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[m];
    });
}

