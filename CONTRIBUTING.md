# Contributing to Claude Timestamp

Thanks for your interest in contributing! Here's how to get started.

## Reporting Issues

- Check [existing issues](../../issues) before opening a new one
- Include your Chrome version and steps to reproduce

## Making Changes

1. Fork the repository
2. Create a feature branch (`git checkout -b my-change`)
3. Make your changes
4. Test by loading the unpacked extension in Chrome and sending messages on [claude.ai](https://claude.ai)
5. Commit with a clear message
6. Open a pull request

## Development Setup

1. Clone your fork
2. Go to `chrome://extensions`, enable **Developer mode**
3. Click **Load unpacked** and select the project folder
4. After making changes, click the reload button on the extension card

## What to Contribute

- Bug fixes (especially if Claude.ai changes their UI selectors)
- Documentation improvements
- Support for additional timestamp formats
- Compatibility with other Chromium-based browsers

## Code Style

- Keep it simple — the extension is intentionally a single JS file
- Comment non-obvious logic, especially DOM traversal assumptions
