export type ConfigFile = SourceConfig[];

export type SourceConfig = {
    id: string;
    url: string;
    match: MatchConfig;
    headers?: Record<string, string>;
    method?: "GET" | "POST";
    body?: object;
    playwright?: PlaywrightOptions;
    frequency?: "daily" | "monthly";
    changeFilter?: ChangeFilter;
    threshold?: ValueThreshold;
};

export type ValueThreshold = {
    below: number;
};

export type ChangeFilter = {
    type: "numericThreshold";
    step: number;
};

export type PlaywrightOptions = {
    headless?: boolean;
    waitForSelector?: string;
    timeoutMs?: number;
};

export type MatchConfig = {
    selector: string;           // CSS selector
    xmlMode?: boolean;
    selectors?: string[];       // CSS selectors to extract parameters for transformer
    extract: ExtractMode;       // what to extract
    filters?: HtmlFilterType | HtmlFilterType[];
    jsonPath?: string;
    transformer?: TransformerType;
    transformerOptions?: TransformerOptions;
};

export type ExtractMode = "text" | "html" | "attr" | "json";

export type HtmlFilterType = "cleanWikipediaMarkup" | "removeDataId";

export type SnapshotsFile = Record<string, string>;

export type TransformerType = "percentChange" | "percentChangeDifferentDay";

export type TransformerOptions = {
    dateField?: string;
    valueField?: string;
};

export type Summary = {
    unchanged: number;
    skipped: number;
    failed: number;
    changed: string[];
};
