
export type MessageRole = 'user' | 'assistant' | 'system';

export interface MessagePart {
  text?: string;
  inlineData?: {
    mimeType: string;
    data: string;
  };
}

export interface GroundingChunk {
  web?: {
    uri: string;
    title: string;
  };
}

export interface ChatMessage {
  id: string;
  role: MessageRole;
  parts: MessagePart[];
  timestamp: number;
  groundingUrls?: GroundingChunk[];
}

export interface Conversation {
  id: string;
  title: string;
  messages: ChatMessage[];
  lastUpdated: number;
}

export enum AppMode {
  CHAT = 'chat',
  VOICE = 'voice',
  IMAGE = 'image',
  TASKS = 'tasks',
  ACCOUNT = 'account',
  SETTINGS = 'settings'
}

export interface Task {
  id: string;
  text: string;
  completed: boolean;
  priority: 'low' | 'medium' | 'high';
  createdAt: number;
  dueDate?: number;
}

export interface GeneratedImage {
  id: string;
  url: string;
  prompt: string;
  timestamp: number;
}

export interface UserProfile {
  name: string;
  language: string;
  avatar?: string;
}

export interface VoiceHistoryItem {
  id: string;
  userText: string;
  modelText: string;
  timestamp: number;
  language: string;
}
