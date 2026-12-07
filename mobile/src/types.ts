export type Provenance = 'handwritten' | 'voice_confirmed' | 'edited' | 'online';
export type CardStyle = 'market' | 'picnic' | 'night';

export interface Ingredient {
  id: string;
  name: string;
  quantity: string | null;
  note: string | null;
  provenance: Provenance;
}

export interface Step {
  id: string;
  text: string;
  note: string | null;
  provenance: Provenance;
}

export interface Question {
  id: string;
  target: string;
  text: string;
  status: 'open' | 'answered';
}

export interface Recipe {
  id: string;
  title: string;
  tags: string[];
  ingredients: Ingredient[];
  steps: Step[];
  questions: Question[];
  status: 'needs_check' | 'verified';
  raw_text: string;
  has_image: boolean;
  created_at: string;
  kitchen_id: string;
  dish: string;
  /** "" = show the drawing. Changes with every new photo of the dish. */
  photo: string;
  from_name: string;
  sources: string[];
  share_id: string;
  share_style: CardStyle;
  share_message: string;
  /** In this phone's own book, so it can be edited and shared. */
  mine: boolean;
  /** Set only on a friend's recipe. */
  kitchen_name: string;
}

export interface RecipeEdit {
  title: string;
  tags: string[];
  dish: string;
  ingredients: { id: string; name: string; quantity: string | null; note: string | null }[];
  steps: { id: string; text: string; note: string | null }[];
}

export interface AskResponse {
  transcript: string;
  answer: string;
  recipe_id: string | null;
  audio_base64: string | null;
  audio_mime: string | null;
}

export interface Difference {
  topic: string;
  mine: string;
  theirs: string;
  effect: string;
  change: string;
}

export interface OnlineVersion {
  url: string;
  site: string;
  title: string;
  style: string;
  facts: string[];
  differences: Difference[];
}

export interface ScoutReport {
  dish: string;
  wish: string;
  summary: string;
  queries: string[];
  versions: OnlineVersion[];
}

/** What friends see of a kitchen. */
export interface Profile {
  id: string;
  name: string;
  /** A drawing's name, or "" for the mum from the logo. */
  avatar: string;
  /** "" = show the drawing. */
  photo: string;
}

export interface Kitchen extends Profile {
  code: string;
  friends: Profile[];
}

export interface SharedRecipe {
  title: string;
  tags: string[];
  ingredients: Ingredient[];
  steps: Step[];
  dish: string;
  photo: string;
  kitchen_name: string;
  message: string;
}
