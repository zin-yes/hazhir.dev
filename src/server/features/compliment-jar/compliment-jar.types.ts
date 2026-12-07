export type ComplimentJarNoteRecord = {
  id: string;
  authorName: string;
  message: string;
  createdAt: string;
};

export type ComplimentJarStatus = {
  isOpen: boolean;
  closesAt: string;
  recipientName: string;
  totalNotes: number;
};

export type CreateComplimentJarNoteParams = {
  authorName: string;
  message: string;
  createdAt: Date;
};

export interface ComplimentJarNoteStore {
  countNotes(): Promise<number>;
  listNotes(): Promise<ComplimentJarNoteRecord[]>;
  createNote(params: CreateComplimentJarNoteParams): Promise<ComplimentJarNoteRecord>;
}

export type ComplimentJarViewer = {
  email: string | null;
  emailVerified: boolean;
};
