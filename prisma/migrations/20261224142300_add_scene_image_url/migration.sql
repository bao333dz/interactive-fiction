-- Add a background image URL to every scene, including existing scenes.
ALTER TABLE "Scene" ADD COLUMN "imageUrl" TEXT NOT NULL DEFAULT 'https://placehold.co/1600x900/111827/ffffff?text=Scene+Background';
