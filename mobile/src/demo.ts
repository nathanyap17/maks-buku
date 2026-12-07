/**
 * Hardcoded data for the browser prototype at /app (EXPO_PUBLIC_DEMO=1).
 * Sample content only: no network calls, nothing saved. The Android app never uses this.
 */
import { ApiError } from './errors';
import { SAMPLE_PAGE, SPEECH } from './demoMedia';
import saved from './demoScout.json';
import { s } from './strings';
import type { AskResponse, CardStyle, Kitchen, Provenance, Recipe, RecipeEdit, ScoutReport } from './types';

export const DEMO = process.env.EXPO_PUBLIC_DEMO === '1';
export const samplePage = SAMPLE_PAGE;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const clone = (r: Recipe): Recipe => JSON.parse(JSON.stringify(r)) as Recipe;

type Row = [text: string, quantity?: string, provenance?: Provenance];

function sample(id: string, title: string, dish: string, tags: string[], ingredients: Row[], steps: Row[]): Recipe {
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
    kitchen_id: 'me',
    dish,
    photo: '',
    from_name: '',
    sources: [],
    share_id: '',
    share_style: 'market',
    share_message: '',
    mine: true,
    kitchen_name: '',
  };
}

const scanned: Recipe = {
  ...sample(
    'zheng-ji',
    '姜葱蒸鸡 Steamed Chicken (sample)',
    'chickenrice',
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
    'claypot',
    ['Chinese', '蛋'],
    [['egg', '3 粒'], ['温水', '1 杯半', 'voice_confirmed'], ['soy sauce', '1 汤匙']],
    [['打 egg, 加温水, 过滤'], ['小火 steam 十分钟', undefined, 'voice_confirmed']],
  ),
  sample(
    'kari-ayam',
    'Kari Ayam (sample)',
    'curry',
    ['Malay', 'ayam'],
    [['ayam', '1 ekor'], ['rempah kari', '3 sudu'], ['santan', '2 cawan', 'voice_confirmed']],
    [['tumis rempah sampai naik bau'], ['masuk ayam dan santan, masak 40 minit', undefined, 'voice_confirmed']],
  ),
  sample(
    'dhal',
    'Dhal Curry (sample)',
    'curry',
    ['Indian', 'dhal'],
    [['dhal', '1 cup'], ['turmeric', 'half a teaspoon', 'voice_confirmed'], ['onion, dried chilli, curry leaves', 'a handful']],
    [['boil the dhal with turmeric until soft'], ['fry onion, chilli and curry leaves, pour over the dhal']],
  ),
  {
    ...sample(
      'kuih-talam',
      'Kuih Talam (sample)',
      'kuih',
      ['Nyonya', 'pandan'],
      [['rice flour', '1 cup'], ['pandan juice', '2 cups'], ['santan', '2 cups'], ['gula', 'half a cup']],
      [['steam the green layer 15 minutes'], ['pour the santan layer on top, steam 15 minutes more']],
    ),
    kitchen_id: 'friend',
    kitchen_name: 'Sample friend’s kitchen',
    mine: false,
  },
];
const friend = { id: 'friend', name: 'Sample friend’s kitchen', avatar: 'kuih', photo: '' };
let kitchen: Kitchen = { id: 'me', name: 'Mum’s kitchen', avatar: '', photo: '', code: 'SAMPLE', friends: [friend] };

const find = (id: string) => {
  const recipe = recipes.find((r) => r.id === id);
  if (!recipe) throw new Error('Recipe not found.');
  return recipe;
};
const replace = (next: Recipe) => {
  recipes = recipes.map((r) => (r.id === next.id ? next : r));
  return clone(next);
};

export async function listRecipes(): Promise<Recipe[]> {
  return recipes.map(clone);
}

export async function getRecipe(id: string): Promise<Recipe> {
  return clone(find(id));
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
): Promise<Recipe> {
  await wait(900);
  const recipe = recipes.find((r) => r.id === recipeId);
  const question = recipe?.questions.find((q) => q.id === questionId);
  if (!recipe || !question) throw new Error('Question not found.');
  const { transcript, value } = typed ? { transcript: typed, value: typed } : spokenAnswers[questionId];
  const note = value === transcript ? null : transcript;
  recipe.ingredients.forEach((i) => {
    if (i.id === question.target) Object.assign(i, { quantity: value, note, provenance: 'voice_confirmed' });
  });
  recipe.steps.forEach((x) => {
    if (x.id === question.target) Object.assign(x, { text: `${x.text} (${value})`, note, provenance: 'voice_confirmed' });
  });
  question.status = 'answered';
  if (recipe.questions.every((q) => q.status === 'answered')) recipe.status = 'verified';
  return clone(recipe);
}

/** Canned answers, in the main language of the question. */
const TOPICS: [key: string, words: RegExp][] = [
  ['egg', /egg|telur|蛋/i],
  ['kari', /kari|gulai|curry chicken|chicken curry|santan|椰浆|咖喱/i],
  ['chicken', /chicken|ayam|鸡/i],
  ['dhal', /dhal|turmeric|kunyit|黄姜/i],
];
const MALAY = /\b(apa|berapa|bila|boleh|cawan|kukus|lama|letak|macam|masak|nak|perlu|sudu|telur|untuk)\b/i;
const QUESTIONS = ['蒸水蛋要 steam 多久？', 'Nak letak santan berapa cawan untuk kari ayam ni?', 'How much turmeric for the dhal?'];
let asked = 0;

