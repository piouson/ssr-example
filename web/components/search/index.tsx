import { useStore } from "ssr-common-utils";
import { useSnapshot } from "valtio";
import styles from "./index.module.less";
import { type SearchState, undo, redo } from "@/store/modules/search";

const json = (str) => JSON.parse(JSON.stringify(str))

function Search() {
  const { searchState } = useStore<{ searchState: SearchState }>();
  const snap = useSnapshot(searchState);
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
	searchState.value.searchText = e.target.value;
	searchState.runTest()
  };
  return (
    <div className={styles.searchContainer}>
      <input
        type="text"
        className={styles.input}
        value={snap.value.searchText ?? ""}
        onChange={handleChange}
        placeholder="该搜索框内容会在所有页面共享"
      />
      <img
        src="https://img.alicdn.com/tfs/TB15zSoX21TBuNjy0FjXXajyXXa-48-48.png"
        alt=""
        className={styles.searchImg}
        onClick={searchState.undo}
      />
      <img
        src="https://img.alicdn.com/tfs/TB15zSoX21TBuNjy0FjXXajyXXa-48-48.png"
        alt=""
        className={styles.searchImg}
		style={{ marginLeft: 5 }}
        onClick={searchState.redo}
      />
    </div>
  );
}

export default Search;
