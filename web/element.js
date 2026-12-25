import { createElement } from "react";
import { createRoot } from "react-dom/client";
import { IntelligentUI, instructions, parse, validate } from "../sdk/index.js";

class OpenIUI extends HTMLElement {
  static observedAttributes = [
    "theme",
    "allow-programs",
    "streaming",
    "message-id",
    "allow-submit",
  ];
  static instructions = instructions;
  static parse = parse;
  static validate = validate;
  #content = "";
  #root;
  #revision = 0;
  #host = this.attachShadow({ mode: "open" });
  connectedCallback() {
    if (this.#root) return;
    if (Object.hasOwn(this, "content")) {
      const value = this.content;
      delete this.content;
      this.content = value;
    }
    this.#root = createRoot(this.#host);
    this.#render();
  }
  disconnectedCallback() {
    this.#root?.unmount();
    this.#root = null;
  }
  attributeChangedCallback() {
    this.#render();
  }
  get content() {
    return this.#content;
  }
  set content(value) {
    this.#content = value;
    this.#render();
  }
  reset() {
    this.#revision++;
    this.#render();
  }
  appendChunk(chunk) {
    if (typeof chunk !== "string" || typeof this.content !== "string")
      throw TypeError("Expected a text stream");
    if (this.content.length + chunk.length > 65536)
      throw RangeError("OpenIUI stream too long");
    this.setAttribute("streaming", "");
    this.content += chunk;
  }
  finish() {
    this.removeAttribute("streaming");
  }
  #emit(name, values, id) {
    this.dispatchEvent(
      new CustomEvent(name, {
        detail: { values, id },
        bubbles: true,
        composed: true,
      }),
    );
  }
  #render() {
    if (!this.#root) return;
    const theme = this.getAttribute("theme");
    const streaming = this.hasAttribute("streaming");
    this.#root.render(
      createElement(
        "div",
        null,
        createElement("style", null, ":host{display:block;min-width:0}"),
        createElement(IntelligentUI, {
          key: JSON.stringify([
            this.getAttribute("message-id"),
            this.#revision,
          ]),
          theme: ["light", "dark"].includes(theme) ? theme : "auto",
          content: this.content,
          streaming,
          allowPrograms: this.hasAttribute("allow-programs"),
          onChange: (values, id) => this.#emit("openiui-change", values, id),
          onSubmit:
            !streaming && this.hasAttribute("allow-submit")
              ? (values, id) => this.#emit("openiui-submit", values, id)
              : undefined,
        }),
      ),
    );
  }
}
if (!customElements.get("open-iui")) customElements.define("open-iui", OpenIUI);
