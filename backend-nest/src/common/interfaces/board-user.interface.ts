export interface BoardUser {
  id: string;
  owner_id: string;
  role: 'owner' | 'admin' | 'member';
}
