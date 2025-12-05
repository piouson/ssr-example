
import { proxy, ref, snapshot, subscribe } from 'valtio';
import { deepClone } from 'ssr-deepclone';
import { useStore } from 'ssr-common-utils';

export type HistoryNode<T extends object> = {
  /**
   * The snapshot being tracked
   */
  snapshot: typeof snapshot<ReturnType<typeof proxyWithHistory<T>>['state']['value']>;
  /**
   * The date when the node was created
   */
  createdAt: Date;
  /**
   * The date when the node was updated. Will be undefined if
   * the node was never updated.
   */
  updatedAt?: Date;
};

export const EMPTY_WIP = Symbol('valtio-history-wip-empty');

export type History<T extends object> = {
  /**
   * field for holding sandbox changes; used to avoid infinite loops
   */
  wip: typeof snapshot<T> | typeof EMPTY_WIP;
  /**
   * the nodes of the history for each change
   */
  nodes: HistoryNode<T>[];
  /**
   * the history index of the current snapshot
   */
  index: number;
};

// type SubscribeOps = Parameters<Parameters<typeof subscribe>[1]>[0];

export type HistoryOptions = {
  /**
   * determines if the internal subscribe behaviour should be skipped.
   */
  skipSubscribe?: boolean;
};

let proxyRef;

/**
 * This creates a new proxy with history support (ProxyHistoryObject).
 * It includes following main properties:<br>
 * - value: any value (does not have to be an object)<br>
 * - history: an object holding the history of snapshots and other metadata<br>
 *   - history.index: the history index of the current snapshot<br>
 *   - history.nodes: the nodes of the history for each change<br>
 *   - history.wip: field for holding sandbox changes; used to avoid infinite loops<br>
 *
 * <br>
 * Notes: <br>
 * - Suspense/promise is not supported. <br>
 *
 * @param initialValue - any value to be tracked
 * @param options - use to configure the proxyWithHistory utility.
 * @returns  proxyObject
 *
 * @example
 * import { proxyWithHistory } from 'valtio-history'
 * const state = proxyWithHistory({
 *   count: 1,
 * })
 */
export function proxyWithHistory<V extends object>(
  initialValue: V,
  options: HistoryOptions = {}
) {
  const proxyObject = proxy({
    /**
     * any value to be tracked (does not have to be an object)
     */
    value: initialValue,
    /**
     * an object holding the history of snapshots and other metadata <br>
     *   - history.index: the history index to the current snapshot <br>
     *   - history.nodes: the nodes of the history for each change <br>
     *   - history.wip: field for holding sandbox changes; used to avoid infinite loops<br>
     */
    history: ref<History<V>>({
      wip: EMPTY_WIP, // to avoid infinite loop
      nodes: [],
      index: -1
    }),
    test: 0,
    runTest() {
        ++this.test
        console.log('TEST COMPLETE!', this.test)
    },
    /**
     * get the date when the current node was entered into history.
     *
     * @type {Date}
     */
    get currentChangeDate() {
      const node = this.history.nodes[this.history.index];
      return node?.createdAt;
    },
    /**
     * the current history node index.
     *
     * @type {number}
     */
    get currentIndex() {
      return this.history.index;
    },
    /**the total number of the history nodes.
     *
     * @type {number}
     */
    get historyNodeCount() {
      return this.history.nodes.length;
    },
    /**
     * a getter to return true if undo is available
     * @returns boolean
     */
    get isUndoEnabled() {
      return this.history.index > 0;
    },
    /**
     * a getter to return true if redo is available
     * @returns boolean
     */
    get isRedoEnabled() {
      return this.history.index < this.history.nodes.length - 1;
    },
    saveHistory() {
        const { searchState } = useStore()
        searchState.history.nodes.splice(searchState.history.index + 1);
        searchState.history.nodes.push({
            createdAt: new Date(),
            snapshot: snapshot(searchState).value,
        });
        ++searchState.history.index;
    },
    shouldSaveHistory(ops: SubscribeOps) {
        const { searchState } = useStore()
        return ops.some(
            (op) =>
                op[1][0] === 'value' &&
                (op[0] !== 'set' || op[2] !== searchState.history.wip)
        )
    },
    undo() {
        const { searchState } = useStore()
        console.log('undo', searchState)
        if (searchState.isUndoEnabled) {
            const snap = searchState.history.nodes[--searchState.history.index]?.snapshot
            searchState.history.wip = snap ? deepClone({ ...snap }) : EMPTY_WIP;
            searchState.value = searchState.history.wip as unknown as typeof searchState.value;
        }
    },
    redo() {
        const { searchState } = useStore()
        if (searchState.isRedoEnabled) {
            const snap = searchState.history.nodes[++searchState.history.index]?.snapshot
            searchState.history.wip = snap ? deepClone({ ...snap }) : EMPTY_WIP;
        // this.history.wip =
        //     deepClone(
        //     this.history.nodes[++this.history.index]?.snapshot
        //     ) ?? EMPTY_WIP;
            searchState.value = searchState.history.wip as unknown as typeof searchState.value;
        }
    },
});

proxyRef = proxyObject;

const saveHistory = () => {
    proxyObject.history.nodes.splice(proxyObject.history.index + 1);
    proxyObject.history.nodes.push({
        createdAt: new Date(),
        snapshot: snapshot(proxyObject).value,
    });
    ++proxyObject.history.index;
    console.log({ ...JSON.parse(JSON.stringify(proxyObject)) })
}

type SubscribeOps = Parameters<Parameters<typeof subscribe>[1]>[0];

/**
 * a function that returns true when the history should be updated
 *
 * @param ops - subscribeOps from subscribe callback
 * @returns boolean
 */
const shouldSaveHistory = (ops: SubscribeOps) => ops.some(
    (op) => {
        console.log({ value: op[1][0], notset: op[0], notwip: op[2], wip: proxyObject.history.wip })
        return op[1][0] === 'value' &&
            (op[0] !== 'set' || op[2] !== proxyObject.history.wip)
    }
)

const undo = () => {
    if (proxyObject.isUndoEnabled) {
    proxyObject.history.wip =
        deepClone(
        proxyObject.history.nodes[--proxyObject.history.index]?.snapshot
        ) ?? EMPTY_WIP;
    proxyObject.value = proxyObject.history.wip as unknown as typeof proxyObject.value;
    }
}

const redo = () => {
    if (proxyObject.isRedoEnabled) {
    proxyObject.history.wip =
        deepClone(
        proxyObject.history.nodes[++proxyObject.history.index]?.snapshot
        ) ?? EMPTY_WIP;
    proxyObject.value = proxyObject.history.wip as unknown as typeof proxyObject.value;
    }
}

    // proxyObject.saveHistory();
    // proxyObject.subscribe()
if (__isBrowser__) {
    saveHistory();
    subscribe(proxyObject, (ops) => {
        if (options.skipSubscribe) return
        if (shouldSaveHistory(ops)) saveHistory();
        console.log({ shouldSave: shouldSaveHistory(ops) })
    })
}

  return { state: proxyObject, undo, redo };
}
