import * as cheerio from "cheerio";
import { HtmlFilterType, MatchConfig } from "./types.js";

export function extractPart(html: string, match: MatchConfig): string {
    const $ = cheerio.load(html, {xmlMode: match.xmlMode});
    const nodes = $(match.selector);

    if (nodes.length === 0) {
        // лучше явно сигналить, чем молча писать пустоту.
        throw new Error(`Selector not found: ${match.selector}`);
    }

    const filters = match.filters ?? [];
    applyHtmlFilters($, nodes, Array.isArray(filters) ? filters : [filters]);

    let extracted = "";

    if (match.extract === "text") {
        extracted = nodes
            .map((_, el) => $(el).text())
            .get()
            .join("\n");
    } else if (match.extract === "html") {
        extracted = nodes
            .map((_, el) => $.html(el))
            .get()
            .join("\n");
    }

    return normalize(extracted);
}

function applyHtmlFilters(
    $: cheerio.CheerioAPI,
    nodes: cheerio.Cheerio<any>,
    filters: HtmlFilterType[]
): void {
    for (const filter of filters) {
        switch (filter) {
            case "removeDataId":
                nodes.removeAttr("data-id");
                nodes.find("[data-id]").removeAttr("data-id");
                break;
            case "cleanWikipediaMarkup":
                nodes.find("sup, link").remove();
                nodes.filter("link").remove();
                nodes.removeAttr("id").removeAttr("style").removeAttr("about").removeAttr("align");
                nodes.find("[id], [style], [about], [align]").removeAttr("id").removeAttr("style").removeAttr("about").removeAttr("align");
                break;
            default:
                throw new Error(`Unknown HTML filter: ${filter}`);
        }
    }
}

export function extractJson(data: unknown, jsonPath: string): string {
    // Handle root-level data
    if (!jsonPath || jsonPath === '$') {
        return typeof data === 'object' ? JSON.stringify(data) : String(data);
    }

    if (jsonPath.includes(';')) {
        const paths = jsonPath.split(';').map(p => p.trim());
        const results = paths.map(p => {
            const val = getByPath(data, p);
            return typeof val === 'object' ? JSON.stringify(val) : String(val);
        });
        return results.join(' | ');
    }

    // Handle [*][index] - extract specific index from array of arrays
    const arrayIndexMatch = jsonPath.match(/^(\$|\w+(?:\.\w+)*(?:\[\d+\])*)\[\*\]\[(\d+)\]$/);
    if (arrayIndexMatch) {
        const [, basePath, index] = arrayIndexMatch;
        const array = basePath === '$' ? data : getByPath(data, basePath);

        if (!Array.isArray(array)) {
            throw new Error(`Path "${basePath}" is not an array`);
        }

        const idx = parseInt(index, 10);
        const values = array.map(item => Array.isArray(item) ? item[idx] : null).filter(v => v != null);
        return JSON.stringify(values);
    }

    if (jsonPath.includes('[*]')) {
        const [arrayPath, fields] = jsonPath.split('[*].');
        const array = getByPath(data, arrayPath);

        if (!Array.isArray(array)) {
            throw new Error(`Path "${arrayPath}" is not an array`);
        }

        const fieldList = fields.replace(/[{}]/g, '').split(',').map(f => f.trim());

        return array.map(item =>
            fieldList.map(field => {
                const val = getByPath(item, field);
                return typeof val === 'object' ? JSON.stringify(val) : val;
            }).join(': ')
        ).join('\n');
    }

    const result = getByPath(data, jsonPath);
    return typeof result === 'object' ? JSON.stringify(result) : String(result);
}

export function extractMultiple(html: string, selectors: string[], extract: "text" | "html"): string[] {
    const $ = cheerio.load(html);
    return selectors.map(selector => {
        const node = $(selector).first();
        if (node.length === 0) {
            throw new Error(`Selector not found: ${selector}`);
        }
        const value = extract === "text" ? node.text() : $.html(node);
        return normalize(value);
    });
}

function getByPath(obj: unknown, path: string): unknown {
    const parts = path.split(/\.|\[|\]/).filter(p => p);
    let current: any = obj;

    for (const part of parts) {
        if (current == null) return undefined;
        current = current[part];
    }

    return current;
}

function normalize(s: string): string {
    // Нормализация, чтобы не реагировать на случайные пробелы/переводы строк.
    return s
        .replace(/\r\n/g, "\n")
        .replace(/[ \t]+/g, " ")
        .replace(/\n{3,}/g, "\n\n")
        .trim();
}
