// The web preview has no local database: lists report an error and writes fail, so nothing looks saved when it isn't.
const error = new Error("No local database on web");
const result = { data: [], isLoading: false, isFetching: false, error };
const status = { connected: false, connecting: false, downloading: false, uploading: false, hasSynced: false };
const unavailable = () => Promise.reject(error);

export const useQuery = () => result;
export const useStatus = () => status;
export const newId = unavailable;
export const db = { writeTransaction: unavailable, execute: unavailable };
