import type { DrillUnitSeed } from "../types";

export const proDrill: DrillUnitSeed[] = [
  {
    skillId: "pro-technical-writing",
    levels: [
      [
        {
          teach:
            "Engineers write all the time: design docs, bug reports, pull request descriptions, status messages. Good technical writing has one goal: **the reader can understand and act on it without asking you questions.**\n\nThe reader is busy and was not inside your head while you worked. So you write for them, not for yourself. A note that makes perfect sense to you today may be useless to a teammate, or to you in three months.",
          question: {
            type: "mcq",
            prompt: "What is the main goal of technical writing?",
            options: ["The reader can understand and act without asking you", "To show how much work you did", "To record every detail, in case someone needs it later", "To sound formal and impressive"],
            answer: "The reader can understand and act without asking you",
            explanation: "Writing exists to transfer understanding so the reader can act. Showing effort or including everything makes the document longer, not more useful.",
          },
        },
        {
          teach:
            "Your **audience** is whoever will read the text. Before writing, ask: who are they, what do they already know, and what do they need to do after reading?\n\nA teammate on your project knows the jargon and the history. A manager may only need the decision and the risk. A new hire needs background and defined terms. The same facts get written differently for each one.",
          question: {
            type: "mcq",
            prompt: "You are updating a manager who is not an engineer. What should you lead with?",
            options: ["What happened and what you need from them", "The full list of code changes, so they can see the effort", "The names of the functions you edited", "A glossary of C++ terms"],
            answer: "What happened and what you need from them",
            explanation: "A non-technical reader needs the outcome and any decision they must make. Code-level detail can sit below for anyone who wants it.",
          },
        },
        {
          teach:
            "Put the **conclusion first**. Readers decide in the first few lines whether to keep reading, so give them the point at the top and the supporting detail after it.\n\nWeak: \"I looked at the logs, then checked the config, then restarted the service, and it turned out...\"\nStrong: \"The outage was caused by an expired certificate. I renewed it and service is restored. Details below.\"",
          question: {
            type: "truefalse",
            prompt: "It is best to tell the story in the order you did the work and reveal the conclusion at the end.",
            answer: "false",
            explanation: "Readers want the conclusion first. The chronological story can follow as supporting detail for those who need it.",
          },
        },
        {
          teach:
            "Clear writing is **short and specific**. Prefer short sentences, plain words, and concrete facts over vague ones.\n\nVague: \"The build is slow sometimes.\"\nSpecific: \"The CI build takes 14 minutes, up from 6 last week, after we added the integration tests.\"\n\nNumbers, names, and dates let the reader check your claim. Vague words like \"slow\", \"a lot\", or \"soon\" force them to guess.",
          question: {
            type: "mcq",
            prompt: "Which sentence is the most useful in a bug report?",
            options: ["Login fails with a 500 error for users with a plus sign in their email", "Login seems to be broken for some people", "Login has been failing for several users since some time last week, please take a look", "Login is acting weird again"],
            answer: "Login fails with a 500 error for users with a plus sign in their email",
            explanation: "It names the symptom, the error, and the trigger. The others describe a feeling and leave the reader to investigate from scratch.",
          },
        },
      ],
      [
        {
          teach:
            "A **design doc** is a short document written before you build something non-trivial. It lets others find problems while changes are still cheap. A common skeleton:\n\n- **Context**: the problem and why it matters now\n- **Goals** and **non-goals**\n- **Proposal**: what you plan to do\n- **Alternatives**: what else you considered\n- **Risks** and open questions",
          question: {
            type: "mcq",
            prompt: "When is the best time to write a design doc?",
            options: ["Before building, while changes are still cheap", "After the code is merged, when the design is final", "Only when something breaks", "Right before a release"],
            answer: "Before building, while changes are still cheap",
            explanation: "The point is to catch bad ideas early. A doc written after the fact only records a decision that can no longer be cheaply changed.",
          },
        },
        {
          teach:
            "**Non-goals** are things the project deliberately will not do. They look optional but they prevent scope creep and arguments, because reviewers stop asking for features you have said are out of scope.\n\nExample for a logging library: Goal: \"log from interrupt handlers without blocking.\" Non-goal: \"remote log shipping; a separate tool will do that.\" Now everyone knows where the edge of the project is.",
          question: {
            type: "mcq",
            prompt: "What is the purpose of a non-goals section?",
            options: ["To state what the project will not do, limiting scope", "To list the known bugs that the team plans to leave unfixed", "To record goals you failed to reach", "To list teammates who are not involved"],
            answer: "To state what the project will not do, limiting scope",
            explanation: "Non-goals draw the boundary of the work. They are not failures or ignored bugs, they are deliberate exclusions.",
          },
        },
        {
          teach:
            "Always include **alternatives considered**, and say why you rejected them. This shows the proposal is a choice and not the first idea that came to mind, and it saves reviewers from suggesting options you already ruled out.\n\nA good entry is one or two lines: \"Option B: use a mutex. Rejected because it can block in an interrupt context.\" State the reason, not just the name.",
          question: {
            type: "fill",
            prompt: "In a design doc, what must you include next to each rejected alternative?",
            answer: "the reason|why|a reason|reason for rejecting",
            explanation: "A bare list of options tells the reader nothing. The reason you rejected each one is what makes the section useful.",
          },
        },
        {
          teach:
            "Structure helps people skim. Use **headings** for sections, **bullet lists** for parallel items, and a **table** when comparing options on the same criteria. Keep paragraphs short, ideally one idea each.\n\nA good test: can a reader who only reads the headings and the first sentence of each section still learn the main points? If yes, the structure is working.",
          question: {
            type: "truefalse",
            prompt: "Good structure lets a skimming reader get the main points from headings and first sentences.",
            answer: "true",
            explanation: "Most readers skim first. Clear headings and strong opening sentences let them decide where to read closely.",
          },
        },
      ],
      [
        {
          teach:
            "A common failure is the **curse of knowledge**: once you know something, it is hard to remember not knowing it. You skip steps, use team jargon, and leave out context that feels obvious to you.\n\nThe fix is to define terms on first use, link or summarize background, and avoid unexplained abbreviations. Ask yourself, \"what would someone new to this project be missing?\"",
          question: {
            type: "mcq",
            prompt: "Your doc says \"after the HAL init, retry the DMA path\". A new teammate is lost. What is the root cause?",
            options: ["Unexplained jargon and missing context", "The doc is too short to be useful", "The doc uses too many bullet points", "The teammate did not read carefully"],
            answer: "Unexplained jargon and missing context",
            explanation: "The writer assumed knowledge the reader lacks. Blaming the reader misses that the doc should have defined terms.",
          },
        },
        {
          teach:
            "Get **review before you publish**. Ask someone from your intended audience to read it cold and tell you what they think the main point is. If they miss it, the writing is unclear, not the reader.\n\nAlso read your own draft after a break, or aloud. You will spot long sentences, repeated ideas, and gaps that were invisible while writing.",
          question: {
            type: "mcq",
            prompt: "A reviewer reads your doc and states the wrong main point. What should you do?",
            options: ["Revise the doc so the main point is clearer", "Explain they misread it and change nothing", "Add more detail to every section", "Remove the review and publish"],
            answer: "Revise the doc so the main point is clearer",
            explanation: "A cold reader's confusion is useful data about the writing. Piling on detail can bury the point further.",
          },
        },
        {
          teach:
            "**Length is a cost.** Every extra paragraph is time every reader spends. Cut what does not help the reader decide or act: repeated points, tangents, and a play-by-play of your debugging.\n\nBut do not cut so hard that you remove the reasoning. A decision with no rationale cannot be re-evaluated later when circumstances change. Keep the \"why\", trim the \"how I got there\".",
          question: {
            type: "mcq",
            prompt: "Which should you keep when trimming a design doc?",
            options: ["The reasoning behind the decision", "A timeline of every experiment you ran", "Repeated summaries of the same point", "Side notes unrelated to the proposal"],
            answer: "The reasoning behind the decision",
            explanation: "The rationale lets future readers judge whether the decision still holds. Experiment logs and repeats add length without helping that.",
          },
        },
        {
          teach:
            "Docs go stale. A wrong doc is worse than none because people trust it. Give each doc an **owner**, a **date**, and a **status** (draft, approved, superseded).\n\nWhen a decision changes, update the doc or mark it superseded and link the new one. Do not silently let old text contradict the code. Keeping a short decision log at the top of the doc also helps readers see what changed and why.",
          question: {
            type: "truefalse",
            prompt: "An outdated design doc is harmless as long as nobody edits it.",
            answer: "false",
            explanation: "Readers trust docs, so a stale one misleads them. It should be updated or clearly marked superseded.",
          },
        },
      ],
    ],
  },
  {
    skillId: "pro-code-reviews",
    levels: [
      [
        {
          teach:
            "A **code review** is when someone other than the author reads a change before it is merged into the shared code. In most teams the change arrives as a **pull request** (PR): a proposed set of edits that reviewers can read, comment on, and approve.\n\nReviews catch bugs early, spread knowledge about the code, and keep the style consistent. They are cheaper than finding the same problem in production.",
          question: {
            type: "mcq",
            prompt: "What is a pull request?",
            options: ["A proposed set of changes others can review before merging", "A command that downloads the latest code", "A bug report filed by a user", "A backup of the main branch"],
            answer: "A proposed set of changes others can review before merging",
            explanation: "A pull request is the unit of review. Downloading code is a pull or fetch, which is a different thing despite the name.",
          },
        },
        {
          teach:
            "What should a reviewer look for? A useful order:\n\n1. **Correctness**: does it do what it claims, including edge cases?\n2. **Design**: does it fit the existing structure, or add needless complexity?\n3. **Readability**: could a teammate understand it in six months?\n4. **Tests**: is the new behavior checked?\n\nStyle details such as spacing are best left to automatic tools.",
          question: {
            type: "mcq",
            prompt: "Which should a human reviewer care about most?",
            options: ["Whether the code is correct", "Whether lines are wrapped at the same column", "Whether the author used their favorite names", "Whether the diff is small enough to skim"],
            answer: "Whether the code is correct",
            explanation: "Correctness is the first thing a human must check. Formatting is better enforced by an automatic formatter so people can spend time on logic.",
          },
        },
        {
          teach:
            "Review the **code, not the person**. Comments are about the change, and they should be kind and specific.\n\nHarsh: \"You clearly don't understand ownership.\"\nBetter: \"This pointer may be freed before the callback runs. Could we store a copy instead?\"\n\nPhrasing feedback as a question or suggestion, with the reason, keeps the conversation about the problem and makes it easier to accept.",
          question: {
            type: "mcq",
            prompt: "Which review comment is the best?",
            options: ["This loop reads one past the end when n is 0. Could we guard that case?", "This is wrong.", "Why would anyone write a loop like this?", "I would never do it this way."],
            answer: "This loop reads one past the end when n is 0. Could we guard that case?",
            explanation: "It names the exact problem and suggests a fix. The others judge the author or give nothing to act on.",
          },
        },
        {
          teach:
            "Small changes get better reviews. A 50-line PR can be understood completely; a 2,000-line PR usually gets a quick \"looks good\" because nobody can hold it all in their head.\n\nAs an author, keep each PR to **one purpose**, write a description that explains what and why, and split unrelated cleanups into separate PRs.",
          question: {
            type: "truefalse",
            prompt: "Very large pull requests tend to receive less careful review.",
            answer: "true",
            explanation: "Reviewer attention is limited. The bigger the change, the more likely problems slip through unnoticed.",
          },
        },
      ],
      [
        {
          teach:
            "As an author, write a useful **PR description**. Say what changed, why it changed, and how you tested it. Call out anything risky or anything you want a second opinion on.\n\nA bare title like \"fix stuff\" forces the reviewer to reverse-engineer your intent from the diff. A paragraph of context saves them that time and gets you better feedback.",
          question: {
            type: "mcq",
            prompt: "Which three things should a PR description cover?",
            options: ["What changed, why, and how it was tested", "Who wrote it, when, and the ticket number only", "A list of every file touched", "Your opinion of the old code"],
            answer: "What changed, why, and how it was tested",
            explanation: "What, why, and testing give the reviewer the context they need. A list of files is already visible in the diff.",
          },
        },
        {
          teach:
            "Mark the **weight** of each comment so the author knows what is required. A common habit is to prefix minor, optional remarks with \"nit:\" (short for nitpick).\n\n\"nit: could rename `tmp` to `retryCount`.\"\n\nUnprefixed comments are expected to be addressed before merging. This stops small preferences from blocking an otherwise good change and shows which comments really matter.",
          question: {
            type: "mcq",
            prompt: "What does a \"nit:\" prefix on a review comment usually mean?",
            options: ["A minor, optional suggestion that should not block merging", "A critical bug that must be fixed", "A question the author must answer in person", "A request to revert the change"],
            answer: "A minor, optional suggestion that should not block merging",
            explanation: "\"nit\" marks low-priority polish. A blocking problem should be stated plainly without that prefix.",
          },
        },
        {
          teach:
            "Receiving a review is a skill too. Treat comments as information about your code, not a verdict on you.\n\nWhen you disagree, reply with your reasoning and evidence, and be open to being wrong. When you agree, make the change and reply \"done\". If a comment is unclear, ask. Resolving threads only after the reviewer is satisfied keeps nothing lost.",
          question: {
            type: "mcq",
            prompt: "You disagree with a reviewer's suggestion. What is the best response?",
            options: ["Explain your reasoning and listen to theirs", "Ignore it and merge", "Apply it silently to avoid conflict", "Close the PR and start over"],
            answer: "Explain your reasoning and listen to theirs",
            explanation: "A short, reasoned reply resolves real disagreements. Ignoring or silently complying leaves the issue unsettled.",
          },
        },
        {
          teach:
            "Let machines do the mechanical checks. A **linter** flags suspicious patterns, a **formatter** fixes whitespace and layout, and **CI** (continuous integration) runs the build and tests on every PR.\n\nWhen these run automatically, reviewers do not spend comments on spacing or on code that does not compile. Human attention goes to design, logic, and risk.",
          question: {
            type: "fill",
            prompt: "What automatically runs the build and tests on every pull request?",
            answer: "CI|continuous integration",
            explanation: "CI runs checks on each change so reviewers do not have to. A linter and formatter handle style, but CI is what runs build and tests.",
          },
        },
      ],
      [
        {
          teach:
            "Reviewing well takes judgment about **risk**. Spend most of your attention where a mistake costs the most: concurrency, memory ownership, error handling, security boundaries, and public interfaces. A typo in a log message deserves one glance; a lock taken in the wrong order deserves a slow read.\n\nAsk, \"what happens when this fails?\" Most bugs live on the unhappy path.",
          question: {
            type: "mcq",
            prompt: "Where should a reviewer slow down the most?",
            options: ["Locking, ownership, and error-handling code", "Comment wording", "Variable names in test helpers", "Blank lines between functions"],
            answer: "Locking, ownership, and error-handling code",
            explanation: "These areas fail in subtle ways and cost the most when wrong. Wording and layout are low-risk and quick to fix later.",
          },
        },
        {
          teach:
            "A **rubber stamp** is an approval without a real read: \"LGTM\" (looks good to me) on a large diff after thirty seconds. It feels polite but gives false confidence, since the author now believes someone checked.\n\nIf you cannot review something properly, say so. Ask for a smaller change, a walkthrough, or another reviewer. An honest \"I only looked at the tests\" is far more useful than an empty approval.",
          question: {
            type: "mcq",
            prompt: "You do not understand a large part of a PR. What should you do?",
            options: ["Say so and ask for a walkthrough or another reviewer", "Approve to keep things moving", "Reject it without a reason", "Skim it and approve anyway"],
            answer: "Say so and ask for a walkthrough or another reviewer",
            explanation: "Approving what you did not understand gives the author false assurance. Being honest about the gap protects the code.",
          },
        },
        {
          teach:
            "Speed matters. A PR left waiting for days blocks the author, grows merge conflicts, and teaches people to batch up even bigger changes. Aim to respond within a working day, even if the response is only \"I will look this afternoon.\"\n\nThere is a tradeoff: do not trade away depth for speed on risky code. Reply quickly, but review thoroughly where it counts.",
          question: {
            type: "truefalse",
            prompt: "Slow reviews are harmless because the code gets more careful thought.",
            answer: "false",
            explanation: "Long waits block the author and cause conflicts and bigger batches. Prompt, focused review is better than slow review.",
          },
        },
        {
          teach:
            "Reviews can go wrong socially. Watch for **bikeshedding**: long debates over trivial choices, like a variable name, while the risky part goes unexamined. Watch for **drive-by** rewrites, where a reviewer demands their own style rather than fixing a real problem.\n\nA useful rule: if something is a matter of taste and the code is correct and readable, accept the author's choice and move on.",
          question: {
            type: "mcq",
            prompt: "Two reviewers argue for an hour about a variable name while a missing null check goes unnoticed. What is this?",
            options: ["Bikeshedding", "Pair programming", "Rubber stamping", "Refactoring"],
            answer: "Bikeshedding",
            explanation: "Bikeshedding is heavy debate on trivial details while important issues are ignored. Rubber stamping is approving without reading.",
          },
        },
      ],
    ],
  },
  {
    skillId: "pro-git-internals",
    levels: [
      [
        {
          teach:
            "**Git** is a tool that records the history of a project's files so you can go back, compare, and work with others. A **repository** (repo) is the project folder plus a hidden `.git` folder where git stores that history.\n\nA **commit** is one saved snapshot of the whole project at a moment in time, with a message and an author. History is a chain of commits, each one pointing to the one before it.",
          question: {
            type: "mcq",
            prompt: "What is a commit?",
            options: ["A saved snapshot of the project with a message", "A copy of the remote server", "A temporary list of changed files", "A branch name"],
            answer: "A saved snapshot of the project with a message",
            explanation: "A commit records the state of the project at one moment. Branches are names that point at commits, they are not commits themselves.",
          },
        },
        {
          teach:
            "Git identifies everything with a **hash**: a long string like `3f9a1c2...` computed from the content. Same content always gives the same hash, and a tiny change gives a completely different one.\n\nA commit's hash is its ID. You usually only need the first 7 or so characters to refer to it. Because the hash depends on the content, git can detect any corruption or tampering.",
          question: {
            type: "truefalse",
            prompt: "A tiny change to a commit's content produces a completely different hash.",
            answer: "true",
            explanation: "The hash is computed from the content, so even a small change gives a totally different ID.",
          },
        },
        {
          teach:
            "A **branch** is just a movable name that points at one commit. When you make a new commit on a branch, the name moves forward to it. Creating a branch costs almost nothing, because git only writes a tiny pointer.\n\n**HEAD** is a special pointer that says where you are right now. Usually it points at a branch name, which points at the latest commit.",
          question: {
            type: "mcq",
            prompt: "What is a git branch?",
            options: ["A movable name pointing at a commit", "A full copy of all project files", "A folder inside .git holding history", "A type of merge"],
            answer: "A movable name pointing at a commit",
            explanation: "A branch is only a pointer, which is why creating one is instant. It does not copy files.",
          },
        },
        {
          teach:
            "Git has three areas you move changes through:\n\n- **Working directory**: your files as you edit them\n- **Staging area** (index): the changes you picked for the next commit\n- **Repository**: the saved commits\n\n`git add` moves changes into staging. `git commit` saves what is staged as a new commit. Staging lets you build a commit from just some of your edits.",
          question: {
            type: "mcq",
            prompt: "You edited three files but ran `git add` on only one. What does `git commit` save?",
            options: ["Only the one staged file", "All three files", "None until you push", "Only the newest edited file"],
            answer: "Only the one staged file",
            explanation: "A commit saves exactly what is staged. Unstaged edits stay in your working directory for a later commit.",
          },
        },
      ],
      [
        {
          teach:
            "The everyday commands:\n\n```sh\ngit status        # what changed, what is staged\ngit add file.c    # stage a file\ngit commit -m \"Fix timer overflow\"\ngit log --oneline # short history\ngit diff          # unstaged changes\n```\n\nRun `git status` often. It tells you the state of all three areas and often suggests the next command.",
          question: {
            type: "mcq",
            prompt: "Which command shows what has changed and what is staged?",
            options: ["git status", "git log", "git commit", "git branch"],
            answer: "git status",
            explanation: "git status summarizes working directory and staging. git log lists past commits instead.",
          },
        },
        {
          teach:
            "Branch and switch with:\n\n```sh\ngit switch -c fix-timer   # create and move to a new branch\ngit switch main           # go back to main\ngit branch                # list branches\n```\n\nOlder guides use `git checkout`, which does the same job plus others. Work on a separate branch for each task, so `main` stays stable while you experiment.",
          question: {
            type: "fill",
            prompt: "Which git command creates a new branch and switches to it? Give the command with its flag.",
            answer: "git switch -c|git checkout -b|switch -c",
            explanation: "`git switch -c name` creates and switches in one step. `git checkout -b name` is the older equivalent.",
          },
        },
        {
          teach:
            "**Merging** combines the work of one branch into another:\n\n```sh\ngit switch main\ngit merge fix-timer\n```\n\nIf the branches changed different lines, git joins them and makes a **merge commit** with two parents. If both changed the same lines, git stops with a **conflict**: it marks both versions in the file and you pick the final text, then `git add` and commit.",
          question: {
            type: "mcq",
            prompt: "When does git report a merge conflict?",
            options: ["When both branches changed the same lines", "Whenever two branches exist", "When a branch is older than main", "When commit messages are too long"],
            answer: "When both branches changed the same lines",
            explanation: "Git can auto-join edits to different parts of a file. It only needs a human when it cannot tell which version of the same lines to keep.",
          },
        },
        {
          teach:
            "Working with others uses a **remote**: a copy of the repo on a server, conventionally named `origin`.\n\n```sh\ngit fetch          # download new commits, change nothing locally\ngit pull           # fetch, then merge into your branch\ngit push           # upload your commits\n```\n\n`fetch` is the safe way to look first. `pull` is fetch plus a merge, so it can change your branch.",
          question: {
            type: "mcq",
            prompt: "Which command downloads new commits but does not change your current branch?",
            options: ["git fetch", "git pull", "git push", "git merge"],
            answer: "git fetch",
            explanation: "fetch only updates your knowledge of the remote. pull also merges, which modifies your branch.",
          },
        },
      ],
      [
        {
          teach:
            "Inside `.git`, everything is an **object**, stored by its hash. There are four kinds:\n\n- **blob**: the contents of one file\n- **tree**: a directory listing of names pointing to blobs and other trees\n- **commit**: points to a tree (the snapshot), parent commit(s), and a message\n- **tag**: a named label on an object\n\nA commit is a snapshot of the whole tree, not a diff.",
          question: {
            type: "mcq",
            prompt: "What does a git commit object point to for its snapshot?",
            options: ["A tree", "A blob only", "A diff patch", "A branch"],
            answer: "A tree",
            explanation: "A commit points to a tree, which lists the files and folders at that moment. Diffs are computed on demand by comparing trees.",
          },
        },
        {
          teach:
            "**Rebase** moves your commits to start from a different base. Instead of a merge commit, it replays each of your commits on top of the target branch, producing **new commits** with new hashes.\n\n```sh\ngit switch fix-timer\ngit rebase main\n```\n\nThe result is a straight, linear history. Merge keeps the true history and shows when branches joined; rebase gives a cleaner story but rewrites commits.",
          question: {
            type: "mcq",
            prompt: "After `git rebase main`, how do your branch's commits compare to before?",
            options: ["They are new commits with new hashes", "They keep the same hashes", "They are deleted", "They are merged into one commit"],
            answer: "They are new commits with new hashes",
            explanation: "Rebase replays commits onto a new base, and the hash depends on the parent, so every replayed commit gets a new ID.",
          },
        },
        {
          teach:
            "Rewriting history has a golden rule: **never rebase or force-push commits others already have.** If teammates built on your old commits, the replaced ones will conflict with theirs and cause confusion.\n\nRebasing your own **unpublished** work is fine and common. Once a branch is shared, prefer merge, or coordinate clearly before rewriting.",
          question: {
            type: "truefalse",
            prompt: "It is safe to rebase a branch that teammates have already pulled and built on.",
            answer: "false",
            explanation: "Rebase creates new commits, so teammates' copies no longer match yours. Rewrite only history that is not shared.",
          },
        },
        {
          teach:
            "**Bisect** finds the commit that introduced a bug using binary search. You mark one commit good and one bad, and git checks out the middle for you to test:\n\n```sh\ngit bisect start\ngit bisect bad          # current commit is broken\ngit bisect good v1.2    # this older one worked\n# test, then run git bisect good or bad each time\ngit bisect reset        # finish\n```\n\nIt needs only about log2(N) tests for N commits.",
          question: {
            type: "mcq",
            prompt: "About how many tests does bisect need to find the bad commit among 1000 commits?",
            options: ["About 10", "About 100", "About 500", "All 1000"],
            answer: "About 10",
            explanation: "Each test halves the range, and 2 to the 10th is 1024. Testing every commit would be linear, which is what bisect avoids.",
          },
        },
      ],
    ],
  },
  {
    skillId: "pro-reading-specs",
    levels: [
      [
        {
          teach:
            "A **specification** (spec) is the official document that says exactly how a chip, protocol, or standard behaves. Examples: a **datasheet** for a chip, a **reference manual** for a whole microcontroller family, and an **RFC** (Request for Comments) that defines an internet protocol.\n\nWhen blog posts and the spec disagree, the spec wins. Learning to read them is how you stop guessing.",
          question: {
            type: "mcq",
            prompt: "A tutorial and the chip's datasheet disagree about a register behavior. Which do you trust?",
            options: ["The datasheet", "The tutorial, since it is simpler", "Whichever is newer on the web", "The one with more examples"],
            answer: "The datasheet",
            explanation: "The datasheet is the authoritative source from the manufacturer. A tutorial may be wrong, outdated, or for a different chip.",
          },
        },
        {
          teach:
            "Specs are long, and you are not meant to read them front to back. Read in layers:\n\n1. The **overview** or block diagram: what the thing is and how parts connect\n2. The **table of contents**: find the section for your question\n3. The **detail** for just that part: registers, timing, rules\n\nThe goal is to answer one specific question, then stop.",
          question: {
            type: "mcq",
            prompt: "What is the best way to approach a 1,500-page reference manual?",
            options: ["Find the section that answers your question", "Read it cover to cover first", "Skip it and search forums", "Read only the last chapter"],
            answer: "Find the section that answers your question",
            explanation: "Manuals are reference material. Targeted reading is faster than reading everything, and more reliable than forum answers.",
          },
        },
        {
          teach:
            "A **register** is a small memory-like location inside a chip that controls or reports hardware. Each register is made of **bits**, and the spec has a **register map** showing what each bit does.\n\nFor example, a bit named `EN` might turn a peripheral on when set to 1. A bit named `BUSY` might read 1 while the hardware is working. Reading the bit descriptions tells you exactly what to write.",
          question: {
            type: "truefalse",
            prompt: "A register map's bit descriptions say what each bit controls or reports.",
            answer: "true",
            explanation: "Each bit field is documented so you know what setting or reading it does.",
          },
        },
        {
          teach:
            "Specs use precise words. In many standards, **MUST** means required, **SHOULD** means recommended but allowed to skip with good reason, and **MAY** means optional. RFCs define these capitalized words formally.\n\nSo \"the client MUST send a header\" is a rule you cannot break, while \"the client MAY send a header\" is up to you. A single word changes what you must build.",
          question: {
            type: "mcq",
            prompt: "An RFC says a server \"MUST\" reject malformed input. What does that mean?",
            options: ["Rejecting it is required", "Rejecting it is optional", "Rejecting it is only a suggestion", "Rejecting it is forbidden"],
            answer: "Rejecting it is required",
            explanation: "MUST marks a mandatory requirement. SHOULD is a recommendation and MAY is optional.",
          },
        },
      ],
      [
        {
          teach:
            "A datasheet usually has sections for **electrical characteristics** (voltage and current limits), **pin descriptions**, **timing**, and **absolute maximum ratings**. The absolute maximums are limits you must never exceed or the part can be damaged, even briefly.\n\nOperating conditions are different: they describe the range in which the chip is guaranteed to work correctly.",
          question: {
            type: "mcq",
            prompt: "What do absolute maximum ratings describe?",
            options: ["Limits beyond which damage can occur", "The normal range for best performance", "The typical power use", "The recommended price"],
            answer: "Limits beyond which damage can occur",
            explanation: "Going past absolute maximums risks damage. The normal guaranteed range is listed separately under operating conditions.",
          },
        },
        {
          teach:
            "Timing diagrams show signals over time. Time runs left to right, and each line is a signal going high or low. Labels like `tSU` (setup time) and `tH` (hold time) give the required gaps, usually with a **minimum** or **maximum** value in a table.\n\nIf the spec says setup time is at least 10 ns, your signal must be stable for 10 ns or more before the clock edge.",
          question: {
            type: "mcq",
            prompt: "A table lists setup time `tSU` with a minimum of 10 ns. What must your design do?",
            options: ["Keep the data stable at least 10 ns before the clock edge", "Keep the data stable no more than 10 ns", "Wait 10 seconds before starting", "Change data exactly on the edge"],
            answer: "Keep the data stable at least 10 ns before the clock edge",
            explanation: "A minimum setup time is a lower bound on how early data must be ready. Changing exactly on the edge violates it.",
          },
        },
        {
          teach:
            "To configure hardware you often change **some bits without touching others**. In C, set a bit with OR, clear it with AND of the inverted mask:\n\n```c\nREG |= (1u << 3);    // set bit 3\nREG &= ~(1u << 3);   // clear bit 3\n```\n\nFirst check the spec for each bit's access type: read-write, read-only, or write-1-to-clear. Writing the wrong way can silently do nothing or clear flags you meant to keep.",
          question: {
            type: "output",
            prompt: "If `REG` is 0b0000, what is its value after `REG |= (1u << 2);`?",
            code: "unsigned REG = 0;\nREG |= (1u << 2);",
            options: ["0b0100", "0b0010", "0b1000", "0b0101"],
            answer: "0b0100",
            explanation: "1 shifted left by 2 is binary 100. OR-ing sets that bit and leaves the rest alone.",
          },
        },
        {
          teach:
            "Specs also have **errata**: a list of known bugs in the silicon itself, with workarounds. If a peripheral behaves strangely, check the errata document for your exact chip and revision before assuming your code is wrong.\n\nAlso check the **revision** of the part on your board. A feature described in the manual may not exist, or may differ, in an older revision.",
          question: {
            type: "mcq",
            prompt: "A peripheral misbehaves despite correct code. What should you check?",
            options: ["The errata for your chip revision", "A newer compiler only", "Whether the board is plugged into USB", "The code comments"],
            answer: "The errata for your chip revision",
            explanation: "Known hardware bugs are published in errata with workarounds. Chasing a bug that is in the silicon wastes days.",
          },
        },
      ],
      [
        {
          teach:
            "Specs are not always clear. Common traps: a value given in different units on different pages, a footnote that changes a table entry, and text that says one thing while a diagram shows another.\n\nWhen you find a conflict, do not guess. Check the revision history, read the footnotes, look for errata, and if needed test the behavior on real hardware.",
          question: {
            type: "mcq",
            prompt: "A table and a paragraph in the manual disagree. What is the best next step?",
            options: ["Check footnotes and errata, then verify on hardware", "Use whichever value is easier", "Ignore both and use a tutorial", "Average the two values"],
            answer: "Check footnotes and errata, then verify on hardware",
            explanation: "Conflicts are usually resolved by a footnote or erratum, and hardware testing confirms. Picking arbitrarily is how subtle bugs begin.",
          },
        },
        {
          teach:
            "**Typical** values in a datasheet are averages seen in testing. **Min** and **max** are guaranteed limits across temperature, voltage, and manufacturing variation. Design to min and max, not to typical.\n\nIf a pin sources a typical 20 mA but the guaranteed minimum is 8 mA, a circuit that needs 12 mA may work on your bench and fail on another unit.",
          question: {
            type: "mcq",
            prompt: "Which value should a reliable design depend on?",
            options: ["The guaranteed min or max", "The typical value", "The best case seen on your bench", "A rounded average"],
            answer: "The guaranteed min or max",
            explanation: "Only min and max are guaranteed across all parts and conditions. Typical numbers describe a middle case that some units will miss.",
          },
        },
        {
          teach:
            "Some registers have special access rules. **Write-1-to-clear** (W1C) bits clear when you write a 1 to them and ignore writes of 0. **Read-to-clear** bits clear when you read the register. **Reserved** bits should be left as documented, often written as 0, or preserved.\n\nA read-modify-write on a W1C register can accidentally clear flags you never meant to touch.",
          question: {
            type: "mcq",
            prompt: "A status flag is write-1-to-clear. How do you clear only that flag?",
            options: ["Write a 1 to just that bit", "Write a 0 to that bit", "Read the register then write it back", "Set the whole register to 0xFF"],
            answer: "Write a 1 to just that bit",
            explanation: "Writing 1 to the flag's bit clears it, and 0s leave other bits alone. Writing it back after a read would clear every flag that was set.",
          },
        },
        {
          teach:
            "Keep notes as you read. Record the page, section, and revision number next to each decision, for example in a code comment: \"per reference manual, section on clock setup, required before enabling the peripheral.\"\n\nThe next person, or you in six months, can verify the claim. Without a citation, a magic number in code is just something nobody dares change.",
          question: {
            type: "truefalse",
            prompt: "Citing the spec section next to a hardware setting in code helps future maintainers verify it.",
            answer: "true",
            explanation: "A citation turns an unexplained value into a checkable fact. It also shows which document revision the decision relied on.",
          },
        },
      ],
    ],
  },
  {
    skillId: "pro-software-architecture",
    levels: [
      [
        {
          teach:
            "**Software architecture** is how a program is divided into parts and how those parts are allowed to talk to each other. It matters because code that is hard to change slows every future feature.\n\nA good architecture lets you change one part, for example swapping a sensor driver, without rewriting the rest. The parts are often called **modules** or **components**.",
          question: {
            type: "mcq",
            prompt: "What is the main benefit of good architecture?",
            options: ["Parts can change without rewriting everything", "The code compiles faster", "Fewer files exist", "Nobody needs to read the code"],
            answer: "Parts can change without rewriting everything",
            explanation: "Architecture is about changeability. Compile speed or file count may shift, but they are not the point.",
          },
        },
        {
          teach:
            "**Modularity** means splitting a system into pieces, each with one clear job. A module hides its inner details and offers a small set of functions others can call.\n\nThink of a car: you use the steering wheel without knowing how the rack works. Each module should be understandable on its own, and its internals should be changeable without breaking users.",
          question: {
            type: "mcq",
            prompt: "What should a well-designed module expose to others?",
            options: ["A small set of functions, hiding its internals", "All of its variables", "Its full source layout", "Nothing at all"],
            answer: "A small set of functions, hiding its internals",
            explanation: "Hiding internals lets you change them freely. Exposing everything couples other code to details that may later change.",
          },
        },
        {
          teach:
            "**Coupling** is how much one module depends on another. **Tight** coupling means a change in one forces changes in the other. **Loose** coupling means they interact through a small, stable surface.\n\nAim for loose coupling between modules. If changing the file format breaks the display code, those two are tightly coupled, and something is probably misplaced.",
          question: {
            type: "mcq",
            prompt: "Changing a log file's format forces edits in the unrelated UI code. What does this show?",
            options: ["The modules are tightly coupled", "The modules are loosely coupled", "The code is well tested", "The UI is modular"],
            answer: "The modules are tightly coupled",
            explanation: "A change that spreads to unrelated code means they depend on each other's details. Loose coupling would contain the change.",
          },
        },
        {
          teach:
            "**Cohesion** is how closely the contents of one module belong together. A cohesive module does one thing well, such as \"parse messages\". A module that mixes parsing, file saving, and drawing is low in cohesion.\n\nThe usual goal is **high cohesion inside** each module and **loose coupling between** modules. Together they make code easy to understand and change.",
          question: {
            type: "fill",
            prompt: "Good design aims for high cohesion inside modules and what kind of coupling between them?",
            answer: "loose|low|loose coupling",
            explanation: "Related things belong together, and separate modules should depend on each other as little as possible. Tight coupling is the opposite of the goal.",
          },
        },
      ],
      [
        {
          teach:
            "An **interface** is the agreed contract between modules: the functions, their inputs, outputs, and rules. In C and C++ it is often a header file. Users depend on the interface, never on the implementation.\n\n```cpp\nclass Sensor {\npublic:\n  virtual ~Sensor() = default;\n  virtual int readTemp() = 0;\n};\n```\n\nAny class that implements `readTemp` can be used wherever a `Sensor` is expected.",
          question: {
            type: "mcq",
            prompt: "Why do callers depend on an interface instead of a concrete class?",
            options: ["The implementation can change without breaking callers", "It makes the program run faster", "It removes the need for tests", "It hides the code from the compiler"],
            answer: "The implementation can change without breaking callers",
            explanation: "As long as the contract holds, the inside can be swapped. Performance is not the reason, and a virtual call is usually no faster.",
          },
        },
        {
          teach:
            "**Layering** organizes modules in levels where each layer uses only the layer beneath it. A firmware example: application on top, then a device-driver layer, then the hardware-access layer at the bottom.\n\nThe rule: dependencies point **downward**. If the hardware layer calls into the application, the layering is broken and the bottom can no longer be reused or tested alone.",
          question: {
            type: "truefalse",
            prompt: "In a layered design, lower layers should depend on higher layers.",
            answer: "false",
            explanation: "Dependencies should point downward only. A lower layer that knows about a higher one cannot be reused independently.",
          },
        },
        {
          teach:
            "**Dependency injection** means giving a module the things it needs from outside, rather than letting it create them itself.\n\n```cpp\nclass Logger {\n  Sensor& s_;\npublic:\n  explicit Logger(Sensor& s) : s_(s) {}\n};\n```\n\nBecause `Logger` receives a `Sensor`, a test can pass in a fake one with fixed readings. No real hardware is needed.",
          question: {
            type: "mcq",
            prompt: "What is the main testing benefit of passing a Sensor into Logger?",
            options: ["You can supply a fake sensor in tests", "The Sensor runs faster", "The Logger needs no constructor", "The compiler removes the Sensor"],
            answer: "You can supply a fake sensor in tests",
            explanation: "Injecting the dependency lets tests substitute a controlled fake. It does not change speed or remove anything.",
          },
        },
        {
          teach:
            "An **ADR** (Architecture Decision Record) is a short note capturing one important design decision: the **context**, the **decision**, and the **consequences**. Teams keep them in the repo next to the code.\n\nAn ADR answers \"why is it built this way?\" months later, when the people who decided have moved on. It is short, dated, and not rewritten: if the decision changes, write a new ADR that supersedes it.",
          question: {
            type: "mcq",
            prompt: "What question does an ADR answer?",
            options: ["Why was it designed this way?", "Who last edited this file?", "How fast is this function?", "Which tests are failing?"],
            answer: "Why was it designed this way?",
            explanation: "ADRs preserve the reasoning behind decisions. Authorship comes from version history, and speed and failures come from tools.",
          },
        },
      ],
      [
        {
          teach:
            "**Over-engineering** is building flexibility nobody needs yet: layers with one implementation, interfaces for things that never change, plugin systems for one plugin. It adds code to read and bugs to find.\n\nA useful rule: add an abstraction when you have a **second real use**, not on a guess. Simple code that is easy to change beats clever code built for imagined futures.",
          question: {
            type: "mcq",
            prompt: "You have one sensor and no plan for a second. A teammate proposes a full plugin framework. What is the concern?",
            options: ["It adds complexity for a need that does not exist yet", "Plugins cannot be written in C++", "It makes the sensor less accurate", "It removes the need for interfaces"],
            answer: "It adds complexity for a need that does not exist yet",
            explanation: "Building for imagined needs adds cost now with uncertain benefit. Waiting until a real second case appears keeps the design honest.",
          },
        },
        {
          teach:
            "Architecture is trade-offs, not rules. Splitting code into many small modules improves isolation but adds indirection and boilerplate. Merging them is simpler but couples more.\n\nOn small embedded targets, extra layers can also cost **memory and time**, for example a virtual call or a function pointer on a hot path. Choose structure by what the project must optimize, and say so in an ADR.",
          question: {
            type: "mcq",
            prompt: "Which statement about architecture is most accurate?",
            options: ["Every structure trades one quality for another", "More layers are always better", "Fewer files is always better", "Rules never need exceptions"],
            answer: "Every structure trades one quality for another",
            explanation: "More isolation costs indirection, and simplicity costs flexibility. The right choice depends on the project's constraints.",
          },
        },
        {
          teach:
            "**Circular dependencies** happen when module A needs B and B needs A. They make code hard to build, test, and reason about, because neither can stand alone.\n\nCommon fixes: move the shared piece into a third module both can use, or invert one dependency with an interface so the lower-level module depends on an abstraction instead of the concrete higher-level one.",
          question: {
            type: "mcq",
            prompt: "Modules A and B depend on each other. What is a common fix?",
            options: ["Move the shared part into a third module", "Merge them and add more includes", "Rename one of the modules", "Copy the code into both"],
            answer: "Move the shared part into a third module",
            explanation: "Extracting the shared piece breaks the cycle. Copying code creates duplication, and renaming changes nothing.",
          },
        },
        {
          teach:
            "Architecture decays unless guarded. Over time, shortcuts add dependencies that break the intended layers. To keep it healthy: review boundaries in PRs, write down the rules, and automate checks where possible, such as a build rule that forbids a lower layer including a higher one.\n\nA rule enforced by the build lasts longer than a rule only in a wiki page.",
          question: {
            type: "truefalse",
            prompt: "A boundary rule enforced automatically in the build is more durable than one only written in documentation.",
            answer: "true",
            explanation: "Automated checks fail loudly when broken. A documented rule depends on everyone remembering it.",
          },
        },
      ],
    ],
  },
  {
    skillId: "pro-decision-making",
    levels: [
      [
        {
          teach:
            "Engineers make decisions constantly: which library, which design, whether to fix now or later. A **decision** is a choice between options where you give something up. There is rarely a perfect option, only options with different **trade-offs**.\n\nGood decision-making is not about being right every time. It is about choosing deliberately, with the facts you have, and being able to explain why.",
          question: {
            type: "mcq",
            prompt: "What is a trade-off?",
            options: ["Gaining one benefit by giving up another", "A mistake you made earlier", "A choice with no downside", "A rule from your manager"],
            answer: "Gaining one benefit by giving up another",
            explanation: "Every real option costs something. A choice with no downside is not a decision, it is an obvious pick.",
          },
        },
        {
          teach:
            "Start by writing down the **options** and the **criteria** you care about, such as cost, speed, risk, and effort. Then compare each option against each criterion.\n\nA simple **trade-off matrix** is a table: options in rows, criteria in columns. It does not make the decision for you, but it makes your reasoning visible so others can check it or disagree with a specific cell.",
          question: {
            type: "mcq",
            prompt: "What is the main value of a trade-off matrix?",
            options: ["It makes your reasoning visible and checkable", "It guarantees the right answer", "It removes the need to discuss", "It replaces testing"],
            answer: "It makes your reasoning visible and checkable",
            explanation: "A matrix exposes assumptions so people can challenge them. It supports judgment but cannot replace it.",
          },
        },
        {
          teach:
            "Some decisions are easy to undo and some are not. A **reversible** decision, like naming a variable or choosing a tool for a prototype, can be changed cheaply. An **irreversible** one, like a public API that customers use or a data format written to devices in the field, is costly to change.\n\nSpend little time on reversible choices and much more on irreversible ones.",
          question: {
            type: "truefalse",
            prompt: "A data format already written to devices in the field is a good example of a hard-to-reverse decision.",
            answer: "true",
            explanation: "Once devices in the field hold the format, changing it is costly. A variable name is cheap to change.",
          },
        },
        {
          teach:
            "Waiting for perfect information is itself a decision, and often a bad one. If a choice is reversible, **decide with what you know and move on**, then adjust when you learn more.\n\nFor irreversible choices, it is worth gathering more evidence first. The question to ask is: \"what is the cost of being wrong, and how fast can I find out?\"",
          question: {
            type: "truefalse",
            prompt: "For an easily reversible decision, you should usually wait until you have complete information.",
            answer: "false",
            explanation: "Waiting costs time, and a reversible choice can simply be corrected later. Save the extra research for hard-to-undo decisions.",
          },
        },
      ],
      [
        {
          teach:
            "Make the criteria concrete and **weight** them by importance. For a firmware logging library you might care about: memory use (high), ease of use (medium), license (must pass or fail).\n\nSome criteria are **hard requirements**: an option that fails one is out, no matter how good it is elsewhere. Others are preferences you score. Separating the two stops a flashy option from winning by hiding a dealbreaker.",
          question: {
            type: "truefalse",
            prompt: "An option that fails a hard requirement can still win if it scores high on everything else.",
            answer: "false",
            explanation: "A hard requirement is pass or fail, so failing it eliminates the option.",
          },
        },
        {
          teach:
            "Write the decision down. A short record with the **options**, the **choice**, and the **reasons** helps in three ways: others can review it, you can recheck it when conditions change, and the team does not repeat the same debate.\n\nThis is the same idea as an ADR. Include the date and who was involved, and note what would make you reconsider.",
          question: {
            type: "mcq",
            prompt: "Why record the reasons for a decision and not just the result?",
            options: ["So it can be rechecked when conditions change", "To make the document longer", "To avoid ever changing it", "To assign blame later"],
            answer: "So it can be rechecked when conditions change",
            explanation: "The reasons show which assumptions the choice rested on. When they change, you know to revisit it.",
          },
        },
        {
          teach:
            "Use data where you can. If two designs differ in speed, measure them on your hardware instead of arguing. A quick **prototype** or **benchmark** often settles in an hour what a meeting cannot.\n\nBe careful what you measure: a benchmark that does not match real usage gives a confident wrong answer. State what you tested and what you did not.",
          question: {
            type: "mcq",
            prompt: "Two engineers disagree about which design is faster. What is the best next step?",
            options: ["Measure both on the target hardware", "Vote in a meeting", "Pick the senior engineer's choice", "Choose the one with fewer lines"],
            answer: "Measure both on the target hardware",
            explanation: "A measurement turns an opinion into evidence. Seniority or code size does not tell you speed.",
          },
        },
        {
          teach:
            "A decision process also includes who decides. Common pattern: one **owner** makes the call after consulting people with relevant knowledge. Consensus is nice but slow, and a group can stall forever.\n\nIt is fine to disagree, then commit: you state your view clearly, and once the owner decides, everyone works toward it. The owner should still explain the reasoning.",
          question: {
            type: "mcq",
            prompt: "What does \"disagree and commit\" mean?",
            options: ["State your view, then support the final decision", "Refuse to work on the decision", "Keep arguing after the call is made", "Stay silent and resent it"],
            answer: "State your view, then support the final decision",
            explanation: "You get to be heard before the decision, and after it the team moves together. Continuing to fight stalls progress.",
          },
        },
      ],
      [
        {
          teach:
            "**One-way doors** are decisions that are hard to reverse; **two-way doors** are easy to walk back through. Treat them differently: move fast on two-way doors, and slow down for one-way doors.\n\nA useful trick is to turn one-way doors into two-way doors: add a **feature flag**, roll out to a few devices first, or keep the old path for a release. This lowers the cost of being wrong.",
          question: {
            type: "mcq",
            prompt: "How can you make a risky change easier to reverse?",
            options: ["Roll it out to a small group behind a flag first", "Ship it to every device at once", "Delete the old code immediately", "Skip the testing"],
            answer: "Roll it out to a small group behind a flag first",
            explanation: "A gradual rollout limits the damage and allows rollback. Removing the old path removes the escape route.",
          },
        },
        {
          teach:
            "Watch for decision biases. **Sunk cost**: continuing because you already spent time, not because it is still the best path. **Anchoring**: letting the first number you heard dominate your thinking. **Shiny object**: choosing a new tool because it is exciting.\n\nAsk: \"if I were starting fresh today with what I know, would I choose this?\" That question strips away the sunk cost.",
          question: {
            type: "mcq",
            prompt: "You keep a failing design because \"we already spent three months on it\". Which bias is this?",
            options: ["Sunk cost", "Anchoring", "Shiny object", "Confirmation of requirements"],
            answer: "Sunk cost",
            explanation: "Time already spent cannot be recovered either way, so it should not drive the next choice. Only future cost and benefit matter.",
          },
        },
        {
          teach:
            "Do not confuse **a bad outcome** with **a bad decision**. A decision can be well reasoned and still turn out poorly because of luck or information nobody had. Likewise a sloppy choice can work out by chance.\n\nJudge decisions by the quality of the reasoning and the information at the time. Reviewing them this way lets a team learn without blaming.",
          question: {
            type: "truefalse",
            prompt: "A decision that led to a bad outcome must have been a bad decision.",
            answer: "false",
            explanation: "Outcomes include luck and unknowns. A sound process can still fail, and a poor one can still succeed.",
          },
        },
        {
          teach:
            "Know the cost of delay. Making no decision is a decision to stay as you are, and it often has a cost: blocked teammates, drifting schedules, growing risk. Set a **deadline** for decisions, and when information is still missing, say what you will assume and when you will revisit.\n\n\"We will go with X, and recheck after the first field data in six weeks.\"",
          question: {
            type: "mcq",
            prompt: "Information is incomplete and a team is blocked. What is a good approach?",
            options: ["Decide with a stated assumption and a date to recheck", "Wait until everything is known", "Let each person choose separately", "Cancel the project"],
            answer: "Decide with a stated assumption and a date to recheck",
            explanation: "Stating assumptions lets work continue and makes it clear when to revisit. Waiting blocks everyone, and splitting choices fragments the work.",
          },
        },
      ],
    ],
  },
  {
    skillId: "pro-estimating",
    levels: [
      [
        {
          teach:
            "An **estimate** is your best prediction of how long or how much effort a piece of work will take. Teams use them to plan, to set expectations, and to decide what to build first.\n\nAn estimate is **not a promise**. It is a prediction made with incomplete information, which gets better as you learn more. Treating it as a promise leads to pressure, rushed work, and hidden problems.",
          question: {
            type: "mcq",
            prompt: "What is an estimate?",
            options: ["A prediction made with incomplete information", "A guaranteed deadline", "A measure of your skill", "A fixed contract"],
            answer: "A prediction made with incomplete information",
            explanation: "Estimates predict, they do not guarantee. Confusing them with promises is a common source of conflict.",
          },
        },
        {
          teach:
            "People are usually too optimistic. We imagine the **happy path**, where everything goes right, and forget reviews, test failures, waiting for answers, and surprises. Work almost always takes longer than the happy-path picture.\n\nA good habit is to ask, \"what could go wrong or be slow?\" and to include time for testing, review, and integration, not just writing code.",
          question: {
            type: "truefalse",
            prompt: "First estimates tend to be low because people picture the happy path and forget delays.",
            answer: "true",
            explanation: "Optimism skips review, bugs, and waiting, so the happy-path picture is shorter than reality.",
          },
        },
        {
          teach:
            "Big tasks are hard to estimate; small ones are easier. **Break work down** into pieces you can picture clearly, ideally a day or two each, then estimate each piece and add them up.\n\n\"Add driver\" is vague. \"Write init code, write read function, add unit tests, handle error cases, document\" gives you things to size. If you cannot break a part down, you do not yet understand it, which is useful to know.",
          question: {
            type: "mcq",
            prompt: "Why break a big task into smaller pieces before estimating?",
            options: ["Small pieces are easier to size and reveal unknowns", "It makes the total shorter", "Managers prefer long lists", "It avoids needing to test"],
            answer: "Small pieces are easier to size and reveal unknowns",
            explanation: "You can only estimate what you can picture. A piece you cannot break down shows where your understanding is thin.",
          },
        },
        {
          teach:
            "A single number hides uncertainty. Give a **range** instead: \"3 to 5 days.\" The width of the range tells the listener how sure you are. A narrow range means you know the work well. A wide one means there are unknowns.\n\n\"Two days, maybe a week if the vendor library is a problem\" is more honest and more useful than a bare \"three days\".",
          question: {
            type: "mcq",
            prompt: "What does a wide estimate range communicate?",
            options: ["High uncertainty", "High confidence", "The work is easy", "The work is done"],
            answer: "High uncertainty",
            explanation: "The range width reflects how much is unknown. A narrow range signals confidence.",
          },
        },
      ],
      [
        {
          teach:
            "A practical method is the **three-point estimate**: give an **optimistic** (best case), a **most likely**, and a **pessimistic** (worst reasonable case). For example 2, 4, and 9 days.\n\nThe gap between most likely and pessimistic usually is bigger than between optimistic and most likely, because things go wrong more easily than they go surprisingly well. Sharing all three helps others plan.",
          question: {
            type: "mcq",
            prompt: "You estimate 2, 4, and 9 days. Which is the \"most likely\" value?",
            options: ["4 days", "2 days", "9 days", "The average of 2 and 9"],
            answer: "4 days",
            explanation: "The middle number is your most likely case. The 2 is the best case and the 9 the worst reasonable case.",
          },
        },
        {
          teach:
            "Do not forget work that is not coding. Typical extras: **design and reading**, **code review turnaround**, **testing on real hardware**, **fixing review feedback**, **documentation**, and **deployment**. Meetings and interruptions also eat time.\n\nA common beginner mistake is estimating only the typing time. A task with one day of coding often takes several days to be truly done and merged.",
          question: {
            type: "truefalse",
            prompt: "A task's estimate should include review, testing, and integration, not only writing code.",
            answer: "true",
            explanation: "Done means merged and working, not just written. Leaving out review and testing is a major source of underestimates.",
          },
        },
        {
          teach:
            "When you cannot estimate because too much is unknown, do a **spike**: a short, time-boxed investigation (say one day) to learn what you need. The output is knowledge, not finished code.\n\nAfter the spike you can give a much better estimate. It is better to say, \"I will spend a day to find out, then estimate\" than to guess a number you cannot defend.",
          question: {
            type: "fill",
            prompt: "What do we call a short, time-boxed investigation to reduce unknowns before estimating?",
            answer: "spike|a spike",
            explanation: "A spike produces knowledge within a fixed time. It is not meant to deliver the finished feature.",
          },
        },
        {
          teach:
            "Track your estimates against what actually happened. Write down the estimate, then the real time, and look at the pattern. If you are usually 50 percent over, that is a **correction factor** you can apply next time.\n\nThis is how estimating improves: not by trying harder to guess, but by comparing predictions with reality and adjusting.",
          question: {
            type: "mcq",
            prompt: "How do you get better at estimating over time?",
            options: ["Compare past estimates with actual time", "Always add a random number", "Stop giving estimates", "Estimate larger tasks only"],
            answer: "Compare past estimates with actual time",
            explanation: "Feedback from real results shows your bias so you can correct it. Guessing harder without feedback does not.",
          },
        },
      ],
      [
        {
          teach:
            "**Anchoring** is when the first number mentioned pulls every estimate toward it. If a manager says, \"this should take a day, right?\", you may shrink your own estimate without new reasons.\n\nProtect yourself: estimate from your own breakdown first, then compare. If your number differs, explain the pieces. A quick \"I count five parts here, each about half a day\" beats arguing about the total.",
          question: {
            type: "mcq",
            prompt: "Someone says \"surely this is a day\" before you have broken the work down. What should you do?",
            options: ["Break it down yourself, then share your number with reasons", "Agree to avoid friction", "Double whatever they said", "Refuse to estimate"],
            answer: "Break it down yourself, then share your number with reasons",
            explanation: "An estimate should come from the work, not from an anchor. Showing the pieces makes the discussion concrete.",
          },
        },
        {
          teach:
            "Estimates are often turned into deadlines against your wishes. Be explicit about **confidence**: \"I am about 80 percent sure of two weeks; if the vendor SDK is buggy, it could be four.\" State the assumptions the estimate depends on.\n\nIf an assumption turns out false, **re-estimate and tell people early**. A late surprise costs far more than an early update.",
          question: {
            type: "mcq",
            prompt: "Midway through, a key assumption proves false and the work will take longer. What should you do?",
            options: ["Re-estimate and tell stakeholders right away", "Work extra hours silently and hope", "Wait until the deadline passes", "Cut testing to catch up"],
            answer: "Re-estimate and tell stakeholders right away",
            explanation: "Early notice lets others adjust plans. Hiding it or cutting testing converts a schedule problem into a quality problem.",
          },
        },
        {
          teach:
            "**Parkinson's law** says work expands to fill the time available, and **Hofstadter's law** says things take longer than you expect even when you account for Hofstadter's law. Both are jokes with a point: padding hides the real problem, and the surprise is usually bigger than the buffer you guessed.\n\nBetter than silent padding is an explicit, named **buffer** for known risks.",
          question: {
            type: "mcq",
            prompt: "Why is an explicit, named buffer better than silent padding?",
            options: ["People can see what risk it covers and can adjust it", "It makes the schedule longer", "It removes uncertainty", "It avoids tracking"],
            answer: "People can see what risk it covers and can adjust it",
            explanation: "A named buffer is transparent and can be reviewed. Silent padding hides real risks and tends to get used up anyway.",
          },
        },
        {
          teach:
            "Do not estimate in isolation for large projects. Compare with **similar past work**: \"the last driver took three weeks, this one is similar but has an extra bus.\" This is called **reference-class** estimating, and it counters optimism because it uses real history.\n\nFor a whole project, also remember integration and unknowns grow with size, so large estimates deserve wider ranges.",
          question: {
            type: "fill",
            prompt: "Reference-class estimating compares your work with what kind of work?",
            answer: "similar past work|similar work|past work|similar past projects",
            explanation: "It anchors on real history for comparable work, which counters optimism.",
          },
        },
      ],
    ],
  },
  {
    skillId: "pro-risk-communication",
    levels: [
      [
        {
          teach:
            "A **risk** is something that might go wrong and would hurt the project if it did. It is not a certainty: it has a chance of happening and a cost if it does. Examples: a supplier may miss a delivery, a new library may have bugs, a test lab may be unavailable.\n\nCommunicating risks early gives others time to react while options still exist.",
          question: {
            type: "mcq",
            prompt: "Which is a risk, not a certain problem?",
            options: ["The vendor might deliver the board late", "The build is failing right now", "The feature shipped yesterday", "The meeting is at 3 pm"],
            answer: "The vendor might deliver the board late",
            explanation: "A risk is a possible future problem. A failing build is already happening, which makes it an issue.",
          },
        },
        {
          teach:
            "Two numbers describe a risk: **likelihood** (how probable it is) and **impact** (how bad it would be). A risk that is unlikely but catastrophic can matter more than one that is likely but trivial.\n\nRating each as low, medium, or high is enough to start. Together they tell you what to worry about first.",
          question: {
            type: "fill",
            prompt: "Name the two properties that describe a risk: likelihood and what?",
            answer: "impact",
            explanation: "Likelihood is how probable the risk is, and impact is how bad it would be.",
          },
        },
        {
          teach:
            "A **mitigation** is something you do to reduce a risk, either making it less likely or less damaging. If a part might arrive late, you might order early, find a second supplier, or design so a substitute works.\n\nA risk statement without a mitigation or a request is only worry. Say what you plan to do about it, or what you need from others.",
          question: {
            type: "truefalse",
            prompt: "A mitigation is an action that reduces a risk's likelihood or its impact.",
            answer: "true",
            explanation: "Mitigation is the response to a risk. Reporting a past failure is a different thing.",
          },
        },
        {
          teach:
            "**Escalation** means bringing a problem to someone with more authority or resources because you cannot solve it alone. It is not failure or tattling: it is the right move when a risk is beyond your control, such as needing budget or a decision from another team.\n\nEscalate **early and calmly**, with facts and a suggested next step.",
          question: {
            type: "truefalse",
            prompt: "Escalating a risk you cannot resolve yourself is a normal, professional action.",
            answer: "true",
            explanation: "Raising it to someone who can act is the point of escalation. Waiting until it becomes a crisis is the worse option.",
          },
        },
      ],
      [
        {
          teach:
            "A clear risk message has four parts: **what** might happen, **how likely and how bad**, **what you are doing**, and **what you need**.\n\n\"The new radio module may not pass certification in time (medium likelihood, would slip launch by 4 weeks). I am running pre-tests this week. I need approval to book the test lab early.\"\n\nThis lets a busy reader understand and decide in under a minute.",
          question: {
            type: "truefalse",
            prompt: "A risk message should state what you need from the reader.",
            answer: "true",
            explanation: "The request is the call to action, and the other parts give context for it.",
          },
        },
        {
          teach:
            "A **risk register** is a simple list of known risks, each with likelihood, impact, mitigation, and an **owner**. Review it regularly, and update it as things change. Close risks that no longer apply.\n\nWithout an owner, a risk belongs to nobody and nobody acts. Naming one person keeps it moving.",
          question: {
            type: "mcq",
            prompt: "Why does each risk in a register need an owner?",
            options: ["So someone is responsible for acting on it", "To make the list longer", "To assign blame if it happens", "To avoid reviewing it"],
            answer: "So someone is responsible for acting on it",
            explanation: "An owner turns a worry into an action item. The purpose is progress, not blame.",
          },
        },
        {
          teach:
            "Use plain words and avoid alarmism. Compare: \"This is a disaster, everything may fail!\" versus \"If the sensor driver slips, we lose two weeks on integration. I think the chance is about one in four.\"\n\nA calm, specific message is taken seriously. Dramatic language makes people discount you, and vague language makes them ignore you.",
          question: {
            type: "mcq",
            prompt: "Which statement communicates a risk best?",
            options: ["There is about a one in four chance we lose two weeks on integration", "This might be really bad", "Everything could collapse", "I have a bad feeling about the schedule"],
            answer: "There is about a one in four chance we lose two weeks on integration",
            explanation: "It gives a rough likelihood and a concrete impact. The others convey emotion without information.",
          },
        },
        {
          teach:
            "Tailor the message to the audience. Engineers want the technical cause. Managers want the effect on dates, cost, and scope, plus the decision needed. Customers want what it means for them and what you are doing about it.\n\nSame risk, different framing. Start with what that audience cares about, and keep the technical detail available below.",
          question: {
            type: "mcq",
            prompt: "You warn a manager about a flaky driver. What should the message focus on?",
            options: ["The effect on the schedule and the decision needed", "The register-level cause", "Every test you ran", "How hard the code is"],
            answer: "The effect on the schedule and the decision needed",
            explanation: "Managers act on dates, cost, and choices. Technical depth can follow for those who ask.",
          },
        },
      ],
      [
        {
          teach:
            "The hardest part is **bad news timing**. Risks get worse with time, and people hate surprises more than problems. Share a risk as soon as you have credible evidence, even if you are not sure. Say what you know, what you do not, and when you will know more.\n\n\"I am not certain yet, but I see signs of X. I will confirm by Thursday.\"",
          question: {
            type: "mcq",
            prompt: "You suspect a serious problem but lack proof. What is best?",
            options: ["Share it now with what you know and when you will confirm", "Wait until you have full proof", "Mention it only if asked", "Fix it quietly and say nothing"],
            answer: "Share it now with what you know and when you will confirm",
            explanation: "Early, honest notice with clear uncertainty lets others prepare. Waiting for proof often means telling them too late.",
          },
        },
        {
          teach:
            "Avoid two opposite failures. **Crying wolf** means raising every small worry, so people stop listening. **Sandbagging silence** means hiding real risks to look reliable, so people are blindsided.\n\nBuild trust by calibrating: raise what matters, and over time let your track record show that when you flag a risk, it is real.",
          question: {
            type: "mcq",
            prompt: "An engineer flags ten trivial worries a week and people stop reading. What is this?",
            options: ["Crying wolf", "Good calibration", "Escalation", "Mitigation"],
            answer: "Crying wolf",
            explanation: "Too many low-value alerts train people to ignore all of them, including the real one.",
          },
        },
        {
          teach:
            "Not all risks should be mitigated. Mitigation costs effort. Choose a response: **avoid** (change the plan so it cannot happen), **reduce** (lower likelihood or impact), **transfer** (let someone else carry it, for example a vendor guarantee), or **accept** (do nothing but watch).\n\nAccepting is valid when the cost to fix is higher than the expected harm. Write down that you accepted it, and why.",
          question: {
            type: "mcq",
            prompt: "A risk is tiny and the fix would take a month. Which response fits?",
            options: ["Accept it and record why", "Avoid it by rewriting everything", "Transfer it to the customer secretly", "Ignore it without noting it"],
            answer: "Accept it and record why",
            explanation: "When the fix costs more than the likely harm, acceptance is sensible. Recording it makes it a decision, not an oversight.",
          },
        },
        {
          teach:
            "After a risk happens, or is avoided, **follow up**. Tell people what occurred and what you learned. If your mitigation worked, say so. If a risk you flagged never materialized, that is fine: it was a risk, not a prediction.\n\nClosing the loop builds credibility and improves the register for next time.",
          question: {
            type: "truefalse",
            prompt: "If a flagged risk never happens, flagging it was a mistake.",
            answer: "false",
            explanation: "A risk is a possibility, not a forecast. Flagging it, and possibly mitigating it, was the right call even if it never occurred.",
          },
        },
      ],
    ],
  },
  {
    skillId: "pro-status-updates",
    levels: [
      [
        {
          teach:
            "A **status update** is a short message telling others where your work stands. Managers, teammates, and partner teams use it to plan and to know when to help. It saves everyone from asking you in person.\n\nA good update is about the **reader's needs**: they want to know if things are on track, what is blocked, and whether they need to do anything.",
          question: {
            type: "mcq",
            prompt: "Who is a status update mainly written for?",
            options: ["The reader who needs to plan or help", "The author, as a diary", "Only the author's manager's boss", "Nobody in particular"],
            answer: "The reader who needs to plan or help",
            explanation: "Updates exist so others can plan and assist. A diary of your day does not serve that.",
          },
        },
        {
          teach:
            "A simple structure covers most updates:\n\n- **Progress**: what got done\n- **Next**: what you will do next\n- **Blockers**: what is stopping you, and from whom you need help\n\nThree short sections beat a long story. Anyone can read it in thirty seconds.",
          question: {
            type: "truefalse",
            prompt: "A basic status update covers progress, next steps, and blockers.",
            answer: "true",
            explanation: "Those three answer what is done, what is coming, and what needs help.",
          },
        },
        {
          teach:
            "A **blocker** is something that stops you from making progress and that you cannot resolve yourself, such as waiting on a review, a missing access, or an unclear requirement. Say it plainly and **name who can unblock it**.\n\n\"Blocked: need access to the test lab. Waiting on IT, ticket 482.\" This turns a complaint into an action somebody can take.",
          question: {
            type: "mcq",
            prompt: "What makes a blocker note useful?",
            options: ["It names what is stuck and who can unblock it", "It describes how frustrated you are", "It is written as long as possible", "It avoids naming anyone"],
            answer: "It names what is stuck and who can unblock it",
            explanation: "A reader can act on a specific need with a named person. Emotion and vagueness give them nothing to do.",
          },
        },
        {
          teach:
            "Be **concise**. Lead with the most important point. Compare:\n\nLong: \"Today I was looking at several things and spent a while on the logs...\"\nShort: \"Root cause found for the reboot loop: stack overflow in the radio task. Fix in review.\"\n\nShort updates get read. Long ones get skimmed and missed.",
          question: {
            type: "truefalse",
            prompt: "Leading with the most important point makes an update more likely to be read.",
            answer: "true",
            explanation: "Readers decide fast whether to continue. Putting the key point first means they get it even if they stop early.",
          },
        },
      ],
      [
        {
          teach:
            "Report **outcomes, not activity**. \"Worked on the driver\" tells the reader nothing. \"Driver now reads all four channels; remaining: error handling\" tells them where things stand.\n\nA useful check: could someone decide something based on this line? Outcomes let people see real progress and notice when things are drifting.",
          question: {
            type: "mcq",
            prompt: "Which line is the better progress report?",
            options: ["Driver reads all four channels; error handling remains", "Spent most of the day on the driver", "Looked into some driver stuff", "Driver is a lot of work"],
            answer: "Driver reads all four channels; error handling remains",
            explanation: "It states a concrete outcome and what is left. The others report effort with no result.",
          },
        },
        {
          teach:
            "Use a clear **status signal** when your team has one, commonly green (on track), yellow (at risk), and red (off track). Be honest: yellow means \"I see a problem and I am working on it, here is the risk\". Do not wait until something is red.\n\nA project that goes straight from green to red teaches people not to trust your greens.",
          question: {
            type: "fill",
            prompt: "In a green, yellow, red status signal, which color means at risk?",
            answer: "yellow",
            explanation: "Yellow is the early warning. Green means on track and red means off track.",
          },
        },
        {
          teach:
            "Put dates and numbers in. \"Almost done\" means different things to different people. \"Expect to finish Thursday; 3 of 4 tests passing\" is checkable.\n\nWhen a date changes, say it directly: \"Moved from Wednesday to Friday because the board arrived late.\" Include the reason so the reader can judge whether to worry.",
          question: {
            type: "mcq",
            prompt: "A date slips. What should the update include?",
            options: ["The new date and the reason", "Only the new date", "Only an apology", "Nothing until it is done"],
            answer: "The new date and the reason",
            explanation: "The reason tells readers whether it is a one-off or a sign of trouble. A bare new date hides that.",
          },
        },
        {
          teach:
            "Match the **channel and frequency** to the audience. A daily chat message suits the team. A weekly written summary suits managers. A major risk deserves a direct message or call, not a line buried in a long update.\n\nConsistency matters: if you send a weekly update on Fridays, people learn to rely on it. Missing one raises suspicion that something is wrong.",
          question: {
            type: "mcq",
            prompt: "You find a serious risk to the launch. How should you communicate it?",
            options: ["Tell the relevant person directly, not buried in a long update", "Wait for the next weekly summary", "Mention it in the middle of a long message", "Post it only in your notes"],
            answer: "Tell the relevant person directly, not buried in a long update",
            explanation: "Urgent items need prominent delivery. Burying them risks nobody noticing in time.",
          },
        },
      ],
      [
        {
          teach:
            "Watch for the **watermelon status**: green on the outside, red on the inside. It happens when people report green out of fear or optimism while real problems grow. By the time it turns red, there is no time left to react.\n\nThe cure is a culture and personal habit of reporting problems early, and treating early yellows as a sign of good judgment, not failure.",
          question: {
            type: "mcq",
            prompt: "A project reports green for weeks, then suddenly is badly late. What pattern is this?",
            options: ["Watermelon status", "Healthy reporting", "Over-communication", "Good escalation"],
            answer: "Watermelon status",
            explanation: "Hidden problems behind a green signal are the watermelon pattern. Honest early yellows prevent it.",
          },
        },
        {
          teach:
            "Distinguish **facts, interpretations, and requests**. Fact: \"The test fails 3 of 10 runs.\" Interpretation: \"I think it is a race condition.\" Request: \"Can someone with RTOS experience pair on it tomorrow?\"\n\nMixing them confuses readers. Label guesses as guesses, so an uncertain theory is not mistaken for a confirmed cause.",
          question: {
            type: "mcq",
            prompt: "\"I suspect a race condition\" is which kind of statement?",
            options: ["An interpretation", "A verified fact", "A request", "A deadline"],
            answer: "An interpretation",
            explanation: "A suspicion is your reading of the facts. Presenting it as fact misleads readers about how sure you are.",
          },
        },
        {
          teach:
            "Updates are also a record. Written updates let someone returning from vacation catch up, and let you recall what happened and when, for example during a retrospective or a performance review. Keep them in a shared, searchable place, not only in private chats.\n\nAvoid updates that need the thread above to make sense: each should stand alone.",
          question: {
            type: "truefalse",
            prompt: "A good update should make sense on its own without needing earlier messages.",
            answer: "true",
            explanation: "Readers often join late or skim. A self-contained update works for anyone who opens it later.",
          },
        },
        {
          teach:
            "Do not overload updates with excuses or heroics. Skip long explanations of how hard it was, and avoid overstating effort. State the situation, impact, and plan. If you made a mistake, own it briefly: \"I missed a case, fixed in PR 214, added a test.\"\n\nPeople trust engineers who report plainly, including their own errors.",
          question: {
            type: "mcq",
            prompt: "You introduced a bug. What is the best way to mention it in an update?",
            options: ["State it plainly with the fix and prevention", "Leave it out", "Blame the unclear requirements", "Describe how hard the week was"],
            answer: "State it plainly with the fix and prevention",
            explanation: "A short, honest account builds trust. Hiding it or deflecting damages it.",
          },
        },
      ],
    ],
  },
  {
    skillId: "pro-debugging-method",
    levels: [
      [
        {
          teach:
            "**Debugging** is finding out why a program does not do what you expect, and fixing the cause. The biggest mistake beginners make is changing code at random and hoping. That wastes time and can hide the real problem.\n\nA better approach is a method: **reproduce** the bug, **isolate** where it happens, form a **hypothesis**, and **verify** it. Each step narrows the search.",
          question: {
            type: "truefalse",
            prompt: "Changing code at random until the bug disappears is a good debugging approach.",
            answer: "false",
            explanation: "Random changes can mask the real cause. A method of reproducing, isolating, hypothesizing, and verifying narrows the search.",
          },
        },
        {
          teach:
            "First, **reproduce** the bug: find the exact steps that make it happen, and make it happen on demand. If you cannot make it happen, you cannot tell whether a fix worked.\n\nWrite down the inputs, the environment, and what you saw versus what you expected. A bug you can trigger in ten seconds is easy to fix. A bug that shows up once a week needs more clues first.",
          question: {
            type: "truefalse",
            prompt: "If you cannot trigger a bug on demand, you cannot be sure a fix worked.",
            answer: "true",
            explanation: "A bug that vanishes might only be hiding. A reliable repro lets you confirm the fix.",
          },
        },
        {
          teach:
            "Next, **isolate**: make the problem smaller. Remove parts, simplify inputs, and find the smallest case that still fails. You can also **bisect**: check the middle of the code or history, decide which half contains the problem, and repeat.\n\nA smaller failing case has fewer places to hide, and it is something you can show a teammate.",
          question: {
            type: "mcq",
            prompt: "What does isolating a bug aim for?",
            options: ["The smallest case that still fails", "The largest possible test", "A complete rewrite", "Adding more features"],
            answer: "The smallest case that still fails",
            explanation: "Shrinking the problem removes distractions so the cause is easier to see.",
          },
        },
        {
          teach:
            "Then form a **hypothesis**: a specific guess about the cause that you can test, such as \"the buffer overflows when the message is longer than 32 bytes.\" Test it with a quick experiment, for example a print statement, a breakpoint, or a changed input.\n\nIf the experiment contradicts your guess, drop it and form a new one. A guess you cannot test is not yet useful.",
          question: {
            type: "truefalse",
            prompt: "\"Something is wrong with the code\" is a good, testable hypothesis.",
            answer: "false",
            explanation: "It is too vague to test. A good hypothesis is specific, such as a buffer overflowing on messages over 32 bytes.",
          },
        },
      ],
      [
        {
          teach:
            "Your main tools are **observation tools**. A **debugger** lets you pause the program at a **breakpoint** and inspect variables and the call stack. **Logging** or print statements show what happened over time. For embedded work, a debug probe lets you pause real hardware.\n\nPick the tool by the question: \"what is the value now?\" suits a debugger; \"what happened in order?\" suits logs.",
          question: {
            type: "mcq",
            prompt: "You want to see the order of events over a minute of running. Which tool fits best?",
            options: ["Logging", "A single breakpoint", "A code formatter", "A linter"],
            answer: "Logging",
            explanation: "Logs record a timeline. A breakpoint shows one moment, and formatters and linters do not observe running behavior.",
          },
        },
        {
          teach:
            "Read the **error message and stack trace** carefully before anything else. They often name the file, line, and the kind of failure. Read from the top for the error type, then find the first line that is in your own code.\n\nMany bugs are solved by actually reading the message slowly. Copy the exact text when you search or ask for help, since small details matter.",
          question: {
            type: "mcq",
            prompt: "A crash prints a stack trace. Where should you start?",
            options: ["Read the error and find the first frame in your own code", "Ignore it and reread the whole project", "Delete the failing function", "Restart the machine"],
            answer: "Read the error and find the first frame in your own code",
            explanation: "The trace points to where the failure surfaced. Starting there is far faster than guessing.",
          },
        },
        {
          teach:
            "Change **one thing at a time** between experiments. If you alter three things and the bug disappears, you do not know which change mattered, or whether you only moved it.\n\nKeep notes: what you tried, what you saw, and what you concluded. Notes stop you repeating failed attempts and help when you hand the problem to someone else.",
          question: {
            type: "truefalse",
            prompt: "Changing several things at once during debugging makes it harder to know what fixed the problem.",
            answer: "true",
            explanation: "With several changes you cannot tell which one mattered. One change per experiment keeps cause and effect clear.",
          },
        },
        {
          teach:
            "Use **version history** as a clue. If the bug is new, something changed. `git log` and `git diff` show recent edits, and `git bisect` finds the exact commit that introduced it. Also compare a working setup with a failing one: different inputs, config, or build?\n\nThe question \"what is different between when it works and when it does not?\" solves a surprising number of bugs.",
          question: {
            type: "mcq",
            prompt: "A feature worked last week and is broken now. What is a strong first move?",
            options: ["Look at what changed, for example with git bisect", "Rewrite the feature", "Assume the hardware failed", "Add random delays"],
            answer: "Look at what changed, for example with git bisect",
            explanation: "A regression has a cause in a recent change. Version history narrows it down quickly.",
          },
        },
      ],
      [
        {
          teach:
            "Some bugs are hard to reproduce: **intermittent** bugs, often caused by timing, concurrency, or uninitialized memory. Raise the odds of seeing them: run in a loop, add load, vary timing, or use tools such as sanitizers or a thread checker where available.\n\nCapture as much as you can when it does happen, such as logs, a core dump, or the full state, because the next occurrence may be days away.",
          question: {
            type: "fill",
            prompt: "What kind of bug is hard to reproduce because it appears only sometimes?",
            answer: "intermittent|an intermittent bug|intermittent bug",
            explanation: "Intermittent bugs often come from timing, concurrency, or uninitialized memory, so they need extra effort to trigger.",
          },
        },
        {
          teach:
            "Beware of **observer effects**. Adding a print statement or running under a debugger changes timing, and a timing-related bug may vanish. This is sometimes called a **heisenbug**.\n\nIf adding logging makes the bug disappear, suspect a race or memory problem. Use lighter tools such as a small ring buffer of events, or a hardware trace, that disturb the timing less.",
          question: {
            type: "mcq",
            prompt: "A crash disappears when you add a print statement. What does this suggest?",
            options: ["A timing or memory problem sensitive to small changes", "The print statement fixed the code", "The bug was never real", "The compiler is broken"],
            answer: "A timing or memory problem sensitive to small changes",
            explanation: "A print alters timing and layout, which can hide races and memory errors. It did not fix the underlying cause.",
          },
        },
        {
          teach:
            "Find the **root cause**, not just the symptom. If a null pointer crashes, adding a null check may stop the crash but leave the question of why it was null. A fix at the symptom can hide a deeper bug that surfaces later in a worse form.\n\nA technique is asking \"why?\" repeatedly until you reach a cause you can change, often called the five whys.",
          question: {
            type: "mcq",
            prompt: "A function crashes on a null pointer. Which fix addresses the root cause?",
            options: ["Find out why it became null and fix that", "Add a null check and return", "Catch the crash and ignore it", "Restart the program on crash"],
            answer: "Find out why it became null and fix that",
            explanation: "A guard only hides the symptom. Understanding why the value was null prevents the same failure elsewhere.",
          },
        },
        {
          teach:
            "After the fix, **verify and prevent**. Re-run your reproduction and confirm it passes. Write a **regression test** that fails without the fix, so the bug cannot quietly return. Then note what you learned: how was it introduced, and could a check have caught it sooner?\n\nIf you cannot explain why the fix works, you may not have fixed the real problem.",
          question: {
            type: "truefalse",
            prompt: "A regression test added after a fix should fail if the bug comes back.",
            answer: "true",
            explanation: "It protects the fix from being undone by future changes.",
          },
        },
      ],
    ],
  },
  {
    skillId: "pro-ownership",
    levels: [
      [
        {
          teach:
            "**Ownership** means treating a problem or task as yours until it is truly finished, not just until your piece is done. An owner does not wait to be reminded and does not hand off a problem with \"not my area\".\n\nIt is a mindset more than a title. You can own a bug, a feature, a build break, or a document, even when you are a new engineer.",
          question: {
            type: "mcq",
            prompt: "What does taking ownership of a bug mean?",
            options: ["Seeing it through to being truly fixed", "Writing the first patch then moving on", "Waiting for assignments", "Reporting it and stopping"],
            answer: "Seeing it through to being truly fixed",
            explanation: "Ownership continues until the problem is resolved, not just until you contribute something to it.",
          },
        },
        {
          teach:
            "Owning something means being clear about the **goal**, not only the steps. \"Add a retry\" is a step. \"Make sure uploads succeed on a flaky network\" is the goal. If the retry does not achieve that, an owner keeps going.\n\nAsk yourself: \"what does done look like, and how will I know?\" Write it down.",
          question: {
            type: "mcq",
            prompt: "Why focus on the goal and not only your assigned steps?",
            options: ["Completing the steps may not solve the real problem", "Steps are never important", "Goals are only for managers", "It avoids testing"],
            answer: "Completing the steps may not solve the real problem",
            explanation: "A task can be finished while the underlying problem remains. Owners check the actual outcome.",
          },
        },
        {
          teach:
            "**Follow-through** means doing what you said you would do, and closing the loop. If you promise to look into something, report back. If you cannot finish, say so early instead of going quiet.\n\nSmall reliable actions build trust: replying to a question, updating the ticket, and telling people when a task is done or delayed.",
          question: {
            type: "mcq",
            prompt: "You promised to investigate a failing test but got pulled away. What should you do?",
            options: ["Tell the requester and hand it off or reschedule", "Say nothing and hope they forget", "Mark it done", "Wait for them to ask"],
            answer: "Tell the requester and hand it off or reschedule",
            explanation: "Communicating a change keeps trust intact and lets someone else act. Silence leaves them waiting for something that will not come.",
          },
        },
        {
          teach:
            "Ownership includes **asking for help at the right time**. Struggling alone for days is not ownership, it is risk. A good habit: try for a bounded time, say 30 to 60 minutes, then ask with what you tried and what you saw.\n\nOwners care about the result, so they use every resource to reach it, including other people.",
          question: {
            type: "truefalse",
            prompt: "Asking for help after a reasonable effort is consistent with taking ownership.",
            answer: "true",
            explanation: "The goal is solving the problem. Getting help sooner serves that goal better than silent struggle.",
          },
        },
      ],
      [
        {
          teach:
            "A practical way to own a task is to **write it down and make it visible**. Create or update a ticket with the goal, the plan, and the status. Link related PRs and discussions.\n\nVisibility lets teammates see progress and avoids duplicate work. It also gives you a record to point to if priorities shift.",
          question: {
            type: "truefalse",
            prompt: "Keeping a ticket updated makes progress visible and avoids duplicated effort.",
            answer: "true",
            explanation: "Others can see what is happening without asking.",
          },
        },
        {
          teach:
            "**Drive to closure**: finish the last 10 percent. That includes cleaning up, writing tests, updating docs, deleting dead code, verifying in the real environment, and telling stakeholders it is done.\n\nMany tasks stall at \"mostly works\". An owner does not call it done until others can rely on it without extra help from you.",
          question: {
            type: "mcq",
            prompt: "A feature works on your machine. What should you do before calling it done?",
            options: ["Test, document, verify in the real environment, and tell stakeholders", "Move on immediately", "Wait for a bug report", "Delete the tests"],
            answer: "Test, document, verify in the real environment, and tell stakeholders",
            explanation: "Done means others can rely on it. Working on your machine alone does not prove that.",
          },
        },
        {
          teach:
            "Notice and handle problems **around** your task too. If the build is flaky and it blocks you, report it or fix it, do not just rerun. If documentation is wrong where you stumbled, fix it.\n\nThere is a balance: small improvements in your path are good, but do not wander into large unrelated rewrites. If it is big, file a ticket and raise it.",
          question: {
            type: "mcq",
            prompt: "You find a small wrong comment in the file you are editing. What is a good action?",
            options: ["Fix it in your change or note it", "Ignore it forever", "Rewrite the whole file", "Delete the file"],
            answer: "Fix it in your change or note it",
            explanation: "Small fixes in your path are good ownership. Large unrelated rewrites should be separate and discussed.",
          },
        },
        {
          teach:
            "Clarify **scope and expectations** early. Ask: what is in scope, when is it needed, who is the decision maker, and what are the trade-offs? Check back at agreed points rather than disappearing.\n\nIf you learn the task is bigger than expected, flag it right away with options, such as cutting scope or extending the date.",
          question: {
            type: "mcq",
            prompt: "Halfway through, you realize the task is twice as big. What is best?",
            options: ["Flag it now with options such as cutting scope or moving the date", "Quietly work nights to hide it", "Deliver half and say nothing", "Wait until the deadline"],
            answer: "Flag it now with options such as cutting scope or moving the date",
            explanation: "Early notice with choices lets stakeholders decide. Hiding it only moves the surprise to a worse time.",
          },
        },
      ],
      [
        {
          teach:
            "Real ownership means owning **mistakes** too. When something you built breaks, you respond first: acknowledge it, limit the damage, fix it, and share what you learned. You do not hide it or deflect.\n\nA blameless attitude helps. The question is \"what in our process let this happen?\" and not \"who is at fault?\". People who own failures openly earn more trust than people who never seem to fail.",
          question: {
            type: "mcq",
            prompt: "Your change caused a production issue. What is the best first response?",
            options: ["Say so, limit the damage, and fix it", "Wait to see if anyone notices", "Point out who approved the PR", "Say it was probably the hardware"],
            answer: "Say so, limit the damage, and fix it",
            explanation: "Prompt, honest action reduces harm. Deflecting or hiding makes the incident worse and damages trust.",
          },
        },
        {
          teach:
            "Ownership is not **hoarding**. Owners make their work understandable to others: documentation, clear code, handoff notes. If you are the only person who can fix something, that is a risk the team carries, often called a low **bus factor**.\n\nShare knowledge through docs, pairing, and reviews so the system does not depend on you being available.",
          question: {
            type: "mcq",
            prompt: "Only you understand a critical module. What is the best way to reduce the risk?",
            options: ["Document it and share knowledge with teammates", "Keep it private to stay valuable", "Rewrite it without telling anyone", "Avoid vacations"],
            answer: "Document it and share knowledge with teammates",
            explanation: "Spreading knowledge removes a single point of failure. Hoarding it makes the team fragile.",
          },
        },
        {
          teach:
            "Know the limits: owning something does not mean doing everything alone or saying yes to everything. Owners **prioritize** and sometimes say no, or \"not now\", with reasons. Taking on too much leads to dropped balls, which damages trust more than a clear no.\n\nIf you are overloaded, tell your lead what you are working on and ask which items to drop.",
          question: {
            type: "mcq",
            prompt: "You are overloaded with commitments. What should you do?",
            options: ["Tell your lead and agree which items to drop or delay", "Accept everything and fail quietly", "Ignore the newest request", "Work on whichever is easiest"],
            answer: "Tell your lead and agree which items to drop or delay",
            explanation: "Explicit prioritization keeps commitments honest. Silent overload leads to missed work nobody saw coming.",
          },
        },
        {
          teach:
            "Ownership also applies to **follow-up after delivery**. Check that the change behaves in the real world: watch metrics or logs, ask the users, and be reachable for questions. A task is truly closed when it is working for the people it was meant for.\n\nThen do a short retrospective for yourself: what would you do differently next time?",
          question: {
            type: "truefalse",
            prompt: "Ownership ends the moment your code is merged.",
            answer: "false",
            explanation: "Owners confirm the change works for real users and respond to issues. Merging is a milestone, not the finish line.",
          },
        },
      ],
    ],
  },
  {
    skillId: "pro-mentoring",
    levels: [
      [
        {
          teach:
            "**Mentoring** is helping someone else grow their skills and judgment. You do not need to be senior to do it: a new grad can help an intern, and anyone can share what they recently learned. It benefits both sides, because teaching forces you to understand things properly.\n\nThe aim is for the other person to become capable, not dependent on you.",
          question: {
            type: "truefalse",
            prompt: "The goal of mentoring is for the other person to become capable without relying on you.",
            answer: "true",
            explanation: "Success is independence. Doing their work for them builds dependence instead.",
          },
        },
        {
          teach:
            "Start by understanding where they are. Ask what they already know, what they are trying to do, and what they have tried. This avoids both over-explaining basics and skipping steps they are missing.\n\nListening first is the most underrated mentoring skill. People often know more than you think, or are stuck on something different from what you assumed.",
          question: {
            type: "mcq",
            prompt: "A junior asks for help with a bug. What should you do first?",
            options: ["Ask what they have tried and understand so far", "Take over the keyboard", "Tell them the answer immediately", "Send them to read the manual"],
            answer: "Ask what they have tried and understand so far",
            explanation: "Knowing their starting point lets you help at the right level. Jumping in skips the learning and may solve the wrong problem.",
          },
        },
        {
          teach:
            "There is a difference between **giving the answer** and **guiding to the answer**. Handing over the fix solves today's problem. Asking guiding questions, like \"what does the log show at that point?\", helps them learn how to find the answer next time.\n\nUse judgment: if they are blocked and short on time, give more direct help, then explain why afterward.",
          question: {
            type: "mcq",
            prompt: "Why ask guiding questions instead of just giving the fix?",
            options: ["They learn how to find answers themselves", "It takes less time always", "It hides your own knowledge", "It avoids explaining anything"],
            answer: "They learn how to find answers themselves",
            explanation: "Guiding builds their method, which lasts longer than one fix. It is not always faster, so use judgment.",
          },
        },
        {
          teach:
            "**Pair programming** is two people working on one problem together, one typing (the **driver**) and one thinking and reviewing (the **navigator**). It is a good way to share how you work, not only what you know: how you read errors, how you search, how you decide.\n\nLet the learner drive when you can, so they practice instead of watching.",
          question: {
            type: "mcq",
            prompt: "In pairing for learning, who should usually type?",
            options: ["The learner", "Always the experienced person", "Neither, use a recording", "A third person"],
            answer: "The learner",
            explanation: "Hands-on practice builds skill faster than watching. The mentor can navigate and ask questions.",
          },
        },
      ],
      [
        {
          teach:
            "Good **feedback** is specific, timely, and about behavior or work, not the person. Compare \"your code is messy\" with \"these two functions share most of their lines. Could we merge them?\"\n\nInclude what went well too. People repeat what is named as good, and they hear criticism better when they know you also notice the strengths.",
          question: {
            type: "mcq",
            prompt: "Which feedback is the most useful?",
            options: ["These two functions duplicate most of their lines. Can we merge them?", "Your code is messy.", "I do not like your style.", "This needs to be better."],
            answer: "These two functions duplicate most of their lines. Can we merge them?",
            explanation: "It points to a specific thing with a suggestion. The others are vague judgments with nothing to act on.",
          },
        },
        {
          teach:
            "Set **small, clear goals** with the person. \"Get better at debugging\" is vague. \"Next week, use a debugger on your next bug and tell me what you found\" is concrete.\n\nCheck in on a regular schedule, even 15 minutes. Regular short contact beats rare long sessions, and it lets you catch problems before they grow.",
          question: {
            type: "mcq",
            prompt: "Which is a better mentoring goal?",
            options: ["Use a debugger on your next bug and share what you learn", "Become a great engineer", "Try harder", "Stop making mistakes"],
            answer: "Use a debugger on your next bug and share what you learn",
            explanation: "A concrete, near-term goal is easy to act on and check. Broad aims give no way to know progress.",
          },
        },
        {
          teach:
            "Teach with **examples and the why**. Instead of \"always check the return code\", show a real case where an unchecked return caused a bug, and explain the reasoning. Reasons transfer to new situations, rules alone do not.\n\nUse their real work as the material. Learning sticks best when tied to a task they care about right now.",
          question: {
            type: "truefalse",
            prompt: "Explaining the reason behind a practice helps people apply it in new situations.",
            answer: "true",
            explanation: "Understanding why lets people adapt the idea. A bare rule only covers the exact cases it names.",
          },
        },
        {
          teach:
            "Let people **make safe mistakes**. If a mistake is cheap, such as a failing test or a small design flaw in a prototype, you may step back and discuss afterward. The lesson lands harder when they discover it.\n\nSet guardrails: step in when the mistake would be expensive, such as touching production or losing data. Say clearly which kind of situation you are in.",
          question: {
            type: "mcq",
            prompt: "A mentee is about to make a small, cheap mistake in a prototype. What is a good response?",
            options: ["Let it happen and discuss afterward", "Stop them and do it yourself", "Hide the mistake", "Criticize them in public"],
            answer: "Let it happen and discuss afterward",
            explanation: "Cheap mistakes are good teachers. Step in only when the cost is high.",
          },
        },
      ],
      [
        {
          teach:
            "Avoid common mentoring traps. **Taking over**: doing it yourself because it is faster. **Overloading**: giving ten pieces of advice at once. **Assuming**: believing your path is the only path. **Vagueness**: \"you will figure it out.\"\n\nPrefer one or two key points per conversation, and be open to the mentee finding an approach different from yours that works.",
          question: {
            type: "mcq",
            prompt: "You rewrite your mentee's code because it is faster than explaining. What trap is this?",
            options: ["Taking over", "Overloading", "Assuming", "Vagueness"],
            answer: "Taking over",
            explanation: "Doing the work yourself solves today's task but removes their chance to learn.",
          },
        },
        {
          teach:
            "Mentoring includes **making people visible**. Give credit publicly, suggest them for tasks that stretch them, and let them present their own work. Sponsoring someone's growth means creating opportunities, not just giving advice.\n\nAlso know your limits: for topics outside your experience, point them to someone who knows more, instead of guessing.",
          question: {
            type: "mcq",
            prompt: "A mentee asks about a topic you do not know well. What should you do?",
            options: ["Say so and connect them with someone who knows", "Give a confident guess", "Change the subject", "Tell them it is not important"],
            answer: "Say so and connect them with someone who knows",
            explanation: "Honesty keeps trust, and a referral gets them accurate help. Guessing can teach wrong things.",
          },
        },
        {
          teach:
            "Adapt to the person. Some want direct instructions, some want space. Some respond to written feedback, others to a conversation. Ask how they like to learn and receive feedback, and adjust.\n\nAlso pay attention to confidence. New engineers often hesitate to ask questions or share ideas. Make it safe: respond warmly to questions and thank them for raising issues.",
          question: {
            type: "mcq",
            prompt: "A junior rarely asks questions and seems stuck. What helps?",
            options: ["Make asking safe and check in proactively", "Wait until they ask", "Assign harder tasks without support", "Point out their mistakes publicly"],
            answer: "Make asking safe and check in proactively",
            explanation: "Reluctance often comes from fear of looking incompetent. A warm, proactive approach removes that barrier.",
          },
        },
        {
          teach:
            "Measure mentoring by **their growth**, not your effort. Signs of success: they solve problems that used to need you, they give good reviews, and they start helping others. Revisit goals together every few months and adjust.\n\nKeep boundaries on time. Mentoring is valuable work but you must balance it with your own deliverables, so agree on how and when you are available.",
          question: {
            type: "truefalse",
            prompt: "A sign of successful mentoring is that the mentee needs you less for problems they once could not solve.",
            answer: "true",
            explanation: "Growing independence is the intended outcome. Needing you more would suggest dependence instead.",
          },
        },
      ],
    ],
  },
  {
    skillId: "pro-swe2-senior",
    levels: [
      [
        {
          teach:
            "Engineering **levels** describe expectations at different stages. At an entry level (often called SWE I), you complete well-defined tasks with guidance. The next level (SWE II) works more independently on larger tasks. **Senior** engineers handle ambiguous problems and lift the team.\n\nExact definitions vary by company, so ask your manager for your company's written expectations and use them as a map.",
          question: {
            type: "truefalse",
            prompt: "The exact expectations for each level are the same at every company.",
            answer: "false",
            explanation: "Levels vary between companies, so use your own company's written guide.",
          },
        },
        {
          teach:
            "A big difference between levels is **scope**: how large and how independent the work is. Early on, you are handed a task. Later, you are handed a problem and you decide the tasks. Later still, you shape what problems the team works on.\n\nGrowth means taking larger scope reliably, not only being faster at small tasks.",
          question: {
            type: "mcq",
            prompt: "What is a main difference between a junior and a senior engineer?",
            options: ["The size and ambiguity of problems they handle", "How many hours they work", "Which editor they use", "How fast they type"],
            answer: "The size and ambiguity of problems they handle",
            explanation: "Scope and ambiguity grow with level. Hours and tooling are not what differentiates levels.",
          },
        },
        {
          teach:
            "**Ambiguity** means the problem is not clearly defined: goals fuzzy, requirements missing, several approaches possible. Junior work is mostly clear. Senior work often starts as \"customers say it feels slow\".\n\nHandling ambiguity means asking questions, finding facts, proposing a clear definition, and getting agreement, instead of waiting for someone to specify everything.",
          question: {
            type: "mcq",
            prompt: "You are given a vague goal: \"make the device more reliable\". What should you do?",
            options: ["Clarify the goal with data and propose a concrete plan", "Wait until someone writes the exact tasks", "Rewrite the firmware", "Reject the work"],
            answer: "Clarify the goal with data and propose a concrete plan",
            explanation: "Turning a fuzzy goal into a defined plan is the skill. Waiting for specifics avoids the core of the work.",
          },
        },
        {
          teach:
            "**Influence** is getting good outcomes through other people without being their manager. You gain it by being reliable, explaining your reasoning clearly, listening, and helping others succeed.\n\nTitles do not make people follow ideas. Trust and clear thinking do. Even early in your career you build influence by delivering consistently and being easy to work with.",
          question: {
            type: "mcq",
            prompt: "How do engineers mainly build influence?",
            options: ["Reliability, clear reasoning, and helping others", "Having the loudest opinions", "Taking credit", "Avoiding disagreement entirely"],
            answer: "Reliability, clear reasoning, and helping others",
            explanation: "Trust earned through consistent work and clear thinking persuades people. Volume and credit-taking erode it.",
          },
        },
      ],
      [
        {
          teach:
            "To move toward the next level, **work at the next level before the title**. Take on a bit more scope than assigned: own a small feature end to end, write a design doc, review others' PRs thoughtfully, and help onboard newer teammates.\n\nPromotions generally recognize sustained behavior at the higher level, not a promise of future ability.",
          question: {
            type: "mcq",
            prompt: "How does promotion generally work?",
            options: ["It recognizes sustained work at the next level", "It rewards time served only", "It follows a single great week", "It is awarded on request"],
            answer: "It recognizes sustained work at the next level",
            explanation: "Companies look for consistent evidence at the higher level. Time alone or one good week is usually not enough.",
          },
        },
        {
          teach:
            "Make your work **visible and documented**. Keep a running list of what you shipped, the problems solved, and the impact: metrics improved, bugs prevented, time saved. A short \"brag document\" updated monthly helps during reviews.\n\nImpact means the effect on the product or team, not the amount of code written. \"Reduced boot time by 30 percent\" beats \"wrote 2,000 lines\".",
          question: {
            type: "mcq",
            prompt: "Which entry best describes impact?",
            options: ["Reduced boot time by 30 percent", "Wrote 2,000 lines of code", "Worked late all week", "Attended every meeting"],
            answer: "Reduced boot time by 30 percent",
            explanation: "Impact is the measurable effect of your work. Lines, hours, and meetings measure effort, not results.",
          },
        },
        {
          teach:
            "Get **feedback regularly**. Ask your manager, reviewers, and peers: \"What is one thing I could do better?\" and \"What would show I am ready for more scope?\" Do not wait for the yearly review.\n\nAlign with your manager on goals and the gap to the next level. Then check progress at intervals, so there are no surprises when promotion discussions happen.",
          question: {
            type: "truefalse",
            prompt: "You should wait until the annual review to learn how you are doing.",
            answer: "false",
            explanation: "Frequent feedback lets you correct course sooner. Waiting for a yearly review risks surprises and lost time.",
          },
        },
        {
          teach:
            "Technical depth still matters at every level, but senior work adds **breadth and judgment**. You understand how your component affects others, you choose what not to build, and you balance quality with delivery.\n\nA useful habit: before starting, ask \"is this the right problem?\" and \"what is the simplest thing that could work?\" These questions separate effort from effect.",
          question: {
            type: "mcq",
            prompt: "Which question reflects senior-level judgment?",
            options: ["Is this the right problem to solve?", "How can I write the most code?", "How do I avoid review?", "What is the newest tool?"],
            answer: "Is this the right problem to solve?",
            explanation: "Choosing the right problem avoids wasted work. The other options focus on activity or novelty rather than value.",
          },
        },
      ],
      [
        {
          teach:
            "A common trap is being a **strong individual contributor only**: great at coding alone, but not growing others or the team's practices. Senior expectations include multiplying others' output: good reviews, clear docs, mentoring, and improving shared tools.\n\nThere is also a trap of **busyness**: always occupied but not tied to what matters most. Choose work by impact on team goals.",
          question: {
            type: "mcq",
            prompt: "Which activity most shows a \"force multiplier\" at senior level?",
            options: ["Improving a shared tool that saves the whole team time", "Fixing only your own tickets faster", "Working alone to avoid meetings", "Taking the hardest bug every time"],
            answer: "Improving a shared tool that saves the whole team time",
            explanation: "Multiplying others' output is a senior trait. Personal speed or heroics help one person only.",
          },
        },
        {
          teach:
            "Handle **disagreement** constructively. Seniors disagree with data and respect, listen for the real concern behind a position, and look for options that satisfy the underlying goals. If a call goes against you, you commit to it.\n\nAvoid winning arguments at the cost of relationships. Over a career, being someone people want to work with matters as much as being right.",
          question: {
            type: "mcq",
            prompt: "A peer disagrees with your design. What is a strong response?",
            options: ["Find the concern behind their view and discuss with data", "Escalate immediately", "Give in without discussion", "Dismiss their view"],
            answer: "Find the concern behind their view and discuss with data",
            explanation: "Understanding the real concern often reveals a shared solution. Escalating or dismissing skips that.",
          },
        },
        {
          teach:
            "Understand how the **business** connects to your work: who the customers are, what the product must achieve, and what the constraints are, such as cost, schedule, and safety or certification. Technical choices serve those goals.\n\nSeniors explain engineering decisions in business terms: risk, cost, and time. That makes it easier for others to trust and support them.",
          question: {
            type: "mcq",
            prompt: "Why should senior engineers connect technical choices to business goals?",
            options: ["So decisions serve what the company actually needs", "To avoid technical discussion", "To reduce testing", "To impress management"],
            answer: "So decisions serve what the company actually needs",
            explanation: "Engineering exists to meet product and business needs. Aligning choices to them avoids polished work that misses the point.",
          },
        },
        {
          teach:
            "Own your **career**, not only your tasks. Choose projects that grow the skills your target level needs, build relationships beyond your team, and find mentors and sponsors. Be patient: levels take years, and growth is rarely a straight line.\n\nStay curious, keep learning fundamentals, and measure progress by what you can now do that you could not a year ago.",
          question: {
            type: "truefalse",
            prompt: "Career growth is mostly outside your control and depends only on your manager.",
            answer: "false",
            explanation: "You choose projects, build relationships, seek feedback, and show impact. Your manager helps, but you drive your own growth.",
          },
        },
      ],
    ],
  },
];
