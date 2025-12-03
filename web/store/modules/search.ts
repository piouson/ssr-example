import { proxy } from 'valtio'

export const state = proxy({
	searchText: '',
	get search() {
		return this.searchText
	}
})
