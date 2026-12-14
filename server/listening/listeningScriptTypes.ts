export type TtsVoiceName = 'Puck' | 'Charon' | 'Kore' | 'Fenrir' | 'Zephyr';

export interface SpeakerVoiceSpec {
  name: string;
  voice: TtsVoiceName;
  style: string;
}

export interface DialogueTurn {
  speaker: string;
  text: string;
}

export type TimelineSegment =
  | {
      id: string;
      kind: 'chime';
      durationMs: number;
      label: string;
    }
  | {
      id: string;
      kind: 'silence';
      seconds: number;
      label: string;
      part?: string;
    }
  | {
      id: string;
      kind: 'examiner';
      text: string;
      label: string;
      part?: string;
    }
  | {
      id: string;
      kind: 'monologue';
      speaker: SpeakerVoiceSpec;
      text: string;
      label: string;
      part: string;
    }
  | {
      id: string;
      kind: 'dialogue';
      speakers: [SpeakerVoiceSpec, SpeakerVoiceSpec];
      turns: DialogueTurn[];
      label: string;
      part: string;
    };

export type ListeningVariantId = 'v1' | 'v2' | 'v3' | 'v4' | 'v5' | 'v6';

export interface VariantAudioBlueprint {
  variantId: ListeningVariantId;
  outputFileName: string;
  title: string;
  targetDurationSeconds: number;
  examiner: SpeakerVoiceSpec;
  segments: TimelineSegment[];
}

export const IELTS_EXAMINER_SPEC: SpeakerVoiceSpec = {
  name: 'Examiner',
  voice: 'Kore',
  style:
    'Authoritative British female IELTS Academic listening examiner, crisp Received Pronunciation, calm studio clarity, formal measured pacing with clean natural pauses.',
};
