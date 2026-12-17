// Schema and RPC types maintained alongside the SQL migrations.
// UUID and date-only PostgreSQL values arrive as strings through Supabase.
type Table<Row, Insert> = {
  Row: Row;
  Insert: Insert;
  Update: Partial<Insert>;
  Relationships: [];
};

export type User = { id: string; email: string; name: string };
export type Board = { id: string; name: string; owner_id: string };
export type BoardMember = {
  board_id: string;
  user_id: string;
  role: "owner" | "member";
};
export type Column = {
  id: string;
  board_id: string;
  title: string;
  position: number;
};
export type Card = {
  id: string;
  column_id: string;
  title: string;
  description: string;
  assignee_id: string;
  due_date: string;
  position: number;
};

export type Database = {
  public: {
    Tables: {
      users: Table<User, User>;
      boards: Table<Board, Omit<Board, "id"> & { id?: string }>;
      board_members: Table<BoardMember, BoardMember>;
      columns: Table<Column, Omit<Column, "id"> & { id?: string }>;
      cards: Table<Card, Omit<Card, "id"> & { id?: string }>;
    };
    Views: { [_ in never]: never };
    Functions: {
      create_board: { Args: { board_name: string }; Returns: string };
      rename_board: { Args: { target_board: string; board_name: string }; Returns: undefined };
      delete_board: { Args: { target_board: string }; Returns: undefined };
      add_column: { Args: { target_board: string; column_title: string }; Returns: string };
      rename_column: { Args: { target_board: string; target_column: string; column_title: string }; Returns: undefined };
      create_card: {
        Args: { target_board: string; target_column: string; card_title: string; card_description: string; card_assignee: string; card_due_date: string };
        Returns: string;
      };
      update_card: {
        Args: { target_board: string; target_card: string; card_title: string; card_description: string; card_assignee: string; card_due_date: string };
        Returns: undefined;
      };
      delete_card: { Args: { target_board: string; target_card: string }; Returns: undefined };
      move_card: {
        Args: { target_board: string; target_card: string; source_column: string; target_column: string; target_index: number; expected_source: string[]; expected_destination: string[] };
        Returns: undefined;
      };
      invite_board_member: { Args: { target_board: string; member_email: string }; Returns: string };
      remove_board_member: { Args: { target_board: string; target_user: string }; Returns: undefined };
    };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};
