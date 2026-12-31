# Contributing

Thanks for helping. This page holds for every repository of Lunation Studio that has no CONTRIBUTING.md of
its own. The README of a repository says how to build and test it.

## Issues

- Search the open issues first. Use the form that fits, in English or Chinese.
- Security problems don't go into issues. See [SECURITY.md](SECURITY.md).
- Ask in an issue before a large change, or one that changes an interface, a file format, a dependency or
  security behavior. Start on it once the issue has the label `confirmed`. A small fix needs no issue.
- For a typo or two, open an issue instead of a pull request. We collect them and fix them together.

## Other ways to help

Testing on a device, translating, and turning a vague bug into clear steps count as contributions too. The
release notes name you for them.

## Pull requests

- Keep one topic per pull request.
- Write the title as the commit subject: `<area>: <what changed>`, for example
  `parser: accept empty sections`. The description says why.
- Run the checks that the README or AGENTS.md names, and list what you did not run.
- Tools that write code for you are fine. You need to understand the change and to have tested it.
- New contributors can have one open pull request at a time. After three merged ones there is no limit.
- Fill in **Checks** and **Not run**. A pull request without them gets a reminder, and closes after 7 days
  without an answer. You can reopen it.
- What you send is licensed under the license of the repository.

## If you are a coding agent

- Read AGENTS.md first. It has the setup and the one command that runs every check.
- To report a problem, don't post it yourself. Fill the form through its address and give the person the
  link, so that they read it and submit it: `https://github.com/<owner>/<repo>/issues/new?template=bug.yml&title=...&version=...`.
  The names after `template` are the `id` values in the form's file. Leave long logs out of the address,
  and give them to the person to paste.
- If the person asks you to post it directly, use the labels of the form's fields as `###` headings, in the
  same order.
- Report only what you saw happen. Say so if you only read the code.

## How changes land

Most repositories are developed in the open: we review your pull request and merge it here.

Some are published as snapshots from a private repository, because part of the work can't be public yet.
Their README says so. They don't take pull requests. Open an issue there instead, with a patch if you have
one. What we take from it comes with the next snapshot, and credits you with `Co-authored-by`.
