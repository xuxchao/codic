# Issue 跟踪器：GitHub

本仓库的 Issue 和 PRD 均以 GitHub Issue 的形式保存。所有操作都使用 `gh` CLI 完成。

## 约定

- **创建 Issue**：`gh issue create --title "..." --body "..."`。正文有多行时使用 heredoc。
- **读取 Issue**：`gh issue view <number> --comments`，使用 `jq` 过滤评论，同时获取标签。
- **列出 Issue**：`gh issue list --state open --json number,title,body,labels,comments --jq '[.[] | {number, title, body, labels: [.labels[].name], comments: [.comments[].body]}]'`，并根据需要使用 `--label` 和 `--state` 过滤。
- **评论 Issue**：`gh issue comment <number> --body "..."`
- **添加/移除标签**：`gh issue edit <number> --add-label "..."` / `--remove-label "..."`
- **关闭 Issue**：`gh issue close <number> --comment "..."`

通过 `git remote -v` 推断仓库；在克隆出的仓库目录中运行时，`gh` 会自动完成此操作。当前仓库为 `xuxchao/codic`，其远程地址使用 SSH。

## 将 Pull Request 作为分诊入口

**是否将 PR 作为需求入口：否。** _（如果本仓库将外部 PR 视为功能请求，请设为 `yes`；`/triage` 会读取此标志。）_

设为 `yes` 后，PR 将使用与 Issue 相同的标签和状态，并通过对应的 `gh pr` 命令操作：

- **读取 PR**：使用 `gh pr view <number> --comments`，并通过 `gh pr diff <number>` 查看差异。
- **列出待分诊的外部 PR**：运行 `gh pr list --state open --json number,title,body,labels,author,authorAssociation,comments`，然后仅保留 `authorAssociation` 为 `CONTRIBUTOR`、`FIRST_TIME_CONTRIBUTOR` 或 `NONE` 的 PR（排除 `OWNER`、`MEMBER` 和 `COLLABORATOR`）。
- **评论/添加标签/关闭**：使用 `gh pr comment`、`gh pr edit --add-label`/`--remove-label`、`gh pr close`。

GitHub 的 Issue 和 PR 共用同一套编号，因此单独出现的 `#42` 可能是其中任意一种。先运行 `gh pr view 42` 判断；如果失败，再运行 `gh issue view 42`。

## 当技能要求“发布到 Issue 跟踪器”时

创建一个 GitHub Issue。

## 当技能要求“获取相关工单”时

运行 `gh issue view <number> --comments`。

## Wayfinding 操作

供 `/wayfinder` 使用。**地图（map）**是一个独立 Issue，**子 Issue（child）**则作为具体工单。

- **地图（Map）**：带有 `wayfinder:map` 标签的单个 Issue，其正文包含 Notes（笔记）、Decisions-so-far（目前的决策）和 Fog（尚不明确之处）。创建命令为 `gh issue create --label wayfinder:map`。
- **子工单（Child ticket）**：作为 GitHub 子 Issue 关联到地图的 Issue（通过 `gh api` 调用 sub-issues 端点）。如果未启用子 Issue，则把子工单加入地图正文的任务列表，并在子工单正文顶部写入 `Part of #<map>`。标签格式为 `wayfinder:<type>`，其中类型可以是 `research`、`prototype`、`grilling` 或 `task`。工单被认领后，将分配给负责推进的开发者。
- **阻塞关系（Blocking）**：使用 GitHub **原生 Issue 依赖关系**，这是规范且能在 UI 中看到的表达方式。通过 `gh api --method POST repos/<owner>/<repo>/issues/<child>/dependencies/blocked_by -F issue_id=<blocker-db-id>` 添加依赖边；其中 `<blocker-db-id>` 是阻塞项的数字型 **database id**，可通过 `gh api repos/<owner>/<repo>/issues/<n> --jq .id` 获取，_不能使用_ `#number` 或 `node_id`。GitHub 通过 `issue_dependencies_summary.blocked_by` 报告尚未关闭的阻塞项，这就是实时准入条件。如果依赖功能不可用，则在子工单正文顶部加入 `Blocked by: #<n>, #<n>`。只有所有阻塞项都已关闭，工单才算解除阻塞。
- **前沿查询（Frontier query）**：列出地图中仍处于打开状态的子工单（使用 `gh issue list --state open`，范围限定为地图的子 Issue 或任务列表），排除仍有未关闭阻塞项（`issue_dependencies_summary.blocked_by > 0`，或 `Blocked by` 行中包含未关闭的 Issue）以及已有负责人（assignee）的工单；按照地图中的顺序选择第一个可执行工单。
- **认领（Claim）**：运行 `gh issue edit <n> --add-assignee @me`。这是该会话进行的第一次写操作。
- **解决（Resolve）**：先运行 `gh issue comment <n> --body "<answer>"`，再运行 `gh issue close <n>`，最后在地图的 Decisions-so-far 中追加上下文指针（gist 及其链接）。
