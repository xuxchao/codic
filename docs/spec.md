# Codic MVP Specification

## Problem Statement

As a frontend engineer with Node.js experience, the user wants a local coding agent comparable to Codex without first learning Rust, building a model runtime, or forking a full code editor. Existing coding agents demonstrate the desired experience, but their implementations either use unfamiliar stacks, hide important behavior in closed-source components, or combine too many concerns to provide a practical starting point.

The initial product needs to let one developer work safely with a local repository through a desktop client. It must stream model activity, inspect and modify files, run development commands, show changes, request approval for risky actions, survive application restarts, and use Alibaba Cloud Qwen through its OpenAI-compatible API. The architecture must remain understandable to a TypeScript developer and leave room for later replacement of framework-managed agent behavior.

## Solution

Build Codic as a Windows-first, local-first desktop coding agent using TypeScript throughout the product. An Electron application will provide a React-based workbench, while an independent Node.js agent process will run Deep Agents and LangGraph. The processes will communicate through versioned JSON-RPC 2.0 messages transported as newline-delimited JSON over standard input and output.

The agent process will connect to Qwen through Alibaba Cloud's OpenAI-compatible endpoint. It will expose repository, shell, Git, and terminal capabilities only through a policy-enforcing tool gateway. The gateway will allow ordinary work inside the selected workspace while requiring explicit approval for sensitive actions. Every interaction will produce structured events that can be rendered live and persisted in SQLite for recovery and audit.

The first release will serve a single local user on Windows 11. It will provide task history, a conversation and execution timeline, approval handling, file diffs, cancellation, settings, and restart recovery. It will not attempt to replace the user's editor.

## User Stories

