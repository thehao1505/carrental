import "server-only";

// App code imports the database from here so it can never end up in a client
// bundle. Scripts under scripts/ import ./client directly.
export { getDb, schema, type Db } from "./client";
