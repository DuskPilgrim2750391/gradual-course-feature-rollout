import { infrai } from "./infrai_flags.ts";

const FLAG_KEY = "courses.adaptive_quiz_hints";

async function releaseAdaptiveHints(percentage: number): Promise<void> {
  if (!Number.isInteger(percentage) || percentage < 0 || percentage > 100) {
    throw new RangeError("Rollout percentage must be an integer from 0 through 100.");
  }

  let flag;
  try {
    flag = await infrai.flags.get(FLAG_KEY);
  } catch (error) {
    if (!(error instanceof Error) || !error.message.includes("not found")) throw error;
    flag = await infrai.flags.set({
      key: FLAG_KEY,
      description: "Adaptive hints for learners taking course quizzes",
      type: "bool",
      default_value: false,
      enabled: true,
    });
  }
  await infrai.flags.rollout(FLAG_KEY, {
    percentage,
    salt: "adaptive-quiz-hints-v1",
    sticky_unit: "user_id",
    version: flag.version,
  });

  console.log(`Adaptive quiz hints are assigned to ${percentage}% of learners.`);
}

const percentage = Number(process.argv[2] ?? "10");
await releaseAdaptiveHints(percentage);
