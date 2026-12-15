export type Bookmark = { productId: string }
export type ListBookmarksResponse = { bookmarks: Bookmark[] }

export interface BookmarkService {
  list(): Promise<ListBookmarksResponse>
  add(productId: string): Promise<ListBookmarksResponse>
  remove(productId: string): Promise<ListBookmarksResponse>
}
