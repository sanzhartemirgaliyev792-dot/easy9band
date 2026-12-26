#!/usr/bin/env python3
"""
High-realism IELTS Academic Listening track builder using Kokoro-82M neural TTS.
Reads exported blueprint JSON (from server/listening/mockListeningScripts.ts),
synthesizes every segment with distinct British & Commonwealth/North American voices,
applies studio-grade pacing, gentle room tone, warm Cambridge chimes, exact exam pauses,
and single-pass LAME MP3 mastering.
"""

from __future__ import annotations

import argparse
import concurrent.futures
import hashlib
import json
import os
import re
import subprocess
import sys
import time
from pathlib import Path
from typing import Any

import numpy as np
import soundfile as sf
import onnxruntime as ort
from kokoro_onnx import Kokoro
from scipy.signal import butter, sosfilt

SAMPLE_RATE = 24000

# 7 completely distinct voices per variant (Examiner bf_emma is NEVER reused for any character)
# Authentic IELTS mix: ~75% British RP/Regional + ~25% North American/Commonwealth variety
CAST_MAP: dict[str, dict[str, tuple[str, str, float]]] = {
    "v1": {
        "Examiner": ("bf_emma", "en-gb", 0.95),
        "Coordinator": ("bf_alice", "en-gb", 1.00),
        "Liam": ("bm_daniel", "en-gb", 1.01),
        "Guide": ("bm_lewis", "en-gb", 0.98),
        "Clara": ("bf_isabella", "en-gb", 1.01),
        "Ben": ("am_michael", "en-us", 1.00),
        "Lecturer": ("bm_george", "en-gb", 0.95),
    },
    "v2": {
        "Examiner": ("bf_emma", "en-gb", 0.95),
        "Emma": ("bf_isabella", "en-gb", 1.00),
        "Daniel": ("am_fenrir", "en-us", 1.00),
        "Arthur": ("bm_george", "en-gb", 0.96),
        "Maya": ("bf_alice", "en-gb", 1.01),
        "Owen": ("bm_fable", "en-gb", 1.00),
        "Lecturer": ("bf_lily", "en-gb", 0.95),
    },
    "v3": {
        "Examiner": ("bf_emma", "en-gb", 0.95),
        "Receptionist": ("bf_alice", "en-gb", 1.00),
        "Callum": ("bm_fable", "en-gb", 1.00),
        "Coordinator": ("bm_lewis", "en-gb", 0.98),
        "Dr Patel": ("bf_lily", "en-gb", 0.98),
        "Noah": ("bm_daniel", "en-gb", 1.01),
        "Lecturer": ("bm_george", "en-gb", 0.95),
    },
    "v4": {
        "Examiner": ("bf_emma", "en-gb", 0.95),
        "Hannah": ("bf_isabella", "en-gb", 1.00),
        "Tom": ("bm_lewis", "en-gb", 1.00),
        "Guide": ("bf_alice", "en-gb", 0.98),
        "Liam": ("bm_daniel", "en-gb", 1.00),
        "Priya": ("af_heart", "en-us", 1.00),
        "Lecturer": ("bf_lily", "en-gb", 0.95),
    },
    "v5": {
        "Examiner": ("bf_emma", "en-gb", 0.95),
        "Claire": ("bf_lily", "en-gb", 0.99),
        "Martin": ("bm_fable", "en-gb", 0.99),
        "Organiser": ("bm_lewis", "en-gb", 0.98),
        "Maya": ("af_bella", "en-us", 1.00),
        "Sam": ("bm_daniel", "en-gb", 1.01),
        "Lecturer": ("bm_george", "en-gb", 0.95),
    },
    "v6": {
        "Examiner": ("bf_emma", "en-gb", 0.95),
        "Sophie": ("bf_alice", "en-gb", 1.00),
        "David": ("bm_daniel", "en-gb", 1.00),
        "Guide": ("bf_isabella", "en-gb", 0.98),
        "Dr Foster": ("bm_george", "en-gb", 0.96),
        "Elena": ("af_heart", "en-us", 1.00),
        "Lecturer": ("bf_lily", "en-gb", 0.95),
    },
}

