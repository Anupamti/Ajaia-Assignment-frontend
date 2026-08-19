// IDs are strings: CockroachDB's 64-bit row IDs exceed JavaScript's safe
// integer range, so the backend serializes all IDs as strings (see
// backend/app/schemas.py). Never convert these to Number.

export interface User {
  id: string;
  name: string;
}

export interface DocumentListItem {
  id: string;
  title: string;
  updated_at: string;
  is_owner: boolean;
  owner_name: string;
}

export interface DocumentDetail {
  id: string;
  title: string;
  content_html: string;
  created_at: string;
  updated_at: string;
  is_owner: boolean;
  owner_name: string;
  shared_with: User[];
}

export interface VersionListItem {
  id: string;
  title: string;
  created_at: string;
  edited_by_name: string;
}

export interface VersionDetail extends VersionListItem {
  content_html: string;
}
