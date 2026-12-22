import assert from "node:assert/strict";
import test from "node:test";
import { errorHandler } from "../src/middleware/errorHandler.js";
import { notFound } from "../src/middleware/notFound.js";

function createResponse() {
  return {
    headersSent: false,
    statusCode: null,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
}

test("maps Prisma unique constraint errors to 409", () => {
  const response = createResponse();

  errorHandler({ code: "P2002" }, {}, response, assert.fail);

  assert.equal(response.statusCode, 409);
  assert.deepEqual(response.body, {
    error: "A record with these values already exists.",
  });
});

test("maps missing Prisma records to 404", () => {
  const response = createResponse();

  errorHandler({ code: "P2025" }, {}, response, assert.fail);

  assert.equal(response.statusCode, 404);
  assert.deepEqual(response.body, { error: "Record not found." });
});

test("returns a JSON 404 for unmatched routes", () => {
  const response = createResponse();

  notFound({}, response);

  assert.equal(response.statusCode, 404);
  assert.deepEqual(response.body, { error: "Not found" });
});
