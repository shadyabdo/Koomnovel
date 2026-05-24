export interface Novel {
  id: string;
  title: string;
  description: string;
  coverImage: string;
  author: string;
  genres: string[];
  rating: number;
  views: number;
  status: 'ongoing' | 'completed';
  createdAt: Date;
  updatedAt: Date;
  keywords?: string[] | string;
  tags?: string[] | string;
  categories?: string[];
}

export interface Chapter {
  id: string;
  novelId: string;
  title: string;
  content: string;
  chapterNumber: number;
  createdAt: Date;
}

export interface User {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
  bannerURL?: string | null;
  bio?: string | null;
  isAdmin?: boolean;
}

export interface ReadingProgress {
  novelId: string;
  lastChapterId: string;
  lastChapterNumber: number;
  totalChaptersRead: number;
  updatedAt: any; // Firestore Timestamp
}
