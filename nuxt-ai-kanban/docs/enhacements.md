
## Future enhancements for board
CREATE INDEX IF NOT EXISTS idx_columns_board_position
ON columns(board_id, position);

CREATE INDEX IF NOT EXISTS idx_tasks_board_position
ON tasks(board_id, position);

CREATE INDEX IF NOT EXISTS idx_tasks_column_position
ON tasks(column_id, position);

CREATE INDEX IF NOT EXISTS idx_board_members_board_joined
ON board_members(board_id, joined_at);


## Future enhancements for board
Load board/columns/members first,
load tasks per column with cursor pagination,
add composite indexes for board_id + position,
virtualize large task lists in the UI.
