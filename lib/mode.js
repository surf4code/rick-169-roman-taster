// which place this run shows: the hill (default) or the empty pond beside the road
export const POND=typeof location!=='undefined'&&/[?&]opt=pond/.test(location.search);
