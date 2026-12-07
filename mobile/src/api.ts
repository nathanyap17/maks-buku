import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

import * as demo from './demo';
import { ApiError } from './errors';
import { getSettings } from './settings';
import { s } from './strings';
import type { AskResponse, CardStyle, Kitchen, Recipe, RecipeEdit, ScoutReport, SharedRecipe } from './types';

export const BASE = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:8080';
const KEY = 'kitchen_key';

/** A message that can be shown to Mum. Technical errors become a plain one. */
export const messageOf = (e: unknown) => (e instanceof ApiError ? e.message : s.errorGeneric);

/** The phone's secret key for its own recipe book, made on first use. There is no sign-up. */
let opening: Promise<string> | null = null;
function kitchenKey(): Promise<string> {
  opening ??= (async () => {
    const saved = await AsyncStorage.getItem(KEY);
    if (saved) return saved;
    const made = await send<{ key: string }>('/api/kitchens', json('POST', { name: 'Mum’s kitchen' }), false);
    await AsyncStorage.setItem(KEY, made.key);
    return made.key;
  })();
  opening.catch(() => (opening = null)); // try again next time
  return opening;
}

const json = (method: string, body?: object): RequestInit => ({
  method,
  headers: { 'Content-Type': 'application/json' },
  body: body && JSON.stringify(body),
});

async function send<T>(path: string, init: RequestInit = {}, withKey = true): Promise<T> {
  const headers = { ...(init.headers as Record<string, string>), ...(withKey && { 'X-Kitchen-Key': await kitchenKey() }) };
  let res: Response;
  try {
    res = await fetch(`${BASE}${path}`, { ...init, headers });
  } catch {
    throw new ApiError(s.errorNetwork);
  }
  if (res.ok) return (await res.json()) as T;
  const body = await res.json().catch(() => null);
  throw new ApiError(typeof body?.detail === 'string' ? body.detail : s.errorGeneric);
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

export interface Said {
  text?: string;
  audioUri?: string;
}

async function sayForm(fields: Record<string, string | undefined>, said: Said): Promise<RequestInit> {
  const form = new FormData();
  for (const [k, v] of Object.entries(fields)) if (v) form.append(k, v);
  if (said.text) form.append('text', said.text);
  // Web records .webm, Android .m4a (expo-audio RecordingPresets.HIGH_QUALITY).
  if (said.audioUri) {
    const web = Platform.OS === 'web';
    form.append('audio', await filePart(said.audioUri, web ? 'voice.webm' : 'voice.m4a', web ? 'audio/webm' : 'audio/m4a'));
  }
  return { method: 'POST', body: form };
}

// --- recipes ---

export async function listRecipes(): Promise<Recipe[]> {
  if (demo.DEMO) return demo.listRecipes();
  return (await send<{ recipes: Recipe[] }>('/api/recipes')).recipes;
}

export async function getRecipe(id: string): Promise<Recipe> {
  return demo.DEMO ? demo.getRecipe(id) : send(`/api/recipes/${id}`);
}

/** Page photos are private, so the request carries the kitchen key. */
export async function recipeImage(id: string): Promise<{ uri: string; headers?: Record<string, string> }> {
  if (demo.DEMO) return { uri: demo.samplePage };
  const headers = { 'X-Kitchen-Key': await kitchenKey() };
  const uri = `${BASE}/api/recipes/${id}/image`;
  if (Platform.OS !== 'web') return { uri, headers };
  return { uri: URL.createObjectURL(await (await fetch(uri, { headers })).blob()) };
}

export async function scanRecipe(imageUri: string): Promise<Recipe> {
  if (demo.DEMO) return demo.scanRecipe();
  const form = new FormData();
  form.append('image', await filePart(imageUri, 'page.jpg', 'image/jpeg'));
  return send('/api/recipes/scan', { method: 'POST', body: form });
}

export async function clarify(recipeId: string, questionId: string, said: Said): Promise<Recipe> {
  if (demo.DEMO) return demo.clarify(recipeId, questionId, said.text);
  const init = await sayForm({ question_id: questionId }, said);
  return (await send<{ recipe: Recipe }>(`/api/recipes/${recipeId}/clarify`, init)).recipe;
}

export async function ask(said: Said): Promise<AskResponse> {
  return demo.DEMO ? demo.ask(said.text) : send('/api/recipes/ask', await sayForm({}, said));
}

export async function editRecipe(id: string, edit: RecipeEdit): Promise<Recipe> {
  return demo.DEMO ? demo.editRecipe(id, edit) : send(`/api/recipes/${id}`, json('PUT', edit));
}

export async function deleteRecipe(id: string): Promise<unknown> {
  return demo.DEMO ? demo.deleteRecipe(id) : send(`/api/recipes/${id}`, json('DELETE'));
}

export async function copyRecipe(from: { recipe_id: string } | { share_id: string }): Promise<Recipe> {
  return demo.DEMO ? demo.copyRecipe(from) : send('/api/recipes/copy', json('POST', from));
}

// --- ideas from the web ---

export async function scout(target: { recipeId?: string; dish?: string }, said: Said): Promise<ScoutReport> {
  if (demo.DEMO) return demo.scout(target.recipeId);
  return send('/api/scout', await sayForm({ recipe_id: target.recipeId, dish: target.dish, lang: getSettings().lang }, said));
}

/** A preview; nothing is saved until saveVersion. */
export async function adapt(id: string, changes: string[]): Promise<Recipe> {
  return demo.DEMO ? demo.adapt(id, changes) : send(`/api/recipes/${id}/adapt`, json('POST', { changes }));
}

export async function saveVersion(id: string, edit: RecipeEdit, sources: string[]): Promise<Recipe> {
  return demo.DEMO ? demo.saveVersion(id, edit, sources) : send(`/api/recipes/${id}/versions`, json('POST', { ...edit, sources }));
}

// --- sharing and friends ---

export async function shareRecipe(id: string, style: CardStyle, message: string): Promise<{ url: string; recipe: Recipe }> {
  return demo.DEMO ? demo.shareRecipe(id, style, message) : send(`/api/recipes/${id}/share`, json('POST', { style, message }));
}

export async function stopSharing(id: string): Promise<Recipe> {
  return demo.DEMO ? demo.stopSharing(id) : send(`/api/recipes/${id}/share`, json('DELETE'));
}

export const getShared = (shareId: string): Promise<SharedRecipe> => send(`/api/shared/${encodeURIComponent(shareId)}`);

export async function getKitchen(): Promise<Kitchen> {
  return demo.DEMO ? demo.getKitchen() : send('/api/kitchens/me');
}

export async function renameKitchen(name: string): Promise<Kitchen> {
  return demo.DEMO ? demo.renameKitchen(name) : send('/api/kitchens/me', json('PUT', { name }));
}

export async function addFriend(code: string): Promise<Kitchen> {
  return demo.DEMO ? demo.addFriend() : send('/api/kitchens/me/friends', json('POST', { code }));
}

export async function removeFriend(id: string): Promise<Kitchen> {
  return demo.DEMO ? demo.removeFriend(id) : send(`/api/kitchens/me/friends/${id}`, json('DELETE'));
}

export const inviteUrl = (code: string) => `${BASE}/join/${code}`;