DIGIT_WORDS = {
    "0": "oh",
    "1": "one",
    "2": "two",
    "3": "three",
    "4": "four",
    "5": "five",
    "6": "six",
    "7": "seven",
    "8": "eight",
    "9": "nine",
}


def format_code_token(match: re.Match[str]) -> str:
    """Format hyphenated spellings and alphanumeric codes for crystal-clear British speech."""
    tokens = match.group(0).split("-")
    has_digit = any(t.isdigit() for t in tokens)
    if not has_digit:
        # Spelled word like K-E-R-R-I-G-A-N -> "K, E, R, R, I, G, A, N"
        return ", ".join(tokens)

    # Alphanumeric code like R-G-4, 8-T-P, B-A-1-2, H-B-4-0-9, 6-N-R
    out: list[str] = []
    for i, tok in enumerate(tokens):
        if tok.isdigit():
            out.append(DIGIT_WORDS[tok])
        else:
            # Separate adjacent letters cleanly so pairs like "B A" never merge into a syllable
            if i > 0 and tokens[i - 1].isalpha():
                out[-1] = out[-1] + ","
            # Prevent standalone letter "A" before a digit from reducing to weak article "uh" (/ə/)
            if tok == "A" and i + 1 < len(tokens) and tokens[i + 1].isdigit():
                out.append("Eh,")
            else:
                out.append(tok)
    return " ".join(out)


def prepare_speech_text(raw: str) -> str:
    """Normalize text for natural human Kokoro pronunciation without robotic artifacts."""
    s = raw
    # Normalize curly typography
    s = (
        s.replace("\u2018", "'")
        .replace("\u2019", "'")
        .replace("\u201c", '"')
        .replace("\u201d", '"')
        .replace("\u2014", ", ")
        .replace("\u2013", " to ")
        .replace("&", " and ")
    )
    # Strip any legacy markup tags if present
    s = re.sub(r"<[^>]+>", " ", s)
    s = re.sub(r"\|([^|]+)\|", r"\1,", s)

    # Domain & IELTS-specific phonetic cleanups
    replacements = [
        (r"\bIELTS\b", "Eye-elts"),
        (r"\bDr\.\s*", "Doctor "),
        (r"\bDr\s+", "Doctor "),
        (r"\bTromsø\b", "Tromso"),
        (r"\bA0\b", "Eh zero"),
        (r"\bELAN\b", "E-lan"),
        (r"\bMIT\b", "M I T"),
        (r"\bGPS\b", "G P S"),
        (r"\bPDF\b", "P D F"),
        (r"\bQR\b", "Q R"),
        (r"\bAPA\b", "A P A"),
        (r"\bEGS\b", "E G S"),
        (r"\bBCE\b", "B C E"),
        (r"\bREM\b", "R E M"),
        (r"\bCCTV\b", "C C T V"),
        (r"\bAV\b", "A V"),
        (r"\bSIM\b", "sim"),
        (r"\bCO2\b", "carbon dioxide"),
        (r"\bwith a U\b", "with the letter U"),
        (r"\ba\.m\.", "A M"),
        (r"\bp\.m\.", "P M"),
    ]
    for pat, repl in replacements:
        s = re.sub(pat, repl, s)

    # Hyphenated codes/spellings (3+ tokens like K-E-R-R-I-G-A-N, R-G-4, 8-T-P, B-A-1-2, H-B-4-0-9)
    s = re.sub(r"\b(?:[A-Z0-9]-){2,}[A-Z0-9]\b", format_code_token, s)
    # Also handle 2-token uppercase spellings like E-R
    s = re.sub(r"\b([A-Z])-([A-Z])\b", r"\1, \2", s)

    # Clean whitespace and double punctuation
    s = re.sub(r"\s*,\s*,+", ", ", s)
    s = re.sub(r"\s+", " ", s).strip()
    if s and s[-1] not in ".!?":
        s += "."
    return s