1. As a developer, I want to select a local repository as my workspace, so that the agent operates on the intended project.
2. As a developer, I want to create a new coding task, so that I can ask the agent to perform a focused piece of work.
3. As a developer, I want to reopen a previous task, so that I can continue work after closing the application.
4. As a developer, I want to see my tasks in a searchable history, so that I can find prior work quickly.
5. As a developer, I want model responses to stream as they are generated, so that the application feels responsive during long operations.
6. As a developer, I want tool calls to appear in the timeline, so that I understand what the agent is doing.
7. As a developer, I want running tools to expose their status and elapsed time, so that I can distinguish progress from a stalled task.
8. As a developer, I want command output to be expandable, so that detailed logs remain available without overwhelming the conversation.
9. As a developer, I want to cancel the active turn, so that I can stop an incorrect or expensive operation.
10. As a developer, I want cancellation to terminate descendant processes, so that stopped commands do not continue running in the background.
11. As a developer, I want the agent to read and search workspace files automatically, so that routine investigation does not require repeated confirmation.
12. As a developer, I want the agent to modify files within the selected workspace, so that it can implement requested changes.
13. As a developer, I want every file modification represented as a diff, so that I can review the exact change.
14. As a developer, I want to inspect all changes from the current task in one view, so that I can assess the task as a whole.
15. As a developer, I want ordinary builds, tests, and read-only Git commands to run automatically, so that normal verification remains efficient.
16. As a developer, I want dangerous commands to require approval, so that the agent cannot silently damage my environment.
17. As a developer, I want an approval request to show the exact command, working directory, and reason, so that I can make an informed decision.
18. As a developer, I want to approve or deny each sensitive action, so that I remain in control of side effects.
19. As a developer, I want workspace-external writes to be blocked until approved, so that unrelated files remain protected.
20. As a developer, I want dependency installation and network downloads to require approval, so that the agent cannot introduce software or transmit data silently.
21. As a developer, I want destructive file and Git-history operations to require approval, so that recovery remains possible.
22. As a developer, I want credential files to be denied by default, so that secrets are not exposed to the model.
23. As a developer, I want the agent to respect nested AGENTS.md instructions, so that repository-specific conventions apply to its work.
24. As a developer, I want machine-readable project settings to remain separate from natural-language instructions, so that configuration is predictable.
25. As a developer, I want to configure the Qwen model and compatible API endpoint, so that I can use my existing model provider.
26. As a developer, I want my API key encrypted at rest, so that it is not stored in plaintext configuration or task history.
27. As a developer, I want a development-time environment variable to override the stored API key, so that local debugging and CI are convenient.
28. As a developer, I want secrets removed from logs, events, and traces, so that diagnostics do not become a credential leak.
29. As a developer, I want incomplete tasks to recover after an application restart, so that crashes do not erase useful context.
30. As a developer, I want the recovered timeline to preserve messages, tools, approvals, and changes, so that resumed work remains understandable.
31. As a developer, I want each task associated with its workspace, branch, and commit state, so that historical results retain their repository context.
32. As a developer, I want token usage and model identity recorded, so that I can understand cost and model behavior.
33. As a developer, I want agent failures to appear as structured errors, so that I can distinguish model, protocol, tool, and process failures.
34. As a developer, I want the desktop client to restart a failed agent process safely, so that a backend crash does not require restarting the whole application.
35. As a developer, I want the renderer isolated from Node.js and operating-system APIs, so that displayed model content cannot directly access my machine.
36. As a developer, I want local diagnostics even when external observability is disabled, so that the product remains usable offline.
37. As a developer, I want Langfuse integration to be optional and disabled by default, so that no task data leaves my computer without configuration.
38. As a developer, I want sensitive content filtered before optional tracing, so that observability does not bypass local privacy controls.
39. As a developer, I want the agent protocol to be versioned, so that desktop and agent releases can detect incompatibility cleanly.
40. As a developer, I want protocol schemas to be shared by both processes, so that invalid messages are rejected consistently.
41. As a developer, I want logs separated from protocol output, so that diagnostic text cannot corrupt agent communication.
42. As a developer, I want the application to remain responsive during model and shell execution, so that long-running tasks do not freeze the interface.
43. As a developer, I want to continue using my existing code editor, so that adopting Codic does not require replacing my development workflow.
44. As a maintainer, I want model-provider integration isolated behind an adapter, so that another OpenAI-compatible provider can be added later.
45. As a maintainer, I want policy enforcement outside prompts and model reasoning, so that safety does not depend on model compliance.
46. As a maintainer, I want agent checkpoints separated from product event history, so that framework upgrades do not control the user-visible record.
47. As a maintainer, I want deterministic fake-model scenarios, so that agent workflows can be tested without API cost or nondeterminism.
48. As a maintainer, I want Windows-specific process and path behavior behind adapters, so that future platform support does not require rewriting the agent.
49. As a maintainer, I want protocol events to carry agent identifiers even in single-agent mode, so that future sub-agent support does not require a storage migration.
50. As a maintainer, I want the Deep Agents integration contained behind a runtime boundary, so that parts of the framework can be replaced as the implementation becomes better understood.

## Implementation Decisions

