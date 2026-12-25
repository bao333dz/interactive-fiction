import test from "node:test";
import assert from "node:assert/strict";
import { validateStoryGraph } from "../src/services/graphValidation.js";

test("valid branching story ending at isEnding=true", () => {
  const result = validateStoryGraph({
    startSceneId: 1,
    scenes: [
      { id: 1, title: "Start", isEnding: false, outgoing: [{ id: 10, toSceneId: 2 }] },
      { id: 2, title: "Ending", isEnding: true, outgoing: [] },
    ],
  });

  assert.equal(result.valid, true);
  assert.deepEqual(result.unreachable, []);
  assert.deepEqual(result.deadEnds, []);
  assert.deepEqual(result.issues, []);
});

test("detects unreachable scenes and dead ends", () => {
  const result = validateStoryGraph({
    startSceneId: 1,
    scenes: [
      { id: 1, title: "Start", isEnding: false, outgoing: [{ id: 10, toSceneId: 2 }] },
      { id: 2, title: "Stuck", isEnding: false, outgoing: [] },
      { id: 3, title: "Orphan", isEnding: true, outgoing: [] },
    ],
  });

  assert.equal(result.valid, false);
  assert.deepEqual(
    result.unreachable.map((s) => s.id),
    [3]
  );
  assert.deepEqual(
    result.deadEnds.map((s) => s.id),
    [2]
  );
});

test("handles cyclic graph without infinite loop (with reachable ending)", () => {
  const result = validateStoryGraph({
    startSceneId: 1,
    scenes: [
      {
        id: 1,
        title: "Loop A",
        isEnding: false,
        outgoing: [
          { id: 10, toSceneId: 2 },
          { id: 11, toSceneId: 3 },
        ],
      },
      { id: 2, title: "Loop B", isEnding: false, outgoing: [{ id: 12, toSceneId: 1 }] },
      { id: 3, title: "Exit", isEnding: true, outgoing: [] },
    ],
  });

  assert.equal(result.valid, true);
  assert.deepEqual(result.visitedIds.sort((a, b) => a - b), [1, 2, 3]);
});

test("flags cyclic graph with no ending as dead end", () => {
  const result = validateStoryGraph({
    startSceneId: 1,
    scenes: [
      { id: 1, title: "Cycle 1", isEnding: false, outgoing: [{ id: 10, toSceneId: 2 }] },
      { id: 2, title: "Cycle 2", isEnding: false, outgoing: [{ id: 11, toSceneId: 1 }] },
    ],
  });

  assert.equal(result.valid, false);
  assert.equal(result.deadEnds.length, 2);
});

test("fails when startSceneId is missing", () => {
  const result = validateStoryGraph({
    startSceneId: null,
    scenes: [{ id: 1, title: "Only", isEnding: true, outgoing: [] }],
  });

  assert.equal(result.valid, false);
  assert.equal(result.issues[0].type, "missing_start_scene");
});