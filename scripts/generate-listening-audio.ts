import 'dotenv/config';
import { generateListeningAudioTrack } from '../server/listening/audioGenerator.js';
import {
  LISTENING_VARIANT_IDS,
  type ListeningVariantId,
} from '../server/listening/mockListeningScripts.js';

function formatClock(seconds: number): string {
  const total = Math.round(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

async function main() {
  const arg = process.argv.find((a) => a.startsWith('--variant='));
  const rawVariant = arg ? arg.split('=')[1] : 'all';

  let targets: ListeningVariantId[];
  if (rawVariant === 'all') {
    targets = [...LISTENING_VARIANT_IDS];
  } else if ((LISTENING_VARIANT_IDS as string[]).includes(rawVariant)) {
    targets = [rawVariant as ListeningVariantId];
  } else {
    throw new Error(
      `Unknown variant "${rawVariant}". Expected one of: all, ${LISTENING_VARIANT_IDS.join(', ')}`,
    );
  }

  for (const variantId of targets) {
    console.log(`\n=== Generating 32-minute IELTS Listening single-track MP3 (${variantId}) ===`);
    const result = await generateListeningAudioTrack(variantId, {
      onProgress: (p) => {
        console.log(
          `[${p.variantId}] (${p.completedSteps}/${p.totalSteps}) [${p.phase}] ${p.currentLabel}`,
        );
      },
    });

    console.log(`\nGenerated: ${result.outputPath}`);
    console.log(
      `Duration: ${formatClock(result.totalDurationSec)} (${result.totalDurationSec}s) | ` +
        `Speech: ${formatClock(result.speechDurationSec)} | Pauses/Chimes: ${formatClock(result.silenceDurationSec)} | ` +
        `Size: ${(result.fileSizeBytes / (1024 * 1024)).toFixed(2)} MB`,
    );
  }
}

main().catch((err) => {
  console.error('\nListening audio generation failed:', err instanceof Error ? err.message : err);
  process.exit(1);
});