export async function ask(typed?: string): Promise<AskResponse> {
  await wait(1400);
  const transcript = typed ?? QUESTIONS[asked++ % QUESTIONS.length];
  let topic = TOPICS.find(([, words]) => words.test(transcript))?.[0] ?? 'other';
  // The chicken recipe only has an answer once it is scanned and its questions are answered.
  if (topic === 'chicken' && recipes.find((r) => r.id === scanned.id)?.status !== 'verified') topic = 'other';
  const clip = SPEECH[`${topic}_${/[一-鿿]/.test(transcript) ? 'zh' : MALAY.test(transcript) ? 'ms' : 'en'}`];
  return { transcript, answer: clip.text, recipe_id: null, audio_base64: clip.mp3, audio_mime: 'audio/mpeg' };
}

/** The same rules as apply_edit in backend/app/kitchen.py. */
function applyEdit(recipe: Recipe, edit: RecipeEdit, changed: Provenance): Recipe {
  let n = 100;
  const ingredients = edit.ingredients.map((e) => {
    const old = recipe.ingredients.find((i) => i.id === e.id);
    const same = old && old.name === e.name && old.quantity === e.quantity;
    return { ...e, id: old?.id ?? `i${n++}`, provenance: same ? old.provenance : changed };
  });
  const steps = edit.steps.map((e) => {
    const old = recipe.steps.find((x) => x.id === e.id);
    return { ...e, id: old?.id ?? `s${n++}`, provenance: old && old.text === e.text ? old.provenance : changed };
  });
  const lines = [...ingredients, ...steps];
  const questions = recipe.questions
    .filter((q) => lines.some((l) => l.id === q.target))
    .map((q) => (lines.some((l) => l.id === q.target && l.provenance === changed) ? { ...q, status: 'answered' as const } : q));
  const status = questions.some((q) => q.status === 'open') ? 'needs_check' : 'verified';
  return { ...clone(recipe), title: edit.title, tags: edit.tags, dish: edit.dish, ingredients, steps, questions, status };
}

const add = (recipe: Recipe, change: Partial<Recipe>): Recipe => {
  const made = { ...clone(recipe), id: `new-${recipes.length}-${recipe.id}`, mine: true, kitchen_id: 'me', kitchen_name: '', has_image: false, share_id: '', ...change };
  recipes = [made, ...recipes];
  return clone(made);
};

export async function editRecipe(id: string, edit: RecipeEdit): Promise<Recipe> {
  await wait(400);
  return replace(applyEdit(find(id), edit, 'edited'));
}

/** The picture stays in this browser tab. */
export async function setDishPhoto(id: string, photo: string): Promise<Recipe> {
  return replace({ ...find(id), photo });
}

export async function deleteRecipe(id: string): Promise<void> {
  recipes = recipes.filter((r) => r.id !== id);
}

export async function copyRecipe(from: { recipe_id: string } | { share_id: string }): Promise<Recipe> {
  if (!('recipe_id' in from)) throw new Error('Not in the prototype.');
  const recipe = find(from.recipe_id);
  return add(recipe, { from_name: recipe.kitchen_name });
}

// --- ideas: real web searches saved on 7 Dec 2026, so the links are real ---

interface Patch {
  ingredients: { id: string; name: string; quantity: string | null }[];
  steps: { id: string; text: string }[];
  removed: string[];
}
const searches = saved as unknown as Record<string, Omit<ScoutReport, 'dish' | 'wish'>>;
const searchFor = (id = '') => searches[Object.keys(searches).find((k) => id.endsWith(k)) ?? ''];

export async function scout(id?: string): Promise<ScoutReport> {
  await wait(2800);
  const found = searchFor(id);
  if (!found) throw new ApiError(s.demoNoSearch);
  return { dish: find(id!).title, wish: '', ...found };
}

export async function adapt(id: string, changes: string[]): Promise<Recipe> {
  await wait(1200);
  const recipe = find(id);
  const edit: RecipeEdit = clone(recipe);
  for (const version of searchFor(id).versions) {
    for (const d of version.differences) {
      if (!changes.includes(d.change)) continue;
      const patch = (d as unknown as { patch: Patch }).patch;
      for (const i of patch.ingredients) {
        const at = edit.ingredients.findIndex((x) => x.id === i.id);
        if (at >= 0) edit.ingredients[at] = { ...i, note: null };
        else if (!edit.ingredients.some((x) => x.name === i.name)) edit.ingredients.push({ ...i, note: null });
      }
      for (const st of patch.steps) {
        const at = edit.steps.findIndex((x) => x.id === st.id);
        if (at >= 0) edit.steps[at] = { ...st, note: null };
        else edit.steps.push({ ...st, note: null });
      }
      edit.ingredients = edit.ingredients.filter((x) => !patch.removed.includes(x.id));
      edit.steps = edit.steps.filter((x) => !patch.removed.includes(x.id));
    }
  }
  return applyEdit(recipe, { ...edit, title: recipe.title.replace('(sample)', '2.0 (sample)') }, 'online');
}

export async function saveVersion(id: string, edit: RecipeEdit, sources: string[]): Promise<Recipe> {
  return add(applyEdit(find(id), edit, 'online'), { sources });
}

// --- sharing and friends: shown, never sent ---

export async function shareRecipe(id: string, share_style: CardStyle, share_message: string): Promise<{ url: string; recipe: Recipe }> {
  return { url: '', recipe: replace({ ...find(id), share_style, share_message }) };
}

export async function stopSharing(id: string): Promise<Recipe> {
  return clone(find(id));
}

export async function getKitchen(): Promise<Kitchen> {
  return kitchen;
}

export async function editKitchen(change: Partial<Kitchen>): Promise<Kitchen> {
  return (kitchen = { ...kitchen, ...change });
}

export async function addFriend(): Promise<Kitchen> {
  return (kitchen = { ...kitchen, friends: [friend] });
}

export async function removeFriend(id: string): Promise<Kitchen> {
  return (kitchen = { ...kitchen, friends: kitchen.friends.filter((f) => f.id !== id) });
}
