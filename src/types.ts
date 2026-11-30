export interface AdminUser {
  id: number;
  name: string;
  email: string;
  role: string;
}

export type PageType = 'article' | 'photo' | 'video';

export interface MagazinePage {
  id: number;
  magazineId: number;
  pageOrder: number;
  pageType: PageType;
  rubric: string;
  title: string;
  subtitle: string;
  author: string;
  layoutStyle: string;
  content: string;
  quote: string;
  mediaUrls: string[];
  videoSource: string;
  mediaCaption: string;
  createdAt: string;
  updatedAt: string;
}

export interface Magazine {
  id: number;
  title: string;
  slug: string;
  editionLabel: string;
  year: number;
  category: string;
  tagline: string;
  description: string;
  coverImage: string;
  accentColor: string;
  editorInChief: string;
  status: 'draft' | 'published';
  views: number;
  publishedAt: string;
  createdAt: string;
  updatedAt: string;
  pageCount?: number;
  articleCount?: number;
  photoCount?: number;
  videoCount?: number;
  pages?: MagazinePage[];
}

export interface HighlightItem {
  id: number;
  magazineId: number;
  magazineTitle: string;
  magazineSlug: string;
  magazineEdition: string;
  magazineAccent: string;
  pageOrder: number;
  pageType: PageType;
  rubric: string;
  title: string;
  subtitle: string;
  author: string;
  mediaUrls: string[];
  videoSource: string;
}

export interface AdminStats {
  totalMagazines: number;
  publishedCount: number;
  draftCount: number;
  totalPages: number;
  totalArticles: number;
  totalPhotos: number;
  totalVideos: number;
  totalViews: number;
}

export interface UploadedFile {
  url: string;
  originalName: string;
  mimetype: string;
  size: number;
  kind: 'image' | 'video';
}
