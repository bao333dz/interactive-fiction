UPDATE "Story"
SET "startSceneId" = (
    SELECT MIN("Scene"."id")
    FROM "Scene"
    WHERE "Scene"."storyId" = "Story"."id"
)
WHERE "Story"."startSceneId" IS NULL
  AND EXISTS (
    SELECT 1
    FROM "Scene"
    WHERE "Scene"."storyId" = "Story"."id"
  );
