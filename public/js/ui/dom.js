// Dom: the only module that looks elements up by id. Thin, so blocks stay testable through their pure parts.

const Dom = (() => {
    const byId = id => document.getElementById(id);

    const setText = (id, text) => {
        byId(id).textContent = text;
    };

    /** Writes {id: text} into the page. */
    const setTexts = texts => Object.entries(texts).forEach(([id, text]) => setText(id, text));

    const on = (id, type, listener) => byId(id).addEventListener(type, listener);

    return Object.freeze({byId, setText, setTexts, on});
})();