def split_into_chunks(text: str, max_chars: int = 320) -> list[str]:
    """Split longer passages at sentence boundaries to stay well inside Kokoro's 510-phoneme limit."""
    sentences = re.split(r"(?<=[.!?])\s+", text.strip())
    chunks: list[str] = []
    cur = ""
    for sent in sentences:
        sent = sent.strip()
        if not sent:
            continue
        if len(sent) > max_chars:
            # Split very long sentences gently at semicolons or commas
            parts = re.split(r"(?<=[,;:])\s+", sent)
            for p in parts:
                if cur and len(cur) + 1 + len(p) > max_chars:
                    chunks.append(cur)
                    cur = p
                else:
                    cur = f"{cur} {p}".strip() if cur else p
        elif cur and len(cur) + 1 + len(sent) > max_chars:
            chunks.append(cur)
            cur = sent
        else:
            cur = f"{cur} {sent}".strip() if cur else sent
    if cur:
        chunks.append(cur)
    return chunks


def trim_and_fade(audio: np.ndarray, sr: int = SAMPLE_RATE, thresh: float = 0.0035) -> np.ndarray:
    """Trim leading/trailing silence cleanly and apply 18ms smooth edge fades."""
    if len(audio) == 0:
        return audio.astype(np.float32)
    a = audio.astype(np.float32)
    idx = np.where(np.abs(a) > thresh)[0]
    if len(idx) == 0:
        return np.zeros(int(sr * 0.1), dtype=np.float32)
    pad_start = int(sr * 0.025)
    pad_end = int(sr * 0.045)
    start = max(0, int(idx[0]) - pad_start)
    end = min(len(a), int(idx[-1]) + pad_end)
    a = a[start:end].copy()
    fade_len = min(int(sr * 0.018), len(a) // 4)
    if fade_len > 1:
        a[:fade_len] *= np.linspace(0.0, 1.0, fade_len, dtype=np.float32)
        a[-fade_len:] *= np.linspace(1.0, 0.0, fade_len, dtype=np.float32)
    return a


def normalize_rms(audio: np.ndarray, target_rms: float = 0.125) -> np.ndarray:
    """Gentle consistent loudness normalization without aggressive compressor pumping."""
    if len(audio) == 0:
        return audio
    active = audio[np.abs(audio) > 0.008]
    rms = float(np.sqrt(np.mean(active**2))) if len(active) > 100 else float(np.sqrt(np.mean(audio**2) + 1e-12))
    if rms < 1e-6:
        return audio
    gain = min(3.0, target_rms / rms)
    out = audio * gain
    peak = float(np.max(np.abs(out)))
    if peak > 0.92:
        out = out * (0.92 / peak)
    return out.astype(np.float32)


def make_room_tone(num_samples: int, seed: int, sr: int = SAMPLE_RATE, level: float = 0.00028) -> np.ndarray:
    """Ultra-subtle band-limited studio room tone (-70 dBFS) so speech turns never drop into dead vacuum."""
    if num_samples <= 0:
        return np.zeros(0, dtype=np.float32)
    rng = np.random.default_rng(seed)
    white = rng.normal(0.0, 1.0, size=num_samples).astype(np.float32)
    sos = butter(2, [90.0, 850.0], btype="bandpass", fs=sr, output="sos")
    warm = sosfilt(sos, white).astype(np.float32)
    rms = float(np.sqrt(np.mean(warm**2) + 1e-12))
    warm = warm * (level / rms)
    fade = min(int(sr * 0.15), num_samples // 4)
    if fade > 1:
        warm[:fade] *= np.linspace(0.0, 1.0, fade, dtype=np.float32)
        warm[-fade:] *= np.linspace(1.0, 0.0, fade, dtype=np.float32)
    return warm


def make_cambridge_chime(duration_ms: int, sr: int = SAMPLE_RATE) -> np.ndarray:
    """Warm acoustic dual-tone Cambridge IELTS chime (E5 -> C5 with soft harmonic overtone)."""
    total_sec = max(0.75, duration_ms / 1000.0)
    n1 = int(sr * 0.34)
    t1 = np.arange(n1, dtype=np.float32) / sr
    env1 = np.minimum(t1 / 0.015, 1.0) * np.exp(-t1 * 6.5)
    note1 = (0.78 * np.sin(2 * np.pi * 659.25 * t1) + 0.18 * np.sin(2 * np.pi * 1318.5 * t1)) * env1

    n2 = max(int(sr * 0.45), int(sr * (total_sec - 0.24)))
    t2 = np.arange(n2, dtype=np.float32) / sr
    env2 = np.minimum(t2 / 0.015, 1.0) * np.exp(-t2 * 4.5)
    note2 = (0.80 * np.sin(2 * np.pi * 523.25 * t2) + 0.16 * np.sin(2 * np.pi * 1046.5 * t2)) * env2

    overlap = int(sr * 0.08)
    total = n1 + n2 - overlap
    buf = np.zeros(total, dtype=np.float32)
    buf[:n1] += note1 * 0.18
    buf[n1 - overlap : n1 - overlap + n2] += note2 * 0.18
    return buf


def choose_turn_pause(prev_text: str, next_text: str, turn_idx: int) -> float:
    """Natural human conversational pause between speakers (never robotic uniform silence)."""
    nt = next_text.strip().lower()
    pt = prev_text.strip()
    h = int(hashlib.md5(f"{turn_idx}:{nt[:24]}".encode()).hexdigest()[:6], 16) / 0xFFFFFF
    jitter = (h - 0.5) * 0.08  # +/- 40ms

    quick_starters = (
        "yeah", "yes", "no,", "right", "got it", "oh,", "ooh", "exactly",
        "agreed", "sure", "true", "spot on", "done", "definitely", "deal",
        "same!", "smart", "good ", "lovely", "brilliant", "fantastic", "wonderful",
    )
    if any(nt.startswith(q) for q in quick_starters):
        return max(0.14, 0.19 + jitter)
    if pt.endswith("?"):
        return max(0.24, 0.32 + jitter)
    return max(0.20, 0.28 + jitter)


# Worker-local Kokoro instance for multiprocessing
_WORKER_KOKORO: Kokoro | None = None


def _init_worker(onnx_path: str, voices_path: str, intra_threads: int) -> None:
    global _WORKER_KOKORO
    os.environ["OMP_NUM_THREADS"] = str(intra_threads)
    so = ort.SessionOptions()
    so.intra_op_num_threads = intra_threads
    so.inter_op_num_threads = 1
    so.execution_mode = ort.ExecutionMode.ORT_SEQUENTIAL
    sess = ort.InferenceSession(onnx_path, sess_options=so, providers=["CPUExecutionProvider"])
    _WORKER_KOKORO = Kokoro.from_session(sess, voices_path)


def _synth_task(task: tuple[str, str, str, str, float, str]) -> tuple[str, float]:
    """Synthesize one text unit (single turn or monologue paragraph) into a cached normalized WAV."""
    seg_key, text, voice, lang, speed, out_wav = task
    if os.path.isfile(out_wav) and os.path.getsize(out_wav) > 1024:
        info = sf.info(out_wav)
        return seg_key, float(info.duration)

    assert _WORKER_KOKORO is not None
    clean = prepare_speech_text(text)
    chunks = split_into_chunks(clean, max_chars=310)
    parts: list[np.ndarray] = []
    for idx, ch in enumerate(chunks):
        samples, sr = _WORKER_KOKORO.create(ch, voice=voice, speed=speed, lang=lang)
        samples = trim_and_fade(samples, sr)
        if idx > 0:
            # Natural sentence/paragraph breath pause inside a monologue
            pause_sec = 0.38 if len(chunks) <= 3 else 0.44
            parts.append(np.zeros(int(sr * pause_sec), dtype=np.float32))
        parts.append(samples)

    merged = np.concatenate(parts) if parts else np.zeros(int(SAMPLE_RATE * 0.2), dtype=np.float32)
    merged = normalize_rms(merged, target_rms=0.125)
    Path(out_wav).parent.mkdir(parents=True, exist_ok=True)
    sf.write(out_wav, merged, SAMPLE_RATE, subtype="PCM_16")
    return seg_key, len(merged) / SAMPLE_RATE


def resolve_voice(variant_id: str, speaker_name: str) -> tuple[str, str, float]:
    cast = CAST_MAP.get(variant_id, CAST_MAP["v1"])
    if speaker_name in cast:
        return cast[speaker_name]
    return cast["Examiner"]


def build_variant(
    bp: dict[str, Any],
    onnx_path: str,
    voices_path: str,
    ffmpeg_exe: str,
    cache_root: Path,
    output_dir: Path,
    workers: int,
) -> dict[str, Any]:
    variant_id: str = bp["variantId"]
    cache_dir = cache_root / variant_id
    cache_dir.mkdir(parents=True, exist_ok=True)
    output_dir.mkdir(parents=True, exist_ok=True)

    # 1. Collect all atomic TTS tasks (examiner, monologue, individual dialogue turns)
    tasks: list[tuple[str, str, str, str, float, str]] = []
    seg_turn_files: dict[str, list[tuple[str, str]]] = {}  # seg_id -> [(wav_path, turn_text)]

    for seg in bp["segments"]:
        kind = seg["kind"]
        seg_id = seg["id"]
        if kind == "examiner":
            voice, lang, speed = resolve_voice(variant_id, "Examiner")
            h = hashlib.sha1(f"kokoro-v1|{voice}|{lang}|{speed}|{seg['text']}".encode()).hexdigest()[:12]
            wav = str(cache_dir / f"{seg_id}-{h}.wav")
            tasks.append((seg_id, seg["text"], voice, lang, speed, wav))
            seg_turn_files[seg_id] = [(wav, seg["text"])]
        elif kind == "monologue":
            sp = seg["speaker"]["name"]
            voice, lang, speed = resolve_voice(variant_id, sp)
            h = hashlib.sha1(f"kokoro-v1|{voice}|{lang}|{speed}|{seg['text']}".encode()).hexdigest()[:12]
            wav = str(cache_dir / f"{seg_id}-{h}.wav")
            tasks.append((seg_id, seg["text"], voice, lang, speed, wav))
            seg_turn_files[seg_id] = [(wav, seg["text"])]
        elif kind == "dialogue":
            turn_list: list[tuple[str, str]] = []
            for ti, turn in enumerate(seg["turns"]):
                sp = turn["speaker"]
                voice, lang, speed = resolve_voice(variant_id, sp)
                h = hashlib.sha1(f"kokoro-v1|{voice}|{lang}|{speed}|{turn['text']}".encode()).hexdigest()[:12]
                wav = str(cache_dir / f"{seg_id}-t{ti}-{h}.wav")
                tasks.append((f"{seg_id}#t{ti}", turn["text"], voice, lang, speed, wav))
                turn_list.append((wav, turn["text"]))
            seg_turn_files[seg_id] = turn_list

    intra_threads = max(1, (os.cpu_count() or 6) // max(1, workers + 1))
    t0 = time.time()
    print(f"[{variant_id}] Synthesizing {len(tasks)} speech units across {workers} workers ({intra_threads} threads/worker)...", flush=True)
    with concurrent.futures.ProcessPoolExecutor(
        max_workers=workers,
        initializer=_init_worker,
        initargs=(onnx_path, voices_path, intra_threads),
    ) as ex:
        futs = [ex.submit(_synth_task, t) for t in tasks]
        done = 0
        for fut in concurrent.futures.as_completed(futs):
            fut.result()
            done += 1
            if done % 10 == 0 or done == len(tasks):
                print(f"[{variant_id}]   {done}/{len(tasks)} units ready ({time.time()-t0:.1f}s)", flush=True)

    # 2. Assemble speech segments in memory and measure exact speech durations
    assembled_speech: dict[str, np.ndarray] = {}
    speech_dur_map: dict[str, float] = {}

    for seg in bp["segments"]:
        kind = seg["kind"]
        seg_id = seg["id"]
        if kind in ("examiner", "monologue"):
            wav_path = seg_turn_files[seg_id][0][0]
            data, _ = sf.read(wav_path, dtype="float32")
            seed = int(hashlib.md5(seg_id.encode()).hexdigest()[:8], 16)
            data = np.clip(data + make_room_tone(len(data), seed), -0.96, 0.96)
            assembled_speech[seg_id] = data
            speech_dur_map[seg_id] = len(data) / SAMPLE_RATE
        elif kind == "dialogue":
            turn_list = seg_turn_files[seg_id]
            pieces: list[np.ndarray] = []
            for ti, (wav_path, t_text) in enumerate(turn_list):
                data, _ = sf.read(wav_path, dtype="float32")
                if ti > 0:
                    pause_sec = choose_turn_pause(turn_list[ti - 1][1], t_text, ti)
                    pieces.append(np.zeros(int(SAMPLE_RATE * pause_sec), dtype=np.float32))
                pieces.append(data)
            joined = np.concatenate(pieces)
            seed = int(hashlib.md5(seg_id.encode()).hexdigest()[:8], 16)
            joined = np.clip(joined + make_room_tone(len(joined), seed), -0.96, 0.96)
            assembled_speech[seg_id] = joined
            speech_dur_map[seg_id] = len(joined) / SAMPLE_RATE

    # 3. Gently calibrate reading/checking silences toward target ~32:00 (1920s)
    target_sec = float(bp.get("targetDurationSeconds", 1920))
    speech_plus_fixed = 0.0
    adjustable_sum = 0.0
    adjustable_items: list[tuple[str, float, float, float]] = []

    for seg in bp["segments"]:
        kind = seg["kind"]
        seg_id = seg["id"]
        if kind == "chime":
            speech_plus_fixed += max(0.75, seg["durationMs"] / 1000.0)
        elif kind == "silence":
            sec = float(seg["seconds"])
            is_adj = sec >= 20 and seg.get("part") != "Transfer"
            if is_adj:
                adjustable_sum += sec
                lo = 30.0 if "p4-read" in seg_id else 20.0
                hi = 50.0 if "p4-read" in seg_id else 40.0
                adjustable_items.append((seg_id, sec, lo, hi))
            else:
                speech_plus_fixed += sec
        else:
            speech_plus_fixed += speech_dur_map[seg_id]

    silence_override: dict[str, int] = {}
    desired_adj = target_sec - speech_plus_fixed
    if adjustable_sum > 0 and desired_adj > 0:
        ratio = desired_adj / adjustable_sum
        if abs(1.0 - ratio) > 0.03:
            for seg_id, base, lo, hi in adjustable_items:
                silence_override[seg_id] = int(round(max(lo, min(hi, base * ratio))))

    # 4. Write master WAV stream & encode single-pass crisp MP3 (64 kbps CBR mono @ 24kHz LAME)
    master_wav = cache_dir / f"{variant_id}-master.wav"
    speech_total = 0.0
    silence_total = 0.0

    with sf.SoundFile(master_wav, mode="w", samplerate=SAMPLE_RATE, channels=1, subtype="PCM_16") as out_f:
        for seg in bp["segments"]:
            kind = seg["kind"]
            seg_id = seg["id"]
            if kind == "chime":
                ch = make_cambridge_chime(seg["durationMs"])
                out_f.write(ch)
                silence_total += len(ch) / SAMPLE_RATE
            elif kind == "silence":
                sec = float(silence_override.get(seg_id, seg["seconds"]))
                n = int(round(sec * SAMPLE_RATE))
                # Write in 10s chunks to keep memory flat
                remaining = n
                zeros_chunk = np.zeros(SAMPLE_RATE * 10, dtype=np.float32)
                while remaining > 0:
                    take = min(remaining, len(zeros_chunk))
                    out_f.write(zeros_chunk[:take])
                    remaining -= take
                silence_total += n / SAMPLE_RATE
            else:
                buf = assembled_speech[seg_id]
                out_f.write(buf)
                speech_total += len(buf) / SAMPLE_RATE

    out_mp3 = output_dir / bp["outputFileName"]
    tmp_mp3 = cache_dir / f"{bp['outputFileName']}.tmp.mp3"

    cmd = [
        ffmpeg_exe,
        "-y",
        "-i",
        str(master_wav),
        "-ar",
        "24000",
        "-ac",
        "1",
        "-codec:a",
        "libmp3lame",
        "-b:a",
        "64k",
        "-compression_level",
        "2",
        "-write_xing",
        "0",
        "-id3v2_version",
        "3",
        "-metadata",
        f"title={bp['title']}",
        "-metadata",
        "artist=easy9band IELTS Academic",
        str(tmp_mp3),
    ]
    subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)
    os.replace(tmp_mp3, out_mp3)
    master_wav.unlink(missing_ok=True)

    total_sec = speech_total + silence_total
    size_mb = out_mp3.stat().st_size / (1024 * 1024)
    print(
        f"[{variant_id}] DONE -> {out_mp3.name} | Total: {int(total_sec//60):02d}:{int(total_sec%60):02d} "
        f"({total_sec:.2f}s) | Speech: {speech_total:.1f}s | Pauses: {silence_total:.1f}s | "
        f"Size: {size_mb:.2f} MB | Elapsed: {time.time()-t0:.1f}s",
        flush=True,
    )
    return {
        "variantId": variant_id,
        "outputPath": str(out_mp3),
        "totalDurationSec": round(total_sec, 2),
        "audioDurationSecCeil": int(np.ceil(total_sec)),
        "speechDurationSec": round(speech_total, 2),
        "silenceDurationSec": round(silence_total, 2),
        "fileSizeBytes": out_mp3.stat().st_size,
    }


def main() -> None:
    parser = argparse.ArgumentParser(description="Build IELTS Listening MP3 tracks with Kokoro-82M.")
    parser.add_argument("--blueprints-json", required=True, help="Path to exported blueprints JSON")
    parser.add_argument("--onnx", required=True, help="Path to kokoro-v1.0.onnx")
    parser.add_argument("--voices", required=True, help="Path to voices-v1.0.bin")
    parser.add_argument("--ffmpeg", required=True, help="Path to ffmpeg executable")
    parser.add_argument("--cache-dir", required=True, help="Cache directory for WAV chunks")
    parser.add_argument("--output-dir", required=True, help="Output directory for MP3 files")
    parser.add_argument("--variants", default="all", help="Comma-separated variant ids or 'all'")
    parser.add_argument("--workers", type=int, default=3)
    parser.add_argument("--summary-json", default="", help="Optional path to write JSON build summary")
    args = parser.parse_args()

    with open(args.blueprints_json, "r", encoding="utf-8") as f:
        all_bps: dict[str, Any] = json.load(f)

    targets = list(all_bps.keys()) if args.variants == "all" else [v.strip() for v in args.variants.split(",") if v.strip()]
    results = []
    for vid in targets:
        if vid not in all_bps:
            raise SystemExit(f"Unknown variant: {vid}")
        res = build_variant(
            bp=all_bps[vid],
            onnx_path=args.onnx,
            voices_path=args.voices,
            ffmpeg_exe=args.ffmpeg,
            cache_root=Path(args.cache_dir),
            output_dir=Path(args.output_dir),
            workers=args.workers,
        )
        results.append(res)

    if args.summary_json:
        Path(args.summary_json).write_text(json.dumps(results, indent=2), encoding="utf-8")


if __name__ == "__main__":
    main()
