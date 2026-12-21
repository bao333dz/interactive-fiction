import { prisma } from "../src/db.js";

async function main() {
  const existing = await prisma.story.findFirst({
    where: { title: "Night at the Lighthouse" },
  });

  if (existing) {
    console.log(`Seed skipped: story already exists (id=${existing.id}).`);
    return;
  }

  const story = await prisma.story.create({
    data: {
      title: "Night at the Lighthouse",
      summary: "A sample story with 8 scenes for testing branching choices and the graph.",
      published: false,
    },
  });

  const scenes = await Promise.all([
    prisma.scene.create({
      data: {
        storyId: story.id,
        title: "Pier",
        body: "Fog blankets the pier. You hear a bell ringing from the lighthouse.",
      },
    }),
    prisma.scene.create({
      data: {
        storyId: story.id,
        title: "Spiral staircase",
        body: "Your flashlight flickers. An iron door stands ajar to your left.",
      },
    }),
    prisma.scene.create({
      data: {
        storyId: story.id,
        title: "Slippery rocky ledge",
        body: "Waves crash against the cliff, and your shoe slips on the wet moss.",
      },
    }),
    prisma.scene.create({
      data: {
        storyId: story.id,
        title: "Old engine room",
        body: "The generator is still warm. There's a backup switch.",
      },
    }),
    prisma.scene.create({
      data: {
        storyId: story.id,
        title: "Dark corridor",
        body: "Footsteps echo behind you, but no one is there.",
      },
    }),
    prisma.scene.create({
      data: {
        storyId: story.id,
        title: "Ending: Lost",
        body: "The fog swallows the way back. You can't find the pier again.",
        isEnding: true,
      },
    }),
    prisma.scene.create({
      data: {
        storyId: story.id,
        title: "Lantern room",
        body: "The glass lens blazes to life when the switch is flipped.",
      },
    }),
    prisma.scene.create({
      data: {
        storyId: story.id,
        title: "Ending: Rescue signal",
        body: "A patrol boat responds to the light. You're safe.",
        isEnding: true,
      },
    }),
  ]);

  const [s0, s1, s2, s3, s4, s5, s6, s7] = scenes;

  await prisma.story.update({
    where: { id: story.id },
    data: { startSceneId: s0.id },
  });

  await prisma.choice.createMany({
    data: [
      { label: "Climb the lighthouse", fromSceneId: s0.id, toSceneId: s1.id },
      { label: "Cross the rocky ledge", fromSceneId: s0.id, toSceneId: s2.id },
      { label: "Enter the engine room", fromSceneId: s1.id, toSceneId: s3.id },
      { label: "Go deeper into the corridor", fromSceneId: s1.id, toSceneId: s4.id },
      { label: "Retreat into the fog", fromSceneId: s2.id, toSceneId: s5.id },
      { label: "Flip the backup switch", fromSceneId: s3.id, toSceneId: s6.id },
      { label: "Return to the fog", fromSceneId: s4.id, toSceneId: s5.id },
      { label: "Fire a flare from the lantern room", fromSceneId: s6.id, toSceneId: s7.id },
    ],
  });

  console.log(`Seeded story "${story.title}" (id=${story.id}) with 8 scenes.`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });