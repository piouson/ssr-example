import { useStore } from "ssr-common-utils";
import { useSnapshot } from "valtio";
import styles from "./index.module.less";
import { state } from "@/store/modules/search";

const json = (obj) => JSON.parse(JSON.stringify(obj));

function Search() {
  const { searchState } = useStore<{ searchState: typeof state }>();
  const snap = useSnapshot(searchState);
  const proxySnap = useSnapshot(state);
  console.log({
    snap: json(snap),
    searchState: json(searchState),
    state: json(state),
    proxySnap: json(proxySnap),
  });
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    searchState.value.searchText = e.target.value;
    state.value.searchText = e.target.value;
  };
  const toSearch = () => {
    proxySnap.undo();
    snap.undo();
  };
  return (
    <div className={styles.searchContainer}>
      <input
        type="text"
        className={styles.input}
        value={snap.value.searchText ?? ""}
        // value={proxySnap.value.searchText ?? ""}
        onChange={handleChange}
        placeholder="该搜索框内容会在所有页面共享"
      />
      <img
        src="https://img.alicdn.com/tfs/TB15zSoX21TBuNjy0FjXXajyXXa-48-48.png"
        alt=""
        className={styles.searchImg}
        onClick={toSearch}
      />
    </div>
  );
}

export default Search;
