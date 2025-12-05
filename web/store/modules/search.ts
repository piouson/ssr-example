import { proxyWithHistory } from './proxyWithHistory';

export const { state, undo, redo } = proxyWithHistory({
	searchText: '',
})

export type SearchState = typeof state;
