import assert from "node:assert/strict";
import test from "node:test";
import {formatError} from "../src/utils/error";

test("transport errors include nested codes and handle cyclic causes", () => {
    const cause = {code: "SELF_SIGNED_CERT_IN_CHAIN", cause: {} as unknown};
    cause.cause = cause;
    const error = new TypeError("fetch failed", {cause});
    assert.equal(formatError(error), "TypeError: fetch failed [SELF_SIGNED_CERT_IN_CHAIN]");
    assert.equal(formatError(new Error("plain")), "Error: plain");
    assert.match(formatError(new AggregateError([{code: "ETIMEDOUT"}, {code: "ECONNRESET"}], "failed")), /ETIMEDOUT, ECONNRESET/);
});
