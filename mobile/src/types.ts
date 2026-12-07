export type Provenance = 'handwritten' | 'voice_confirmed';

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
}

export interface AskResponse {
  transcript: string;
  answer: string;
  recipe_id: string | null;
  audio_base64: string | null;
  audio_mime: string | null;
}
