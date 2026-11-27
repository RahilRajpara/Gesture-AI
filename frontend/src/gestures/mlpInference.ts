import { Landmark3D, StaticGesture } from '../types';
import { StaticPrediction } from './staticClassifier';

export interface ExportedMlpModel {
  model_type: string;
  classes: StaticGesture[];
  scaler_mean: number[];
  scaler_scale: number[];
  weights: Array<{ w: number[][]; b: number[] }>;
  metrics?: {
    accuracy: number;
    precision: number;
    recall: number;
    f1_score: number;
    confusion_matrix: number[][];
    dataset_samples: number;
    trained_at: string;
  };
}

let cachedModel: ExportedMlpModel | null = null;
let loadAttempted = false;

export async function loadExportedMlpModel(): Promise<ExportedMlpModel | null> {
  if (cachedModel) return cachedModel;
  if (loadAttempted) return null;
  loadAttempted = true;

  try {
    const res = await fetch('/models/static_gesture_mlp.json');
    if (!res.ok) return null;
    const data = (await res.json()) as ExportedMlpModel;
    if (!data?.weights?.length || !data?.classes?.length) return null;
    cachedModel = data;
    return cachedModel;
  } catch {
    return null;
  }
}

export function getLoadedMlpModel(): ExportedMlpModel | null {
  return cachedModel;
}

function relu(arr: number[]): number[] {
  return arr.map((v) => (v > 0 ? v : 0));
}

function softmax(logits: number[]): number[] {
  const maxVal = Math.max(...logits);
  const exps = logits.map((v) => Math.exp(v - maxVal));
  const sum = exps.reduce((a, b) => a + b, 0) || 1;
  return exps.map((v) => v / sum);
}

/**
 * Pure TypeScript forward pass for the exported PyTorch MLP static gesture classifier.
 */
export function predictWithExportedMlp(
  featureVector: number[],
  model: ExportedMlpModel
): StaticPrediction | null {
  if (featureVector.length !== model.scaler_mean.length) {
    return null;
  }

  // StandardScaler transform
  let x = featureVector.map(
    (val, i) => (val - model.scaler_mean[i]) / (model.scaler_scale[i] || 1)
  );

  for (let layerIdx = 0; layerIdx < model.weights.length; layerIdx++) {
    const { w, b } = model.weights[layerIdx];
    const out = new Array<number>(b.length).fill(0);
    for (let j = 0; j < b.length; j++) {
      let acc = b[j];
      const wRow = w[j];
      for (let i = 0; i < x.length; i++) {
        acc += wRow[i] * x[i];
      }
      out[j] = acc;
    }
    x = layerIdx < model.weights.length - 1 ? relu(out) : out;
  }

  const probs = softmax(x);
  let bestIdx = 0;
  for (let i = 1; i < probs.length; i++) {
    if (probs[i] > probs[bestIdx]) bestIdx = i;
  }

  return {
    gesture: model.classes[bestIdx] ?? 'NONE',
    confidence: probs[bestIdx] ?? 0,
  };
}

export type { Landmark3D };
