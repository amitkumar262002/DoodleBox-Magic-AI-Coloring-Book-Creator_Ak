
export type ImageSize = '1K' | '2K' | '4K';
export type Complexity = 'toddler' | 'big-kid';
export type ArtStyle = 'classic' | 'mandala' | 'cartoon' | 'thick-lines';

export interface ColoringPage {
  id: string;
  url: string;
  status: 'idle' | 'generating' | 'completed' | 'error';
  promptOverride?: string;
}

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}

export interface GeneratorConfig {
  theme: string;
  childName: string;
  size: ImageSize;
  complexity: Complexity;
  coverColor: string;
  style: ArtStyle;
}
