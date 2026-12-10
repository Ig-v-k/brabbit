// Smoke test of the page: runs the scripts listed in index.html, in their order, against a minimal DOM stub,
// and checks that every metric block is filled. Guards the load order and the wiring between UI and core.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');

function element(id = '') {
    const listeners = {};
    return {
        id, textContent: '', value: '', children: [], options: [], attributes: {},
        add(option) { this.options.push(option); },
        append(...items) { this.children.push(...items); },
        replaceChildren(...items) { this.children = items; },
        setAttribute(name, value) { this.attributes[name] = value; },
        addEventListener(type, listener) { (listeners[type] = listeners[type] || []).push(listener); },
        dispatch(type) { (listeners[type] || []).forEach(listener => listener()); },
        showModal() { this.open = true; }
    };
}

function loadPage() {
    const elements = {};
    const documentListeners = {};
    const document = {
        getElementById: id => (elements[id] = elements[id] || element(id)),
        createElement: tag => element(tag),
        addEventListener: (type, listener) => (documentListeners[type] = listener)
    };
    const context = vm.createContext({document, Option: function (text, value) { return {text, value}; }, console});
    const scripts = [...html.matchAll(/<script src="([^"]+)"/g)].map(match => match[1]);
    // One shared script, like the browser: top-level const declarations are visible to later scripts.
    const source = scripts.map(src => fs.readFileSync(path.join(ROOT, src), 'utf8')).join('\n;\n');
    vm.runInContext(source, context, {filename: 'index.html scripts'});
    documentListeners.DOMContentLoaded();
    return {elements, scripts};
}

test('page renders every metric block from the scripts in index.html', () => {
    const {elements, scripts} = loadPage();
    assert.ok(scripts.length >= 3, 'scripts found in index.html');
    const ids = [...html.matchAll(/id="([a-zA-Z0-9]+-val)"/g)].map(match => match[1]);
    assert.ok(ids.length >= 10);
    for (const id of ids) {
        const text = elements[id] && elements[id].textContent;
        assert.ok(text && text !== 'load...' && !/NaN|undefined/.test(text), `${id}: "${text}"`);
    }
    assert.match(elements.summary.textContent, /^\d+ tracks, [\d,]+ words\./);
    assert.match(elements.version.textContent, /^v\d+\.\d+/);
    assert.ok(elements['tracks-table'].children.length === 2, 'table head and body');
});

test('album selector re-renders for one album', () => {
    const {elements} = loadPage();
    const select = elements.album;
    assert.ok(select.options.length > 1);
    const before = elements.summary.textContent;
    select.value = select.options[0].value;
    select.dispatch('change');
    assert.notEqual(elements.summary.textContent, before);
    assert.match(elements.summary.textContent, /^\d+ tracks?, /);
});
