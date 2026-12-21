import { MongoDBAdapter } from "@auth/mongodb-adapter";
import clientPromise from "./db";

export const authAdapter = MongoDBAdapter(clientPromise, {
  databaseName: process.env.MONGODB_DB || 'flickr',
});
