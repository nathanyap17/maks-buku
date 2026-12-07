/**
 * Hardcoded data for the browser prototype at /app (EXPO_PUBLIC_DEMO=1).
 * Sample content only: no network calls, nothing saved. The Android app never uses this.
 */
import { SAMPLE_PAGE, SPEECH } from './demoMedia';
import type { AskResponse, Provenance, Recipe } from './types';

export const DEMO = process.env.EXPO_PUBLIC_DEMO === '1';
export const samplePage = SAMPLE_PAGE;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const clone = (r: Recipe): Recipe => JSON.parse(JSON.stringify(r)) as Recipe;

type Row = [text: string, quantity?: string, provenance?: Provenance];

function sample(id: string, title: string, tags: string[], ingredients: Row[], steps: Row[]): Recipe {
  return {
    id,
    title,
    tags,
    ingredients: ingredients.map(([name, quantity, provenance], n) => ({
      id: `i${n + 1}`, name, quantity: quantity ?? null, note: null, provenance: provenance ?? 'handwritten',
    })),
    steps: steps.map(([text, , provenance], n) => ({
      id: `s${n + 1}`, text, note: null, provenance: provenance ?? 'handwritten',
    })),
    questions: [],
    status: 'verified',
    raw_text: '',
    has_image: false,
    created_at: '2026-12-07T00:00:00Z',
  };
}

const scanned: Recipe = {
  ...sample(
    'zheng-ji',
    '姜葱蒸鸡 Steamed Chicken (sample)',
    ['Chinese', '鸡', 'ginger'],
    [['鸡', '1 只'], ['ginger', '5 片'], ['soy sauce', '少许'], ['sesame oil', '1 tsp']],
    [['鸡抹盐, marinate 30 分钟'], ['大火 steam 到熟'], ['淋上 soy sauce 和 sesame oil']],
  ),
  questions: [
    { id: 'q1', target: 'i3', text: '妈，soy sauce 要放几汤匙？', status: 'open' },
    { id: 'q2', target: 's2', text: '妈，steam 到熟要多久？', status: 'open' },
  ],
  status: 'needs_check',
  has_image: true,
};

const spokenAnswers: Record<string, { transcript: string; value: string }> = {
  q1: { transcript: '我放两汤匙 soy sauce 就够了。', value: '两汤匙' },
  q2: { transcript: '大概二十分钟，用大火。', value: '大概二十分钟' },
};

let recipes: Recipe[] = [
  sample(
    'zheng-dan',
    '蒸水蛋 Steamed Egg (sample)',
    ['Chinese', '蛋'],
    [['egg', '3 粒'], ['温水', '1 杯半', 'voice_confirmed'], ['soy sauce', '1 汤匙']],
    [['打 egg, 加温水, 过滤'], ['小火 steam 十分钟', undefined, 'voice_confirmed']],
  ),
  sample(
    'kari-ayam',
    'Kari Ayam (sample)',
    ['Malay', 'ayam'],
    [['ayam', '1 ekor'], ['rempah kari', '3 sudu'], ['santan', '2 cawan', 'voice_confirmed']],
    [['tumis rempah sampai naik bau'], ['masuk ayam dan santan, masak 40 minit', undefined, 'voice_confirmed']],
  ),
  sample(
    'dhal',
    'Dhal Curry (sample)',
    ['Indian', 'dhal'],
    [['dhal', '1 cup'], ['turmeric', 'half a teaspoon', 'voice_confirmed'], ['onion, dried chilli, curry leaves', 'a handful']],
    [['boil the dhal with turmeric until soft'], ['fry onion, chilli and curry leaves, pour over the dhal']],
  ),
];

export async function listRecipes(): Promise<Recipe[]> {
  return recipes.map(clone);
}

export async function getRecipe(id: string): Promise<Recipe> {
  const recipe = recipes.find((r) => r.id === id);
  if (!recipe) throw new Error('Recipe not found.');
  return clone(recipe);
}

export async function scanRecipe(): Promise<Recipe> {
  await wait(4500);
  recipes = [clone(scanned), ...recipes.filter((r) => r.id !== scanned.id)];
  return clone(scanned);
}

export async function clarify(
  recipeId: string,
  questionId: string,
  typed?: string,
): Promise<{ transcript: string; recipe: Recipe }> {
  await wait(900);
  const recipe = recipes.find((r) => r.id === recipeId);
  const question = recipe?.questions.find((q) => q.id === questionId);
  if (!recipe || !question) throw new Error('Question not found.');
  const { transcript, value } = typed ? { transcript: typed, value: typed } : spokenAnswers[questionId];
  const note = value === transcript ? null : transcript;
  recipe.ingredients.forEach((i) => {
    if (i.id === question.target) Object.assign(i, { quantity: value, note, provenance: 'voice_confirmed' });
  });
  recipe.steps.forEach((s) => {
    if (s.id === question.target) Object.assign(s, { text: `${s.text} (${value})`, note, provenance: 'voice_confirmed' });
  });
  question.status = 'answered';
  if (recipe.questions.every((q) => q.status === 'answered')) recipe.status = 'verified';
  return { transcript, recipe: clone(recipe) };
}

/** Canned answers. Chinese questions get the Chinese reply, others the English one. */
const TOPICS: [key: string, words: RegExp][] = [
  ['egg', /egg|蛋/i],
  ['kari', /kari|curry chicken|chicken curry|santan|椰浆|咖喱/i],
  ['chicken', /chicken|鸡/i],
  ['dhal', /dhal|turmeric|黄姜/i],
];

export async function ask(typed?: string): Promise<AskResponse> {
  await wait(1400);
  const transcript = typed ?? '蒸水蛋要 steam 多久？';
  let topic = TOPICS.find(([, words]) => words.test(transcript))?.[0] ?? 'other';
  // The chicken recipe only has an answer once it is scanned and its questions are answered.
  if (topic === 'chicken' && recipes.find((r) => r.id === scanned.id)?.status !== 'verified') topic = 'other';
  const clip = SPEECH[`${topic}_${/[一-鿿]/.test(transcript) ? 'zh' : 'en'}`];
  return { transcript, answer: clip.text, recipe_id: null, audio_base64: clip.mp3, audio_mime: 'audio/mpeg' };
}