- The product will use a pnpm workspace and TypeScript project references. It will not introduce Turborepo or Nx in the first release.
- The system will contain a desktop application, an independent agent application, a shared protocol module, a configuration module, and shared platform utilities.
- The desktop shell will use Electron Forge. The renderer will use React, Vite, TypeScript, Radix UI primitives, Tailwind CSS, and Lucide icons.
- The renderer will have no direct Node.js access. Electron context isolation and renderer sandboxing will be enabled, and a narrow preload bridge will expose only validated application operations.
- The Electron main process will own window lifecycle, encrypted credential storage, native dialogs, application paths, and supervision of the agent child process.
- The agent will run in an independent Node.js process. Model calls, LangGraph execution, tool orchestration, repository access, shell processes, and persistence will not run in the renderer.
- Desktop-to-agent communication will use JSON-RPC 2.0 request, response, error, and notification semantics over newline-delimited JSON on standard input and output.
- Standard output from the agent process is reserved exclusively for protocol messages. Human-readable and structured diagnostic logs will use standard error and rotating local log files.
- The protocol will be versioned and validated at both boundaries with Zod. Startup will include an initialization handshake that exchanges client identity, protocol version, capabilities, and platform information.
- The top-level interaction model will be Thread, Turn, and Item. Items will include user messages, agent messages, reasoning summaries when available, tool calls, command executions, file changes, approval requests, usage records, and errors.
- Long-running operations will emit lifecycle notifications for start, incremental progress, completion, failure, and cancellation. Events will carry thread, turn, item, agent, and optional parent-agent identifiers.
- Backpressure will be bounded. Protocol overload and oversized messages will produce typed, retryable errors instead of unbounded buffering.
- Deep Agents for JavaScript will provide the initial agent harness, including planning, context management, filesystem-oriented workflows, and LangGraph integration.
- The first product release will expose only one main agent. Deep Agents sub-agent execution will not be enabled, although protocol and persistence schemas will retain agent hierarchy fields.
- The model adapter will use LangChain's OpenAI-compatible chat model integration with the Alibaba Cloud compatible endpoint. Model name, endpoint, timeout, and supported capability flags will be configurable.
- Startup validation will verify that the selected Qwen model supports streaming, tool calls, multi-turn tool results, and cancellation behavior required by the agent.
- Provider-specific details will remain inside a model adapter. UI, tools, policy rules, and persisted product events will not depend on Qwen response types.
- Deep Agents tools will not receive unrestricted operating-system access. All model-triggered capabilities will pass through a product-owned policy gateway.
- The policy gateway will resolve and canonicalize paths before authorization, reject traversal and link-based escapes, classify commands, request approvals, redact secrets, and record decisions.
- Workspace reads, searches, workspace-local edits, ordinary builds and tests, and read-only Git commands will be allowed by default.
- Workspace-external writes, dependency installation, network downloads, deletion, credential access, privileged execution, and Git-history mutation will require approval or be denied by policy.
- Sensitive files such as environment files, SSH keys, cloud credentials, and operating-system credential stores will be denied by default. Configuration will allow explicit, scoped exceptions later.
- Shell execution on Windows will default to PowerShell. Process execution will avoid shell interpolation where a direct executable and argument array can be used.
- Command cancellation will terminate the complete spawned process tree. Platform-specific process-tree behavior will be isolated behind an execution adapter.
- Git integration will initially call the installed Git executable. The product will capture repository root, branch, HEAD commit, dirty state, and diffs without embedding a complete Git implementation.
- File changes will be represented by structured before/after metadata and unified diffs. Large or binary content will be stored as referenced artifacts rather than embedded in protocol messages or SQLite rows.
- SQLite will persist the product event stream, task metadata, approval decisions, usage data, artifact references, and recovery state.
- LangGraph checkpoint data and the product event history will use separate logical stores or schemas. User-visible history must remain stable if the agent framework checkpoint format changes.
- Database writes will be transactional at turn and item boundaries. Event identifiers will be monotonic within a thread so that the renderer can resume from a known cursor without duplication.
- The API key will be encrypted using Electron safe storage and will never be placed in project configuration, command-line arguments, protocol history, or diagnostic logs.
- A development environment variable may override the encrypted key. The agent process will receive credentials through a private inherited channel rather than command-line parameters.
- The primary interface will be a compact three-column workbench: task history, conversation and execution timeline, and file changes or diff inspection.
- The timeline will render user and agent messages, tool lifecycle, approvals, command output, errors, and usage as distinct structured items.
- The client will support creating, opening, archiving, cancelling, and resuming tasks. Only one turn per task will execute at a time in the first release.
- Project instructions will support hierarchical AGENTS.md discovery from the workspace root toward the active working directory. More specific instructions will augment or override broader instructions according to a deterministic merge rule.
- Machine-readable project configuration will be stored separately from instruction documents and will cover model selection, endpoint, ignore rules, permission policy, and feature flags.
- Local structured logging will always be available. Optional Langfuse tracing will be disabled by default and will activate only after the user supplies configuration.
- Trace export will pass through redaction and size limits. API keys, denied-file content, full environment variables, and unbounded command or source output will not be exported.
- The first packaged release will target Windows 11. Platform-dependent filesystem, process, shell, and credential behavior will be encapsulated so that macOS and Linux support can be added later.

## Testing Decisions

