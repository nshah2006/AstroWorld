// What app code uses to read and write the local database. local.web.ts stands in for it on web.
export { useQuery, useStatus } from "@powersync/react-native";

export { db, newId } from "@/sync/database";
