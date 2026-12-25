export const sites = {
  "chat.deepseek.com": {
    name: "DeepSeek",
    editor: [
      "textarea#chat-input",
      "textarea[placeholder]",
      "main textarea",
      "[contenteditable=true][role=textbox]",
    ],
    answer:
      ".ds-markdown, .ds-markdown-paragraph, [data-role=assistant], [data-message-author-role=assistant]",
    code: "pre, .md-code-block, .ds-code-block",
    shell: ".md-code-block, .ds-code-block",
  },
  "gemini.google.com": {
    name: "Gemini",
    editor: [
      "rich-textarea [contenteditable=true]",
      ".ql-editor[contenteditable=true]",
      "[contenteditable=true][role=textbox]",
      "textarea[placeholder]",
    ],
    answer:
      "model-response, message-content, .model-response-text, .response-content",
    code: "pre, code-block, .code-block",
    shell: "code-block, .code-block",
  },
  "claude.ai": {
    name: "Claude",
    editor: [
      "[data-testid=chat-input][contenteditable=true]",
      "div.ProseMirror[contenteditable=true]",
      "[contenteditable=true][role=textbox]",
      "textarea[placeholder]",
    ],
    answer:
      ".font-claude-response, [data-testid=assistant-message], .standard-markdown, [data-is-streaming]",
    code: "pre, [data-testid=code-block]",
    shell: "[data-testid=code-block]",
  },
};
