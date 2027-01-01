/**
 * The artificial render latency a shop gets once it is past its grace window but not yet suspended. It is one tuned
 * value, not an env var: the deployment chooses whether the layer runs at all, and the escalation shape stays fixed.
 */
export const DEGRADE_LATENCY_MS = 2000;

/** How long the central server has to answer before the poll gives up and the shop keeps its grace window. */
export const CENTRAL_TIMEOUT_MS = 4000;
