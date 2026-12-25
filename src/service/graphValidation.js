export function validateStoryGraph(story) {
  const scenes = Array.isArray(story?.scenes) ? story.scenes : [];
  const sceneMap = new Map(scenes.map((scene) => [scene.id, scene]));

  const outgoingMap = new Map();
  const brokenChoices = [];

  for (const scene of scenes) {
    const rawChoices = Array.isArray(scene.outgoing)
      ? scene.outgoing
      : Array.isArray(scene.choices)
        ? scene.choices
        : [];

    const validTargets = [];
    for (const choice of rawChoices) {
      if (!sceneMap.has(choice.toSceneId)) {
        brokenChoices.push({
          choiceId: choice.id ?? null,
          fromSceneId: scene.id,
          toSceneId: choice.toSceneId,
          label: choice.label ?? "",
        });
      } else {
        validTargets.push(choice.toSceneId);
      }
    }
    outgoingMap.set(scene.id, validTargets);
  }

  const startSceneId = story?.startSceneId ?? null;
  const hasStart = startSceneId !== null && sceneMap.has(startSceneId);

  const visited = new Set();
  if (hasStart) {
    const queue = [startSceneId];
    visited.add(startSceneId);

    while (queue.length > 0) {
      const currentId = queue.shift();
      const targets = outgoingMap.get(currentId) || [];

      for (const targetId of targets) {
        if (!visited.has(targetId)) {
          visited.add(targetId);
          queue.push(targetId);
        }
      }
    }
  }

  const unreachable = scenes
    .filter((scene) => !visited.has(scene.id))
    .map((scene) => ({
      id: scene.id,
      title: scene.title,
      reason: "unreachable",
    }));

  const deadEnds = scenes
    .filter((scene) => {
      const targets = outgoingMap.get(scene.id) || [];
      return !scene.isEnding && targets.length === 0;
    })
    .map((scene) => ({
      id: scene.id,
      title: scene.title,
      reachable: visited.has(scene.id),
      reason: "dead_end",
    }));

  const reachableDeadEnds = deadEnds.filter((item) => item.reachable);

  const issues = [];
  if (!hasStart) {
    issues.push({
      type: "missing_start_scene",
      sceneId: startSceneId,
      message: "Story must have a valid startSceneId before publishing.",
    });
  }
  for (const item of unreachable) {
    issues.push({
      type: "unreachable_scene",
      sceneId: item.id,
      title: item.title,
      message: `Scene #${item.id} ("${item.title}") is unreachable from the start scene.`,
    });
  }
  for (const item of reachableDeadEnds) {
    issues.push({
      type: "dead_end_scene",
      sceneId: item.id,
      title: item.title,
      message: `Scene #${item.id} ("${item.title}") is not an ending and has no outgoing choices.`,
    });
  }
  for (const item of brokenChoices) {
    issues.push({
      type: "broken_choice_target",
      sceneId: item.fromSceneId,
      choiceId: item.choiceId,
      toSceneId: item.toSceneId,
      message: `Choice from scene #${item.fromSceneId} points to missing target scene #${item.toSceneId}.`,
    });
  }

  return {
    valid:
      hasStart &&
      unreachable.length === 0 &&
      reachableDeadEnds.length === 0 &&
      brokenChoices.length === 0,
    startSceneId,
    visitedIds: [...visited],
    unreachable,
    deadEnds: reachableDeadEnds,
    allDeadEnds: deadEnds,
    brokenChoices,
    issues,
  };
}