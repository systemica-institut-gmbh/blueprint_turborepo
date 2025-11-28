import type { ProcessorMap } from "@repo/tasks";

/**
 * CPU-bound sample processors.
 * These intentionally perform synchronous work to demonstrate routing heavy jobs
 * to the CPU queue/runner.
 */
export const cpuProcessors: ProcessorMap = {
  "simulate-report-generation": async (data) => {
    const iterations = Number(data?.iterations ?? 3_000_000);
    let checksum = 0;

    for (let i = 0; i < iterations; i++) {
      checksum += Math.sqrt((i % 997) + 1);
    }

    return { checksum: Number(checksum.toFixed(3)) };
  },
};
