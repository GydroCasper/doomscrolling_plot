// Include nested transport codes without dumping request objects or credentials.
export function formatError(error: unknown): string {
    const codes = new Set<string>();
    const visited = new Set<object>();
    function visit(value: unknown) {
        if (!value || typeof value !== "object" || visited.has(value)) return;
        visited.add(value);
        const detail = value as {code?: unknown; cause?: unknown; errors?: unknown};
        if (typeof detail.code === "string" && /^[A-Z][A-Z0-9_]+$/.test(detail.code)) codes.add(detail.code);
        visit(detail.cause);
        if (Array.isArray(detail.errors)) detail.errors.forEach(visit);
    }
    visit(error);
    return `${error}${codes.size ? ` [${[...codes].join(", ")}]` : ""}`;
}
