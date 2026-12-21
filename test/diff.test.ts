import { test } from "node:test";
import assert from "node:assert/strict";
import { read, compare, report } from "../src/compare.ts";
const check = (a: any, b: any) => compare(a, b)[0];
test("OpenAPI removal", () =>
  assert.equal(
    check({ paths: { "/users": { get: {} } } }, { paths: { "/users": {} } })
      .path,
    "paths/~1users/get",
  ));
test("type keyword", () =>
  assert.equal(
    check({ type: "string" }, { type: "integer" }).level,
    "Breaking",
  ));
test("enum narrowed", () =>
  assert.equal(
    check({ enum: ["a", "b"] }, { enum: ["a"] }).reason,
    "Enum narrowed",
  ));
test("new required", () =>
  assert.equal(check({}, { required: ["a"] }).level, "Breaking"));
test("set order", () =>
  assert.deepEqual(
    compare({ required: ["a", "b"] }, { required: ["b", "a"] }),
    [],
  ));
test("YAML scalar type", () =>
  assert.equal(
    check(read("flag: true", "YAML"), read('flag: "true"', "YAML")).level,
    "Breaking",
  ));
test("CSV quoted rows reordered", () => {
  const csv = (s: string) => read("id,name\n" + s, "CSV");
  assert.deepEqual(compare(csv('a,"a,b"\nb,x'), csv('b,x\na,"a,b"')), []);
});
test("20 percent threshold", () =>
  assert.equal(check({ price: 10 }, { price: 8 }).reason, "Price shift ≥20%"));
test("below threshold", () =>
  assert.equal(check({ price: 10 }, { price: 11 }).reason, "Value changed"));
test("i18n", () =>
  assert.equal(
    check({ text: "Hi {{name}} %s" }, { text: "Hi {{user}} %s" }).level,
    "Breaking",
  ));
test("safe key", () => assert.equal(check({}, { k: null }).level, "Safe"));
test("key order", () =>
  assert.deepEqual(compare({ a: 1, b: 2 }, { b: 2, a: 1 }), []));
test("duplicate rows and headers", () => {
  for (const s of ["a,b\n1,2\n1,3", "a,a\n1,2", "a,b\n1"])
    assert.throws(() => read(s, "CSV"));
});
test("invalid documents", () => {
  for (const s of ["", "null", "{", '{"a":1,"a":2}'])
    assert.throws(() => read(s, "JSON"));
});
test("alias blocked", () =>
  assert.throws(() => read("a: &a [1]\nb: *a", "YAML")));
test("prototype keys", () =>
  assert.equal(
    check({}, read('{"__proto__":true}', "JSON")).path,
    "__proto__",
  ));
test("checklist", () =>
  assert.match(report([], [true], "CSV"), /\[x\] Verify/));
test("valid compact JSON", () => assert.equal(read('{"k":1}', "JSON").k, 1));
