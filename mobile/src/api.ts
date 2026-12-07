import * as demo from './demo';
import type { AskResponse, Recipe } from './types';

import { Platform } from 'react-native';

const BASE = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:8080';

export class ApiError extends Error {}

async function unwrap(res: Response): Promise<Response> {
  if (res.ok) return res;
  let message = `Request failed (${res.status}).`;
  try {
    const body = await res.json();
    if (typeof body?.detail === 'string') message = body.detail;
  } catch {
    // keep default message
  }
  throw new ApiError(message);
}

/**
 * Turn a local file URI into something fetch's FormData can send.
 * Web: the URI is a blob:/data:/http URL — fetch it to a real Blob.
 * Native (SDK 57): expo/fetch replaces global fetch and rejects {uri,name,type}
 * parts ("Unsupported FormDataPart implementation"); it accepts an
 * expo-file-system File (a Blob with bytes()). Keep the web branch unchanged.
 */
async function filePart(uri: string, baseName: string, mime: string): Promise<Blob> {
  if (Platform.OS === 'web') {
    const blob = await (await fetch(uri)).blob();
    return new File([blob], baseName, { type: mime }) as unknown as Blob;
  }
  const { File: FsFile } = await import('expo-file-system');
  return new FsFile(uri) as unknown as Blob;
}

export async function listRecipes(): Promise<Recipe[]> {
  if (demo.DEMO) return demo.listRecipes();
  const res = await unwrap(await fetch(`${BASE}/api/recipes`));
  const body = (await res.json()) as { recipes: Recipe[] };
  return body.recipes;
}

export async function getRecipe(id: string): Promise<Recipe> {
  if (demo.DEMO) return demo.getRecipe(id);
  const res = await unwrap(await fetch(`${BASE}/api/recipes/${id}`));
  return (await res.json()) as Recipe;
}

export function recipeImageUrl(id: string): string {
  if (demo.DEMO) return demo.samplePage;
  return `${BASE}/api/recipes/${id}/image`;
}

export async function scanRecipe(imageUri: string): Promise<Recipe> {
  if (demo.DEMO) return demo.scanRecipe();
  const form = new FormData();
  form.append('image', await filePart(imageUri, 'page.jpg', 'image/jpeg'));
  const res = await unwrap(await fetch(`${BASE}/api/recipes/scan`, { method: 'POST', body: form }));
  return (await res.json()) as Recipe;
}

export async function clarify(
  recipeId: string,
  questionId: string,
  answer: { text?: string; audioUri?: string },
): Promise<{ transcript: string; recipe: Recipe }> {
  if (demo.DEMO) return demo.clarify(recipeId, questionId, answer.text);
  const form = new FormData();
  form.append('question_id', questionId);
  if (answer.text) form.append('text', answer.text);
  if (answer.audioUri) {
    // Web records .webm, Android .m4a (expo-audio RecordingPresets.HIGH_QUALITY).
    const [name, mime] =
      Platform.OS === 'web' ? ['answer.webm', 'audio/webm'] : ['answer.m4a', 'audio/m4a'];
    form.append('audio', await filePart(answer.audioUri, name, mime));
  }
  const res = await unwrap(await fetch(`${BASE}/api/recipes/${recipeId}/clarify`, { method: 'POST', body: form }));
  return (await res.json()) as { transcript: string; recipe: Recipe };
}

export async function ask(
  question: { text?: string; audioUri?: string },
  recipeId?: string,
): Promise<AskResponse> {
  if (demo.DEMO) return demo.ask(question.text);
  const form = new FormData();
  if (recipeId) form.append('recipe_id', recipeId);
  if (question.text) form.append('text', question.text);
  if (question.audioUri) {
    const [name, mime] =
      Platform.OS === 'web' ? ['question.webm', 'audio/webm'] : ['question.m4a', 'audio/m4a'];
    form.append('audio', await filePart(question.audioUri, name, mime));
  }
  const res = await unwrap(await fetch(`${BASE}/api/recipes/ask`, { method: 'POST', body: form }));
  return (await res.json()) as AskResponse;
}