- Tests will assert externally observable behavior rather than the internal node structure of Deep Agents or LangGraph. Framework implementation details are not product contracts.
- The primary and highest test seam will be the independent agent process as a black box. Tests will start the process, communicate through JSON-RPC over JSONL, provide a temporary workspace and deterministic fake model, and assert emitted events and resulting filesystem state.
- Black-box protocol scenarios will cover initialization, thread creation and recovery, turn streaming, tool progress, approvals, denial, cancellation, errors, process restart, cursor-based resumption, and protocol-version mismatch.
- Security scenarios will cover path traversal, symbolic-link or junction escapes, workspace boundary enforcement, sensitive-file denial, command classification, argument escaping, environment redaction, and unauthorized network or dependency operations.
- File-change scenarios will verify successful edits, conflicting edits, binary and large files, artifact references, unified diffs, ignored paths, and recovery after interruption between write and event persistence.
- Command scenarios will verify output streaming, exit codes, timeouts, PowerShell behavior, descendant-process termination, working-directory enforcement, and separation of standard error logs from standard output protocol messages.
- Persistence scenarios will verify transactional event ordering, idempotent replay, duplicate notification handling, task restoration, framework-checkpoint isolation, and migration behavior.
- Model adapter contract tests will validate streamed content, fragmented tool-call arguments, tool-call identifiers, multiple sequential tool calls, malformed responses, rate limits, timeouts, and cancellation. These tests will use recorded or synthetic responses by default.
- A manually triggered Qwen smoke test will verify the real compatible endpoint. It will not run in the default test suite because it is nondeterministic and incurs external cost.
- Electron end-to-end tests will cover only critical user journeys: configure credentials, select a workspace, create a task, observe streaming execution, approve or deny an action, inspect a diff, cancel a turn, and restore a task after restart.
- Renderer component tests will be limited to behavior that is difficult to exercise through the end-to-end seam, such as large timeline virtualization, diff rendering states, and accessible approval controls.
- Unit tests will cover pure protocol schemas, policy classification, canonical path decisions, redaction, instruction precedence, and platform adapters where a black-box process test would make failures needlessly opaque.
- The default test suite will require no model API key, network access, GitHub account, or external observability service.

## Out of Scope

- Supporting multiple users, organizations, shared workspaces, account management, billing, or remote multi-tenant execution.
- macOS and Linux release guarantees in the first version.
- Cloud-hosted sandboxes, remote containers, virtual machines, or worktree orchestration.
- A built-in source-code editor, Monaco editor, complete file explorer, Git commit interface, or replacement for VS Code.
- IDE extensions for VS Code, JetBrains products, or other editors.
- Public sub-agent execution, parallel agent work, multi-agent visualization, or concurrent writes to one workspace.
- A plugin marketplace or compatibility with every Codex, Claude Code, Gemini CLI, or OpenCode extension format.
- Full compatibility with CLAUDE.md or GEMINI.md instruction semantics.
- Autonomous dependency installation, unrestricted network access, or unrestricted shell execution.
- Training or hosting a language model, local model inference, or implementing model reasoning.
- Reimplementing the Deep Agents or LangGraph agent loop during the MVP.
- Automatic Git commits, pushes, pull requests, branch rewriting, or destructive repository cleanup.
- Automatic update infrastructure beyond producing an installable Windows build.
- Mandatory cloud telemetry or dependence on Langfuse for normal operation.

## Further Notes

- Public implementations of Codex, Gemini CLI, OpenCode, Cline, and Aider consistently separate interaction surfaces from agent capabilities, represent side effects as structured tools, and treat permission enforcement as a runtime concern. Codic intentionally follows these established boundaries.
- Codex App Server is the closest protocol precedent: it uses bidirectional JSON-RPC-style messages over JSONL and models user activity as threads, turns, and streamed items. Codic will adopt the architectural pattern without attempting wire compatibility in the MVP.
- Deep Agents explicitly assumes that a model can perform anything its tools permit. The policy gateway is therefore a security boundary, not an optional convenience layer.
- OpenAI-compatible APIs vary in streaming and tool-call behavior. Qwen capability verification is a release gate for the agent runtime, and provider quirks must remain localized to the adapter.
- The MVP should be implemented vertically. The first milestone should prove one complete path from Electron input through the agent process and Qwen tool call to an approved workspace edit and rendered diff before broadening the UI or tool catalog.
- Future work can replace individual Deep Agents behaviors behind the runtime boundary, add read-only exploration sub-agents, support more platforms, and expose CLI or IDE clients without changing the product protocol.
