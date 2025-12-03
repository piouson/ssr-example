import { proxyWithHistory } from 'valtio-history'

export const state = proxyWithHistory({
	searchText: ''
})
