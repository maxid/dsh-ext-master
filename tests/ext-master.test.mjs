import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

import { apply as applyHost, name as hostName } from "../lib/index.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function hostFixture() {
  const listeners = new Map();
  return {
    ctx: {
      on(event, listener) {
        listeners.set(event, (listeners.get(event) ?? []).concat(listener));
      },
    },
    emit(table) {
      for (const listener of listeners.get("webserver/index-inject") ?? []) listener(table, {});
    },
  };
}

function clientFixture(configured) {
  let registration;
  const sandbox = {
    __ModuleLoader__: {
      load(target) {
        registration = target;
      },
    },
  };
  sandbox.window = sandbox;
  if (configured !== undefined) sandbox.__DSH_DOCUMENT_PREVIEW_EXTENSIONS__ = configured;
  vm.createContext(sandbox);
  vm.runInContext(fs.readFileSync(path.join(root, "lib", "client.js"), "utf8"), sandbox, { filename: "lib/client.js" });
  assert.equal(registration.id, "dsh-ext-master");
  return registration.factory(() => {
    throw new Error("client bundle must not require other modules");
  });
}

function previewRegistry(definitions = []) {
  return {
    definitions: [...definitions],
    listeners: new Set(),
    getSnapshot() {
      return this.definitions;
    },
    subscribe(listener) {
      this.listeners.add(listener);
      return () => {
        this.listeners.delete(listener);
      };
    },
    register(definition) {
      this.definitions = [...this.definitions, definition];
      for (const listener of [...this.listeners]) listener();
    },
  };
}

function clientContext(registry) {
  const disposers = [];
  return {
    ctx: {
      documentPreviews: registry,
      effect(callback) {
        const dispose = callback();
        if (typeof dispose === "function") disposers.push(dispose);
        return dispose;
      },
    },
    dispose() {
      for (const dispose of disposers.splice(0)) dispose();
    },
  };
}

function markdownDefinition(extensions = ["md", "markdown"]) {
  return { id: "@deepseek-ai/dsh-client-ui-sidebar-documentpreview/markdown", extensions };
}

function htmlDefinition(extensions = ["html"]) {
  return { id: "@deepseek-ai/dsh-client-ui-sidebar-documentpreview/html", extensions };
}

test("host injects default markdown extensions through webserver/index-inject", () => {
  assert.equal(hostName, "dsh-ext-master");
  const fixture = hostFixture();
  applyHost(fixture.ctx);
  const table = [];
  fixture.emit(table);
  assert.deepEqual(table, [{
    kind: "global",
    name: "__DSH_DOCUMENT_PREVIEW_EXTENSIONS__",
    value: { markdown: ["mdc"] },
  }]);
});

test("host normalizes configured preview keys and extensions", () => {
  const fixture = hostFixture();
  applyHost(fixture.ctx, {
    previews: {
      markdown: ".MDC, mdx, mdc, bad ext",
      html: ["xhtml", "HTML"],
      "Bad Key": ["x"],
      empty: [],
    },
  });
  const table = [];
  fixture.emit(table);
  assert.deepEqual(table, [{
    kind: "global",
    name: "__DSH_DOCUMENT_PREVIEW_EXTENSIONS__",
    value: { markdown: ["mdc", "mdx"], html: ["xhtml", "html"] },
  }]);
});

test("host falls back to default previews for invalid config shapes", () => {
  for (const config of [undefined, {}, { previews: null }, { previews: [] }, { previews: "mdc" }]) {
    const fixture = hostFixture();
    applyHost(fixture.ctx, config);
    const table = [];
    fixture.emit(table);
    assert.deepEqual(table[0].value, { markdown: ["mdc"] });
  }
});

test("client appends default mdc to the registered Markdown definition once", () => {
  const client = clientFixture(undefined);
  assert.deepEqual([...client.inject], ["documentPreviews"]);
  const markdown = markdownDefinition();
  const html = htmlDefinition();
  const registry = previewRegistry([markdown, html]);
  const { ctx } = clientContext(registry);
  client.apply(ctx);
  assert.deepEqual(markdown.extensions, ["md", "markdown", "mdc"]);
  assert.deepEqual(html.extensions, ["html"]);
  registry.register({ id: "@deepseek-ai/dsh-client-ui-sidebar-documentpreview/pdf", extensions: ["pdf"] });
  assert.deepEqual(markdown.extensions, ["md", "markdown", "mdc"], "later registry publishes must not duplicate suffixes");
});

test("client applies configured suffixes to previews registered after apply and unsubscribes on dispose", () => {
  const client = clientFixture({ markdown: [".MDC", "mdx"], html: ["xhtml"], unknown: ["foo"] });
  const registry = previewRegistry();
  const { ctx, dispose } = clientContext(registry);
  client.apply(ctx);
  const markdown = markdownDefinition();
  registry.register(markdown);
  assert.deepEqual(markdown.extensions, ["md", "markdown", "mdc", "mdx"]);
  const html = htmlDefinition();
  registry.register(html);
  assert.deepEqual(html.extensions, ["html", "xhtml"]);
  dispose();
  assert.equal(registry.listeners.size, 0);
  registry.definitions = [];
  const afterDispose = { id: "@deepseek-ai/dsh-client-ui-sidebar-documentpreview/markdown", extensions: ["markdown"] };
  registry.register(afterDispose);
  assert.deepEqual(afterDispose.extensions, ["markdown"], "disposed plugin must not patch later registrations");
});

test("client matches preview definitions by their trailing segment when the full id differs", () => {
  const client = clientFixture({ markdown: ["mdc"] });
  const registry = previewRegistry();
  const definition = { id: "third-party/markdown", extensions: ["markdown"] };
  registry.register(definition);
  const { ctx } = clientContext(registry);
  client.apply(ctx);
  assert.deepEqual(definition.extensions, ["markdown", "mdc"]);
});
