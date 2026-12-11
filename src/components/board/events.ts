// Tiny window-event bridge so header actions (rendered by the server page) can nudge the board
// to refresh immediately instead of waiting for the next 2.5s poll.
export const BOARD_REFRESH_EVENT = "dispatch-desk:board-refresh";

export interface BoardRefreshDetail {
  /** Work order this tab just created itself (already announced by its own toast). */
  ownWorkOrderId?: string;
}

export function requestBoardRefresh(detail: BoardRefreshDetail = {}) {
  window.dispatchEvent(new CustomEvent<BoardRefreshDetail>(BOARD_REFRESH_EVENT, { detail }));
}
